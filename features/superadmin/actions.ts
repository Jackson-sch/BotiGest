'use server';

import { z } from 'zod';
import { pool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import type { PlanBotica } from './types';

const planSaasSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{2,32}$/, 'El código debe tener 2–32 caracteres alfanuméricos o guiones.'),
  nombre: z.string().trim().min(2, 'Ingrese el nombre del plan.').max(60),
  descripcion: z.string().trim().max(240).default(''),
  precio_mensual: z.coerce.number().min(0, 'El precio no puede ser negativo.').max(99999),
  max_sucursales: z.number().int().positive('Máximo de sucursales debe ser mayor a 0.').nullable(),
  max_usuarios: z.number().int().positive('Máximo de usuarios debe ser mayor a 0.').nullable(),
  max_cajas: z.number().int().positive('Máximo de cajas debe ser mayor a 0.').nullable(),
  incluye_sunat: z.boolean(),
  incluye_digemid: z.boolean(),
  incluye_reportes: z.boolean(),
  incluye_multisede: z.boolean(),
  visible_registro: z.boolean(),
  activo: z.boolean(),
  orden: z.coerce.number().int().min(1).max(999),
});

export type GuardarPlanSaasInput = z.infer<typeof planSaasSchema>;

export interface SuperadminActionResult {
  success: boolean;
  message?: string;
  error?: string;
}

async function assertSuperadmin() {
  const user = await getSessionUser();
  if (!user || !user.isSuperAdmin) {
    return null;
  }
  return user;
}

export async function aprobarBoticaAction(tenantId: string): Promise<SuperadminActionResult> {
  const user = await assertSuperadmin();
  if (!user) {
    return { success: false, error: 'Acceso denegado: reservado al Superadministrador.' };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `UPDATE public.tenants
          SET activo = true,
              estado_aprobacion = 'aprobado',
              motivo_rechazo = null,
              aprobado_at = now(),
              aprobado_por = $2,
              updated_at = now()
        WHERE id = $1`,
      [tenantId, user.id]
    );

    await client.query(
      `UPDATE public.perfiles
          SET activo = true,
              updated_at = now()
        WHERE tenant_id = $1
          AND rol IN ('propietario', 'administrador')
          AND coalesce(es_superadmin, false) = false`,
      [tenantId]
    );

    await client.query('COMMIT');
    revalidatePath('/superadmin');
    revalidatePath('/dashboard');
    return { success: true, message: 'Botica aprobada y activada. El propietario ya puede iniciar sesión.' };
  } catch (err: any) {
    await client.query('ROLLBACK');
    return { success: false, error: err.message || 'Error al aprobar la botica.' };
  } finally {
    client.release();
  }
}

export async function rechazarBoticaAction(
  tenantId: string,
  motivo: string
): Promise<SuperadminActionResult> {
  const user = await assertSuperadmin();
  if (!user) {
    return { success: false, error: 'Acceso denegado: reservado al Superadministrador.' };
  }

  const cleanMotivo = motivo.trim();
  if (cleanMotivo.length < 4) {
    return { success: false, error: 'Indica un motivo breve para el rechazo (mínimo 4 caracteres).' };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `UPDATE public.tenants
          SET activo = false,
              estado_aprobacion = 'rechazado',
              motivo_rechazo = $2,
              updated_at = now()
        WHERE id = $1`,
      [tenantId, cleanMotivo]
    );

    await client.query(
      `UPDATE public.perfiles
          SET activo = false,
              updated_at = now()
        WHERE tenant_id = $1 AND coalesce(es_superadmin, false) = false`,
      [tenantId]
    );

    await client.query('COMMIT');
    revalidatePath('/superadmin');
    revalidatePath('/dashboard');
    return { success: true, message: 'Solicitud rechazada correctamente.' };
  } catch (err: any) {
    await client.query('ROLLBACK');
    return { success: false, error: err.message || 'Error al rechazar la solicitud.' };
  } finally {
    client.release();
  }
}

export async function suspenderBoticaAction(tenantId: string): Promise<SuperadminActionResult> {
  const user = await assertSuperadmin();
  if (!user) {
    return { success: false, error: 'Acceso denegado: reservado al Superadministrador.' };
  }

  try {
    await pool.query(
      `UPDATE public.tenants
          SET activo = false,
              estado_aprobacion = 'suspendido',
              updated_at = now()
        WHERE id = $1`,
      [tenantId]
    );
    revalidatePath('/superadmin');
    revalidatePath('/dashboard');
    return { success: true, message: 'Botica suspendida temporalmente.' };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error al suspender la botica.' };
  }
}

export async function cambiarPlanBoticaAction(
  tenantId: string,
  plan: PlanBotica
): Promise<SuperadminActionResult> {
  const user = await assertSuperadmin();
  if (!user) {
    return { success: false, error: 'Acceso denegado: reservado al Superadministrador.' };
  }

  try {
    const planRes = await pool.query<{ codigo: string; nombre: string }>(
      `SELECT codigo, nombre FROM public.planes_saas WHERE codigo = $1 AND activo = true LIMIT 1`,
      [plan]
    );
    if (planRes.rows.length === 0) {
      return { success: false, error: 'El plan seleccionado no existe o está inactivo.' };
    }

    await pool.query(
      `UPDATE public.tenants SET plan = $2, updated_at = now() WHERE id = $1`,
      [tenantId, planRes.rows[0].codigo]
    );
    revalidatePath('/superadmin');
    revalidatePath('/superadmin/planes');
    return { success: true, message: `Plan actualizado a "${planRes.rows[0].nombre}".` };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error al actualizar el plan.' };
  }
}

export async function actualizarVencimientoPlanAction(
  tenantId: string,
  fechaVence: string | null
): Promise<SuperadminActionResult> {
  const user = await assertSuperadmin();
  if (!user) {
    return { success: false, error: 'Acceso denegado: reservado al Superadministrador.' };
  }

  const cleanDate = fechaVence ? fechaVence.trim() : null;
  if (cleanDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return { success: false, error: 'Formato de fecha inválido (use YYYY-MM-DD).' };
  }

  try {
    await pool.query(
      `UPDATE public.tenants SET plan_vence_at = $2::date, updated_at = now() WHERE id = $1`,
      [tenantId, cleanDate]
    );
    revalidatePath('/superadmin');
    return {
      success: true,
      message: cleanDate
        ? `Vigencia actualizada hasta ${cleanDate}.`
        : 'Fecha de vencimiento eliminada (sin vencimiento).',
    };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error al actualizar vigencia.' };
  }
}

export async function guardarPlanSaasAction(
  rawInput: GuardarPlanSaasInput
): Promise<SuperadminActionResult> {
  const user = await assertSuperadmin();
  if (!user) {
    return { success: false, error: 'Acceso denegado: reservado al Superadministrador.' };
  }

  const parsed = planSaasSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.errors.map((e) => e.message).join(' '),
    };
  }

  const d = parsed.data;
  try {
    const res = await pool.query(
      `UPDATE public.planes_saas
          SET nombre = $2,
              descripcion = $3,
              precio_mensual = $4,
              max_sucursales = $5,
              max_usuarios = $6,
              max_cajas = $7,
              incluye_sunat = $8,
              incluye_digemid = $9,
              incluye_reportes = $10,
              incluye_multisede = $11,
              visible_registro = $12,
              activo = $13,
              orden = $14,
              updated_at = now()
        WHERE codigo = $1`,
      [
        d.codigo,
        d.nombre,
        d.descripcion,
        d.precio_mensual,
        d.max_sucursales,
        d.max_usuarios,
        d.max_cajas,
        d.incluye_sunat,
        d.incluye_digemid,
        d.incluye_reportes,
        d.incluye_multisede,
        d.visible_registro,
        d.activo,
        d.orden,
      ]
    );

    if (res.rowCount === 0) {
      return { success: false, error: 'El plan indicado no existe.' };
    }

    revalidatePath('/superadmin');
    revalidatePath('/superadmin/planes');
    revalidatePath('/registro');
    revalidatePath('/');
    return { success: true, message: `Plan "${d.nombre}" actualizado correctamente.` };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error al guardar el plan.' };
  }
}

export async function crearPlanSaasAction(
  rawInput: GuardarPlanSaasInput
): Promise<SuperadminActionResult> {
  const user = await assertSuperadmin();
  if (!user) {
    return { success: false, error: 'Acceso denegado: reservado al Superadministrador.' };
  }

  const parsed = planSaasSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.errors.map((e) => e.message).join(' '),
    };
  }

  const d = parsed.data;
  try {
    const exists = await pool.query(
      `SELECT codigo FROM public.planes_saas WHERE codigo = $1 LIMIT 1`,
      [d.codigo]
    );
    if (exists.rows.length > 0) {
      return { success: false, error: `Ya existe un plan con el código "${d.codigo}".` };
    }

    await pool.query(
      `INSERT INTO public.planes_saas (
        codigo, nombre, descripcion, precio_mensual,
        max_sucursales, max_usuarios, max_cajas,
        incluye_sunat, incluye_digemid, incluye_reportes, incluye_multisede,
        visible_registro, activo, orden
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7,
        $8, $9, $10, $11,
        $12, $13, $14
      )`,
      [
        d.codigo,
        d.nombre,
        d.descripcion,
        d.precio_mensual,
        d.max_sucursales,
        d.max_usuarios,
        d.max_cajas,
        d.incluye_sunat,
        d.incluye_digemid,
        d.incluye_reportes,
        d.incluye_multisede,
        d.visible_registro,
        d.activo,
        d.orden,
      ]
    );

    revalidatePath('/superadmin');
    revalidatePath('/superadmin/planes');
    revalidatePath('/registro');
    revalidatePath('/');
    return { success: true, message: `Plan "${d.nombre}" creado correctamente.` };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error al crear el plan.' };
  }
}
