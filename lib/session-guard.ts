import { queryOne } from '@/lib/db';
import type { UserSession } from '@/lib/permissions';

export type SessionRevocationCode =
  | 'suspendida'
  | 'rechazada'
  | 'pendiente'
  | 'usuario_inactivo';

export interface SessionAccessCheck {
  allowed: boolean;
  reasonCode?: SessionRevocationCode;
  message?: string;
}

interface ActiveSessionRow {
  perfil_activo: boolean;
  es_superadmin: boolean;
  tenant_activo: boolean;
  estado_aprobacion: string;
  motivo_rechazo: string | null;
}

/**
 * Verifica en vivo contra PostgreSQL que tanto el perfil de usuario
 * como su botica (para usuarios no-superadmin) continúen activos y aprobados.
 */
export async function validateActiveSessionAccess(
  user: UserSession
): Promise<SessionAccessCheck> {
  try {
    const row = await queryOne<ActiveSessionRow>(
      `SELECT p.activo AS perfil_activo,
              coalesce(p.es_superadmin, false) AS es_superadmin,
              t.activo AS tenant_activo,
              coalesce(t.estado_aprobacion, 'aprobado') AS estado_aprobacion,
              t.motivo_rechazo
         FROM public.perfiles p
         JOIN public.tenants t ON t.id = p.tenant_id
        WHERE p.id = $1
        LIMIT 1`,
      [user.id]
    );

    if (!row || !row.perfil_activo) {
      return {
        allowed: false,
        reasonCode: 'usuario_inactivo',
        message: 'Tu cuenta de usuario fue desactivada. Contacte al Administrador.',
      };
    }

    if (!row.es_superadmin) {
      if (row.estado_aprobacion === 'pendiente') {
        return {
          allowed: false,
          reasonCode: 'pendiente',
          message: 'Tu solicitud de botica está pendiente de aprobación por el Superadministrador.',
        };
      }

      if (row.estado_aprobacion === 'rechazado') {
        return {
          allowed: false,
          reasonCode: 'rechazada',
          message:
            'Tu solicitud de registro fue rechazada.' +
            (row.motivo_rechazo ? ` Motivo: ${row.motivo_rechazo}` : ''),
        };
      }

      if (row.estado_aprobacion === 'suspendido' || !row.tenant_activo) {
        return {
          allowed: false,
          reasonCode: 'suspendida',
          message: 'Esta botica se encuentra suspendida temporalmente. Contacte al soporte de BotiGest.',
        };
      }
    }

    return { allowed: true };
  } catch (err) {
    console.warn('[session-guard] Error validando sesión activa:', err);
    return { allowed: true };
  }
}
