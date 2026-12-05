'use server';

import { z } from 'zod';
import { pool } from '@/lib/db';
import { hashPin } from '@/lib/auth';
import { consultarRucApi } from '@/lib/sunat/client';

const registroBoticaSchema = z.object({
  ruc: z
    .string()
    .trim()
    .length(11, 'El RUC debe tener exactamente 11 dígitos.')
    .regex(/^\d{11}$/, 'El RUC debe contener solo números.'),
  razon_social: z.string().trim().min(3, 'Ingrese la razón social de la botica.'),
  nombre_comercial: z.string().trim().min(2, 'Ingrese el nombre comercial.'),
  direccion: z.string().trim().min(4, 'Ingrese la dirección del establecimiento.'),
  telefono: z.string().trim().min(6, 'Ingrese un teléfono o WhatsApp de contacto.'),
  email: z.string().trim().email('Ingrese un correo electrónico válido.'),
  autorizacion_digemid: z.string().trim().optional().default(''),
  plan: z.string().trim().min(2).max(40).default('pro'),
  propietario_nombres: z.string().trim().min(2, 'Ingrese los nombres del propietario.'),
  propietario_apellidos: z.string().trim().min(2, 'Ingrese los apellidos del propietario.'),
  propietario_dni: z
    .string()
    .trim()
    .length(8, 'El DNI del propietario debe tener 8 dígitos.')
    .regex(/^\d{8}$/, 'El DNI debe contener solo números.'),
  pin: z
    .string()
    .trim()
    .min(4, 'El PIN debe tener al menos 4 dígitos.')
    .max(8, 'El PIN debe tener máximo 8 caracteres.'),
});

export type RegistroBoticaInput = z.infer<typeof registroBoticaSchema>;

export async function consultarRucRegistroAction(ruc: string) {
  const clean = ruc.trim();
  if (!/^\d{11}$/.test(clean)) {
    return { success: false, error: 'El RUC debe tener 11 dígitos numéricos.' };
  }
  return consultarRucApi(clean);
}

export async function registrarBoticaAction(input: RegistroBoticaInput): Promise<{
  success: boolean;
  error?: string;
  boticaNombre?: string;
  ruc?: string;
}> {
  const validation = registroBoticaSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors.map((e) => e.message).join(' '),
    };
  }

  const data = validation.data;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Verificar que el RUC no exista
    const rucExists = await client.query(
      'SELECT id, estado_aprobacion FROM public.tenants WHERE ruc = $1 LIMIT 1',
      [data.ruc]
    );
    if (rucExists.rows.length > 0) {
      await client.query('ROLLBACK');
      const estado = rucExists.rows[0].estado_aprobacion;
      return {
        success: false,
        error:
          estado === 'pendiente'
            ? 'Ya existe una solicitud pendiente para este RUC. Espera la aprobación del Superadministrador.'
            : 'Este RUC ya se encuentra registrado en BotiGest.',
      };
    }

    // 2. Verificar que el DNI del propietario no esté en uso
    const dniExists = await client.query(
      'SELECT id FROM public.perfiles WHERE dni = $1 LIMIT 1',
      [data.propietario_dni]
    );
    if (dniExists.rows.length > 0) {
      await client.query('ROLLBACK');
      return {
        success: false,
        error: 'El DNI ingresado ya pertenece a un usuario registrado en el sistema.',
      };
    }

    // 3. Verificar que el plan solicitado exista y esté activo
    const planRes = await client.query<{ codigo: string }>(
      'SELECT codigo FROM public.planes_saas WHERE codigo = $1 AND activo = true LIMIT 1',
      [data.plan]
    );
    if (planRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return {
        success: false,
        error: 'El plan seleccionado no está disponible actualmente.',
      };
    }

    // 4. Crear Tenant en estado 'pendiente' y activo = false
    const tenantConfig = {
      max_descuento_cajero_pct: 10,
      igv_pct: 18,
      telefono_contacto: data.telefono,
      email_contacto: data.email,
      autorizacion_digemid: data.autorizacion_digemid || '',
    };

    const tenantRes = await client.query<{ id: string }>(
      `INSERT INTO public.tenants (
        ruc, razon_social, nombre_comercial, plan, activo,
        estado_aprobacion, contacto_email, contacto_telefono, configuracion
      ) VALUES ($1, $2, $3, $4, false, 'pendiente', $5, $6, $7::jsonb)
      RETURNING id`,
      [
        data.ruc,
        data.razon_social,
        data.nombre_comercial,
        data.plan,
        data.email,
        data.telefono,
        JSON.stringify(tenantConfig),
      ]
    );
    const tenantId = tenantRes.rows[0].id;

    // 4. Crear Perfil Propietario inactivo hasta aprobación
    const pinHash = await hashPin(data.pin);
    const perfilRes = await client.query<{ id: string }>(
      `INSERT INTO public.perfiles (
        tenant_id, nombres, apellidos, dni, rol, pin_hash, activo, es_superadmin
      ) VALUES ($1, $2, $3, $4, 'propietario', $5, false, false)
      RETURNING id`,
      [
        tenantId,
        data.propietario_nombres,
        data.propietario_apellidos,
        data.propietario_dni,
        pinHash,
      ]
    );
    const perfilId = perfilRes.rows[0].id;

    // 5. Crear Sucursal Principal (SUC-01 / 0000)
    const sucRes = await client.query<{ id: string }>(
      `INSERT INTO public.sucursales (
        tenant_id, codigo, nombre, direccion, ubigeo, telefono,
        codigo_establecimiento_sunat, autorizacion_digemid, es_almacen, activo
      ) VALUES ($1, 'SUC-01', 'Sede Principal', $2, '150101', $3, '0000', $4, false, true)
      RETURNING id`,
      [tenantId, data.direccion, data.telefono, data.autorizacion_digemid || null]
    );
    const sucursalId = sucRes.rows[0].id;

    // 6. Vincular Propietario a Sucursal Principal
    await client.query(
      `INSERT INTO public.usuario_sucursal (perfil_id, sucursal_id, tenant_id)
       VALUES ($1, $2, $3)`,
      [perfilId, sucursalId, tenantId]
    );

    // 7. Crear Caja 01 - Principal y Series SUNAT iniciales
    const cajaRes = await client.query<{ id: string }>(
      `INSERT INTO public.cajas (tenant_id, sucursal_id, nombre, activo)
       VALUES ($1, $2, 'Caja 01 - Principal', true)
       RETURNING id`,
      [tenantId, sucursalId]
    );
    const cajaId = cajaRes.rows[0].id;

    await client.query(
      `INSERT INTO public.series_comprobante (tenant_id, sucursal_id, caja_id, tipo, serie, ultimo_numero)
       VALUES
         ($1, $2, $3, 'boleta', 'B001', 0),
         ($1, $2, $3, 'factura', 'F001', 0),
         ($1, $2, $3, 'nota_venta', 'NV01', 0)`,
      [tenantId, sucursalId, cajaId]
    );

    await client.query('COMMIT');

    return {
      success: true,
      boticaNombre: data.nombre_comercial,
      ruc: data.ruc,
    };
  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error('[registrarBoticaAction] Error al registrar botica:', err);
    return {
      success: false,
      error: err.message || 'No se pudo completar la solicitud de registro.',
    };
  } finally {
    client.release();
  }
}
