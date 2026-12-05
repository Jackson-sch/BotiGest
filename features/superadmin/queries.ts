import { query } from '@/lib/db';
import type { BoticaTenantSummary, EstadoAprobacionBotica, PlanBotica } from './types';

export async function obtenerBoticasSuperadmin(): Promise<BoticaTenantSummary[]> {
  try {
    const sql = `
      select
        t.id,
        t.ruc,
        t.razon_social,
        t.nombre_comercial,
        t.plan,
        t.activo,
        coalesce(t.estado_aprobacion, 'aprobado') as estado_aprobacion,
        coalesce(t.contacto_email, t.configuracion->>'email_contacto') as contacto_email,
        coalesce(t.contacto_telefono, t.configuracion->>'telefono_contacto') as contacto_telefono,
        t.motivo_rechazo,
        to_char(t.created_at, 'DD/MM/YYYY HH24:MI') as created_at,
        to_char(t.aprobado_at, 'DD/MM/YYYY HH24:MI') as aprobado_at,
        (
          select p.nombres || ' ' || p.apellidos
          from public.perfiles p
          where p.tenant_id = t.id
            and p.rol in ('propietario', 'administrador')
            and coalesce(p.es_superadmin, false) = false
          order by (case when p.rol = 'propietario' then 0 else 1 end), p.created_at asc
          limit 1
        ) as propietario_nombre,
        (
          select p.dni
          from public.perfiles p
          where p.tenant_id = t.id
            and p.rol in ('propietario', 'administrador')
            and coalesce(p.es_superadmin, false) = false
          order by (case when p.rol = 'propietario' then 0 else 1 end), p.created_at asc
          limit 1
        ) as propietario_dni,
        (select count(*)::int from public.sucursales s where s.tenant_id = t.id) as total_sucursales,
        (
          select count(*)::int
          from public.perfiles u
          where u.tenant_id = t.id and coalesce(u.es_superadmin, false) = false
        ) as total_usuarios
      from public.tenants t
      order by
        case coalesce(t.estado_aprobacion, 'aprobado')
          when 'pendiente' then 0
          when 'aprobado' then 1
          when 'suspendido' then 2
          else 3
        end,
        t.created_at desc
    `;

    const rows = await query<any>(sql);
    return rows.map((r) => ({
      id: r.id,
      ruc: r.ruc,
      razon_social: r.razon_social,
      nombre_comercial: r.nombre_comercial,
      plan: (r.plan || 'basico') as PlanBotica,
      activo: Boolean(r.activo),
      estado_aprobacion: (r.estado_aprobacion || 'aprobado') as EstadoAprobacionBotica,
      contacto_email: r.contacto_email || null,
      contacto_telefono: r.contacto_telefono || null,
      motivo_rechazo: r.motivo_rechazo || null,
      created_at: r.created_at,
      aprobado_at: r.aprobado_at || null,
      propietario_nombre: r.propietario_nombre || null,
      propietario_dni: r.propietario_dni || null,
      total_sucursales: Number(r.total_sucursales) || 0,
      total_usuarios: Number(r.total_usuarios) || 0,
    }));
  } catch (err) {
    console.error('[obtenerBoticasSuperadmin] Error:', err);
    return [];
  }
}
