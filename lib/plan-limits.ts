import { query, queryOne } from '@/lib/db';
import type { PlanSaasItem } from '@/features/superadmin/types';

export interface CuotaValidationResult {
  allowed: boolean;
  error?: string;
}

const DEFAULT_PUBLIC_PLANES: PlanSaasItem[] = [
  {
    codigo: 'basico',
    nombre: 'Plan Básico',
    descripcion: 'Ideal para boticas independientes con una sede y caja principal.',
    precio_mensual: 69,
    max_sucursales: 1,
    max_usuarios: 3,
    max_cajas: 1,
    incluye_sunat: true,
    incluye_digemid: false,
    incluye_reportes: false,
    incluye_multisede: false,
    visible_registro: true,
    activo: true,
    orden: 1,
  },
  {
    codigo: 'pro',
    nombre: 'Plan Pro',
    descripcion: 'Gestión completa DIGEMID, controlados, reportes oficiales y facturación SUNAT.',
    precio_mensual: 129,
    max_sucursales: 3,
    max_usuarios: 10,
    max_cajas: 4,
    incluye_sunat: true,
    incluye_digemid: true,
    incluye_reportes: true,
    incluye_multisede: true,
    visible_registro: true,
    activo: true,
    orden: 2,
  },
  {
    codigo: 'cadena',
    nombre: 'Plan Cadena',
    descripcion: 'Multi-sucursal sin límites de sedes, cajas ni usuarios para cadenas farmacéuticas.',
    precio_mensual: 249,
    max_sucursales: null,
    max_usuarios: null,
    max_cajas: null,
    incluye_sunat: true,
    incluye_digemid: true,
    incluye_reportes: true,
    incluye_multisede: true,
    visible_registro: true,
    activo: true,
    orden: 3,
  },
];

export async function validarCuotaUsuarios(tenantId: string): Promise<CuotaValidationResult> {
  const row = await queryOne<{
    plan_nombre: string | null;
    max_usuarios: number | null;
    activos: number;
  }>(
    `select
       p.nombre as plan_nombre,
       p.max_usuarios,
       (
         select count(*)::int
         from public.perfiles u
         where u.tenant_id = t.id
           and u.activo = true
           and coalesce(u.es_superadmin, false) = false
       ) as activos
     from public.tenants t
     left join public.planes_saas p on p.codigo = t.plan
     where t.id = $1
     limit 1`,
    [tenantId]
  );

  if (!row || row.max_usuarios === null || row.max_usuarios === undefined) {
    return { allowed: true };
  }

  if (Number(row.activos) >= Number(row.max_usuarios)) {
    const planNombre = row.plan_nombre || 'tu plan actual';
    return {
      allowed: false,
      error: `Límite del plan alcanzado: ${planNombre} permite hasta ${row.max_usuarios} usuario(s) activos. Solicita una mejora de plan al Superadministrador.`,
    };
  }

  return { allowed: true };
}

export async function validarCuotaCajas(tenantId: string): Promise<CuotaValidationResult> {
  const row = await queryOne<{
    plan_nombre: string | null;
    max_cajas: number | null;
    activas: number;
  }>(
    `select
       p.nombre as plan_nombre,
       p.max_cajas,
       (
         select count(*)::int
         from public.cajas c
         where c.tenant_id = t.id
           and c.activo = true
       ) as activas
     from public.tenants t
     left join public.planes_saas p on p.codigo = t.plan
     where t.id = $1
     limit 1`,
    [tenantId]
  );

  if (!row || row.max_cajas === null || row.max_cajas === undefined) {
    return { allowed: true };
  }

  if (Number(row.activas) >= Number(row.max_cajas)) {
    const planNombre = row.plan_nombre || 'tu plan actual';
    return {
      allowed: false,
      error: `Límite del plan alcanzado: ${planNombre} permite hasta ${row.max_cajas} caja(s) activas. Solicita una mejora de plan al Superadministrador.`,
    };
  }

  return { allowed: true };
}

export async function obtenerPlanesPublicosRegistro(): Promise<PlanSaasItem[]> {
  try {
    const rows = await query<any>(
      `select
         codigo,
         nombre,
         descripcion,
         precio_mensual,
         max_sucursales,
         max_usuarios,
         max_cajas,
         incluye_sunat,
         incluye_digemid,
         incluye_reportes,
         incluye_multisede,
         visible_registro,
         activo,
         orden
       from public.planes_saas
       where activo = true
         and visible_registro = true
       order by orden asc, precio_mensual asc`
    );

    if (rows.length === 0) return DEFAULT_PUBLIC_PLANES;

    return rows.map((r) => ({
      codigo: r.codigo,
      nombre: r.nombre,
      descripcion: r.descripcion || '',
      precio_mensual: Number(r.precio_mensual) || 0,
      max_sucursales: r.max_sucursales !== null ? Number(r.max_sucursales) : null,
      max_usuarios: r.max_usuarios !== null ? Number(r.max_usuarios) : null,
      max_cajas: r.max_cajas !== null ? Number(r.max_cajas) : null,
      incluye_sunat: Boolean(r.incluye_sunat),
      incluye_digemid: Boolean(r.incluye_digemid),
      incluye_reportes: Boolean(r.incluye_reportes),
      incluye_multisede: Boolean(r.incluye_multisede),
      visible_registro: Boolean(r.visible_registro),
      activo: Boolean(r.activo),
      orden: Number(r.orden) || 1,
    }));
  } catch (err) {
    console.warn('[obtenerPlanesPublicosRegistro] Usando planes por defecto:', err);
    return DEFAULT_PUBLIC_PLANES;
  }
}
