'use server';

import { pool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import type { PlanBotica } from './types';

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
        WHERE tenant_id = $1 AND rol IN ('propietario', 'administrador')`,
      [tenantId]
    );

    await client.query('COMMIT');
    revalidatePath('/superadmin');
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
  if (tenantId === user.tenantId) {
    return { success: false, error: 'No puedes rechazar la botica principal del Superadministrador.' };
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
  if (tenantId === user.tenantId) {
    return { success: false, error: 'No puedes suspender tu propia botica principal.' };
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
    await pool.query(
      `UPDATE public.tenants SET plan = $2, updated_at = now() WHERE id = $1`,
      [tenantId, plan]
    );
    revalidatePath('/superadmin');
    return { success: true, message: `Plan actualizado a "${plan.toUpperCase()}".` };
  } catch (err: any) {
    return { success: false, error: err.message || 'Error al actualizar el plan.' };
  }
}
