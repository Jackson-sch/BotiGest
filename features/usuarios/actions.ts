'use server';

import { pool } from '@/lib/db';
import { getSessionUser, hashPin, signSession, AUTH_COOKIE_NAME } from '@/lib/auth';
import { validarCuotaUsuarios, validarCuotaCajas } from '@/lib/plan-limits';
import { cookies } from 'next/headers';
import {
  guardarUsuarioSchema,
  guardarCajaSchema,
  type GuardarUsuarioInput,
  type GuardarCajaInput,
} from './schemas';
import { revalidatePath } from 'next/cache';

export async function guardarUsuarioAction(
  rawInput: GuardarUsuarioInput
): Promise<{ success: boolean; error?: string; userId?: string }> {
  const validation = guardarUsuarioSchema.safeParse(rawInput);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors.map((e) => e.message).join(', '),
    };
  }

  const currentUser = await getSessionUser();
  if (!currentUser) {
    return { success: false, error: 'Debe iniciar sesión para administrar usuarios.' };
  }

  if (currentUser.isSuperAdmin) {
    return {
      success: false,
      error: 'El Superadministrador no administra personal interno de boticas.',
    };
  }

  if (currentUser.rol !== 'administrador' && currentUser.rol !== 'propietario') {
    return {
      success: false,
      error: 'Solo los Administradores o Propietarios pueden crear o editar perfiles de personal.',
    };
  }

  const input = validation.data;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let tenantId = currentUser.tenantId;
    if (!tenantId) {
      const tRes = await client.query(`select id from public.tenants where activo = true limit 1`);
      tenantId = tRes.rows[0]?.id;
    }
    if (!tenantId) throw new Error('Tenant activo no encontrado.');

    const cuotaCajas = await validarCuotaCajas(tenantId);
    if (!cuotaCajas.allowed) {
      throw new Error(cuotaCajas.error || 'Se alcanzó el límite de cajas de tu plan.');
    }

    let userId = input.id;

    if (userId) {
      // Verificar que pertenezca a esta botica y que no sea una cuenta Superadmin
      const targetRes = await client.query(
        `select id, coalesce(es_superadmin, false) as es_superadmin
         from public.perfiles
         where id = $1 and tenant_id = $2`,
        [userId, tenantId]
      );
      if (targetRes.rows.length === 0) {
        throw new Error('Usuario no encontrado en esta botica.');
      }
      if (targetRes.rows[0].es_superadmin) {
        throw new Error('No está permitido modificar la cuenta del Superadministrador.');
      }

      // Verificar DNI único global (el acceso usa DNI como identificador principal)
      const dniConflict = await client.query(
        `select id from public.perfiles where dni = $1 and id <> $2 limit 1`,
        [input.dni.trim(), userId]
      );
      if (dniConflict.rows.length > 0) {
        throw new Error(`Ya existe otro usuario registrado con el DNI ${input.dni}.`);
      }

      // 1. ACTUALIZAR USUARIO
      if (input.pin && input.pin.trim().length >= 4) {
        const hashed = await hashPin(input.pin.trim());
        await client.query(
          `update public.perfiles
           set nombres = $1, apellidos = $2, dni = $3, cqfp = $4,
               rol = $5, pin_hash = $6, activo = $7, updated_at = now()
           where id = $8 and tenant_id = $9 and coalesce(es_superadmin, false) = false`,
          [
            input.nombres.trim(),
            input.apellidos.trim(),
            input.dni.trim(),
            input.cqfp?.trim() || null,
            input.rol,
            hashed,
            input.activo,
            userId,
            tenantId,
          ]
        );
      } else {
        await client.query(
          `update public.perfiles
           set nombres = $1, apellidos = $2, dni = $3, cqfp = $4,
               rol = $5, activo = $6, updated_at = now()
           where id = $7 and tenant_id = $8 and coalesce(es_superadmin, false) = false`,
          [
            input.nombres.trim(),
            input.apellidos.trim(),
            input.dni.trim(),
            input.cqfp?.trim() || null,
            input.rol,
            input.activo,
            userId,
            tenantId,
          ]
        );
      }
    } else {
      // 2. CREAR NUEVO USUARIO
      if (!input.pin || input.pin.trim().length < 4) {
        throw new Error('Debe asignar un PIN de acceso numérico (mínimo 4 dígitos) para el nuevo usuario.');
      }

      // Verificar DNI único global
      const exist = await client.query(
        `select id from public.perfiles where dni = $1 limit 1`,
        [input.dni.trim()]
      );
      if (exist.rows.length > 0) {
        throw new Error(`Ya existe un usuario registrado con el DNI ${input.dni}.`);
      }

      if (input.activo !== false) {
        const cuota = await validarCuotaUsuarios(tenantId);
        if (!cuota.allowed) {
          throw new Error(cuota.error || 'Se alcanzó el límite de usuarios de tu plan.');
        }
      }

      const hashed = await hashPin(input.pin.trim());
      const insRes = await client.query(
        `insert into public.perfiles (
           tenant_id, nombres, apellidos, dni, cqfp, rol, pin_hash, activo, created_at, updated_at
         ) values (
           $1, $2, $3, $4, $5, $6, $7, $8, now(), now()
         ) returning id`,
        [
          tenantId,
          input.nombres.trim(),
          input.apellidos.trim(),
          input.dni.trim(),
          input.cqfp?.trim() || null,
          input.rol,
          hashed,
          input.activo,
        ]
      );
      userId = insRes.rows[0].id;
    }

    // 3. ASIGNAR SUCURSAL
    if (userId && input.sucursal_id) {
      await client.query(
        `delete from public.usuario_sucursal where perfil_id = $1`,
        [userId]
      );
      await client.query(
        `insert into public.usuario_sucursal (perfil_id, sucursal_id, tenant_id)
         values ($1, $2, $3)`,
        [userId, input.sucursal_id, tenantId]
      );
    }

    await client.query('COMMIT');

    revalidatePath('/usuarios');
    return { success: true, userId };
  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error('Error en guardarUsuarioAction:', err);
    return { success: false, error: err.message || 'Error al guardar usuario.' };
  } finally {
    client.release();
  }
}

export async function toggleEstadoUsuarioAction(
  userId: string,
  activo: boolean
): Promise<{ success: boolean; error?: string }> {
  const currentUser = await getSessionUser();
  if (
    !currentUser ||
    currentUser.isSuperAdmin ||
    !currentUser.tenantId ||
    (currentUser.rol !== 'administrador' && currentUser.rol !== 'propietario')
  ) {
    return { success: false, error: 'No autorizado para cambiar el estado de usuarios.' };
  }

  if (currentUser.id === userId) {
    return { success: false, error: 'No puede desactivar su propio perfil activo.' };
  }

  if (activo) {
    const cuota = await validarCuotaUsuarios(currentUser.tenantId);
    if (!cuota.allowed) {
      return {
        success: false,
        error: cuota.error || 'Se alcanzó el límite de usuarios activos de tu plan.',
      };
    }
  }

  const client = await pool.connect();
  try {
    const res = await client.query(
      `update public.perfiles
          set activo = $1, updated_at = now()
        where id = $2
          and tenant_id = $3
          and coalesce(es_superadmin, false) = false`,
      [activo, userId, currentUser.tenantId]
    );

    if (res.rowCount === 0) {
      return { success: false, error: 'Usuario no encontrado o protegido.' };
    }

    revalidatePath('/usuarios');
    return { success: true };
  } catch (err: any) {
    console.error('Error en toggleEstadoUsuarioAction:', err);
    return { success: false, error: err.message || 'Error al cambiar estado del usuario.' };
  } finally {
    client.release();
  }
}

export async function guardarCajaAction(
  rawInput: GuardarCajaInput
): Promise<{ success: boolean; error?: string; cajaId?: string }> {
  const validation = guardarCajaSchema.safeParse(rawInput);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.errors.map((e) => e.message).join(', '),
    };
  }

  const currentUser = await getSessionUser();
  if (!currentUser || (currentUser.rol !== 'administrador' && currentUser.rol !== 'propietario')) {
    return { success: false, error: 'Solo administradores pueden crear o configurar cajas de cobro.' };
  }

  const input = validation.data;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let tenantId = currentUser.tenantId;
    if (!tenantId) {
      const tRes = await client.query(`select id from public.tenants where activo = true limit 1`);
      tenantId = tRes.rows[0]?.id;
    }
    if (!tenantId) throw new Error('Tenant activo no encontrado.');

    const cuotaCajas = await validarCuotaCajas(tenantId);
    if (!cuotaCajas.allowed) {
      throw new Error(cuotaCajas.error || 'Se alcanzó el límite de cajas de tu plan.');
    }

    // 1. Crear caja
    const insCaja = await client.query(
      `insert into public.cajas (tenant_id, sucursal_id, nombre, activo, created_at)
       values ($1, $2, $3, true, now())
       returning id`,
      [tenantId, input.sucursal_id, input.nombre.trim()]
    );
    const cajaId = insCaja.rows[0].id;

    // 2. Crear series electrónicas asociadas a la caja
    const seriesConfig = [
      { tipo: 'boleta', serie: input.serie_boleta },
      { tipo: 'factura', serie: input.serie_factura },
      { tipo: 'nota_venta', serie: input.serie_nota },
    ];

    for (const sc of seriesConfig) {
      await client.query(
        `insert into public.series_comprobante (
           tenant_id, sucursal_id, caja_id, tipo, serie, ultimo_numero
         ) values (
           $1, $2, $3, $4, $5, 0
         )`,
        [tenantId, input.sucursal_id, cajaId, sc.tipo, sc.serie]
      );
    }

    await client.query('COMMIT');
    revalidatePath('/usuarios');
    revalidatePath('/caja');
    revalidatePath('/pos');

    return { success: true, cajaId };
  } catch (err: any) {
    await client.query('ROLLBACK');
    console.error('Error en guardarCajaAction:', err);
    return { success: false, error: err.message || 'Error al crear terminal de caja.' };
  } finally {
    client.release();
  }
}

export interface ActualizarPerfilQFInput {
  nombres: string;
  apellidos: string;
  dni: string;
  cqfp?: string | null;
  nuevoPin?: string | null;
}

export async function actualizarPerfilQFAction(
  input: ActualizarPerfilQFInput
): Promise<{ success: boolean; error?: string; user?: any }> {
  const currentUser = await getSessionUser();
  if (!currentUser) {
    return { success: false, error: 'Debe iniciar sesión para actualizar su perfil.' };
  }

  const nombres = input.nombres?.trim();
  const apellidos = input.apellidos?.trim();
  const dni = input.dni?.trim();
  const cqfp = input.cqfp?.trim() || null;
  const pin = input.nuevoPin?.trim();

  if (!nombres || nombres.length < 2) {
    return { success: false, error: 'Ingrese sus nombres completos.' };
  }
  if (!apellidos || apellidos.length < 2) {
    return { success: false, error: 'Ingrese sus apellidos completos.' };
  }
  if (!dni || dni.length !== 8 || !/^\d+$/.test(dni)) {
    return { success: false, error: 'El DNI debe tener exactamente 8 dígitos numéricos.' };
  }

  // Si es director técnico, validar que tenga colegiatura CQFP
  if (currentUser.rol === 'director_tecnico' && (!cqfp || cqfp.length < 3)) {
    return {
      success: false,
      error: 'El número de Colegiatura CQFP es obligatorio para el Director Técnico (Q.F.).',
    };
  }

  // Si desea cambiar PIN, validar longitud
  if (pin && (pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin))) {
    return { success: false, error: 'El nuevo PIN de acceso debe tener entre 4 y 6 dígitos numéricos.' };
  }

  const client = await pool.connect();
  try {
    // 1. Verificar si el DNI ya pertenece a otro usuario en la plataforma
    const checkDni = await client.query(
      `select id from public.perfiles where dni = $1 and id <> $2 limit 1`,
      [dni, currentUser.id]
    );
    if (checkDni.rows.length > 0) {
      return { success: false, error: `Ya existe otro usuario registrado con el DNI ${dni}.` };
    }

    // 2. Actualizar perfil
    if (pin) {
      const hashed = await hashPin(pin);
      await client.query(
        `update public.perfiles
         set nombres = $1, apellidos = $2, dni = $3, cqfp = $4, pin_hash = $5, updated_at = now()
         where id = $6 and tenant_id = $7`,
        [nombres, apellidos, dni, cqfp, hashed, currentUser.id, currentUser.tenantId]
      );
    } else {
      await client.query(
        `update public.perfiles
         set nombres = $1, apellidos = $2, dni = $3, cqfp = $4, updated_at = now()
         where id = $5 and tenant_id = $6`,
        [nombres, apellidos, dni, cqfp, currentUser.id, currentUser.tenantId]
      );
    }

    // 3. Actualizar la cookie de sesión firmada
    const cookieStore = await cookies();
    const updatedUserSession = {
      ...currentUser,
      nombres,
      apellidos,
      nombreCompleto: `${nombres} ${apellidos}`,
      dni,
      cqfp,
    };
    const token = await signSession(updatedUserSession);
    cookieStore.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    revalidatePath('/dashboard');
    revalidatePath('/usuarios');
    revalidatePath('/controlados');
    revalidatePath('/perfil');

    return { success: true, user: updatedUserSession };
  } catch (err: any) {
    console.error('Error al actualizar perfil QF:', err);
    return { success: false, error: err.message || 'Error al guardar los datos del perfil.' };
  } finally {
    client.release();
  }
}
