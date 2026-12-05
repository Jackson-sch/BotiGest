import { query } from '@/lib/db';
import type {
  BoticaTenantSummary,
  EstadoAprobacionBotica,
  PlanBotica,
  PlanSaasItem,
  BoticaMetricaSaas,
  DistribucionPlanMetrica,
  ActividadDiariaSaas,
  MetricasSaasResumen,
  SaludActividadBotica,
} from './types';

export async function obtenerBoticasSuperadmin(): Promise<BoticaTenantSummary[]> {
  try {
    const sql = `
      select
        t.id,
        t.ruc,
        t.razon_social,
        t.nombre_comercial,
        t.plan,
        to_char(t.plan_vence_at, 'YYYY-MM-DD') as plan_vence_at,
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
        ) as total_usuarios,
        (
          select count(*)::int
          from public.cajas c
          where c.tenant_id = t.id and c.activo = true
        ) as total_cajas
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
      plan_vence_at: r.plan_vence_at || null,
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
      total_cajas: Number(r.total_cajas) || 0,
    }));
  } catch (err) {
    console.error('[obtenerBoticasSuperadmin] Error:', err);
    return [];
  }
}

export async function obtenerPlanesSuperadmin(): Promise<PlanSaasItem[]> {
  try {
    const sql = `
      select
        p.codigo,
        p.nombre,
        p.descripcion,
        p.precio_mensual,
        p.max_sucursales,
        p.max_usuarios,
        p.max_cajas,
        p.incluye_sunat,
        p.incluye_digemid,
        p.incluye_reportes,
        p.incluye_multisede,
        p.visible_registro,
        p.activo,
        p.orden,
        (select count(*)::int from public.tenants t where t.plan = p.codigo) as total_boticas
      from public.planes_saas p
      order by p.orden asc, p.precio_mensual asc
    `;
    const rows = await query<any>(sql);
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
      total_boticas: Number(r.total_boticas) || 0,
    }));
  } catch (err) {
    console.error('[obtenerPlanesSuperadmin] Error:', err);
    return [];
  }
}

export async function obtenerMetricasSaas(): Promise<MetricasSaasResumen> {
  const emptyResumen: MetricasSaasResumen = {
    mrr_estimado: 0,
    boticas_activas: 0,
    boticas_pendientes: 0,
    boticas_en_riesgo: 0,
    oportunidades_upgrade: 0,
    comprobantes_30d_total: 0,
    movimientos_30d_total: 0,
    distribucion_planes: [],
    actividad_diaria: [],
    boticas: [],
  };

  try {
    // Telemetría estrictamente de uso SaaS: conteos operativos y cuotas (nunca montos S/ ni datos clínicos)
    const boticasSql = `
      with ultima_op as (
        select
          t.id as tenant_id,
          nullif(
            greatest(
              coalesce((select max(v.created_at) from public.ventas v where v.tenant_id = t.id), '1970-01-01'::timestamptz),
              coalesce((select max(m.created_at) from public.movimientos_stock m where m.tenant_id = t.id), '1970-01-01'::timestamptz),
              coalesce((select max(tc.apertura_at) from public.turnos_caja tc where tc.tenant_id = t.id), '1970-01-01'::timestamptz)
            ),
            '1970-01-01'::timestamptz
          ) as last_at
        from public.tenants t
      )
      select
        t.id,
        t.ruc,
        t.nombre_comercial,
        t.plan,
        coalesce(p.nombre, t.plan) as plan_nombre,
        coalesce(p.precio_mensual, 0) as precio_mensual,
        t.activo,
        coalesce(t.estado_aprobacion, 'aprobado') as estado_aprobacion,
        to_char(t.plan_vence_at, 'YYYY-MM-DD') as plan_vence_at,
        (select count(*)::int from public.sucursales s where s.tenant_id = t.id and s.activo = true) as total_sucursales,
        p.max_sucursales,
        (
          select count(*)::int
          from public.perfiles u
          where u.tenant_id = t.id
            and u.activo = true
            and coalesce(u.es_superadmin, false) = false
        ) as total_usuarios,
        p.max_usuarios,
        (select count(*)::int from public.cajas c where c.tenant_id = t.id and c.activo = true) as total_cajas,
        p.max_cajas,
        (select count(*)::int from public.productos pr where pr.tenant_id = t.id and pr.activo = true) as total_productos,
        (
          select count(*)::int
          from public.ventas v
          where v.tenant_id = t.id and v.created_at >= now() - interval '7 days'
        ) as comprobantes_7d,
        (
          select count(*)::int
          from public.ventas v
          where v.tenant_id = t.id and v.created_at >= now() - interval '30 days'
        ) as comprobantes_30d,
        (
          select count(*)::int
          from public.movimientos_stock m
          where m.tenant_id = t.id and m.created_at >= now() - interval '30 days'
        ) as movimientos_30d,
        to_char(uo.last_at at time zone 'America/Lima', 'DD/MM/YYYY HH24:MI') as ultima_actividad,
        case
          when uo.last_at is null then null
          else greatest(0, floor(extract(epoch from (now() - uo.last_at)) / 86400)::int)
        end as dias_sin_actividad,
        greatest(0, floor(extract(epoch from (now() - t.created_at)) / 86400)::int) as dias_desde_registro
      from public.tenants t
      left join public.planes_saas p on p.codigo = t.plan
      left join ultima_op uo on uo.tenant_id = t.id
    `;

    const distribucionSql = `
      select
        p.codigo,
        p.nombre,
        p.precio_mensual,
        count(t.id)::int as boticas_activas,
        coalesce(sum(case when t.id is not null then p.precio_mensual else 0 end), 0) as mrr_aporte
      from public.planes_saas p
      left join public.tenants t
        on t.plan = p.codigo
       and t.activo = true
       and coalesce(t.estado_aprobacion, 'aprobado') = 'aprobado'
      where p.activo = true
      group by p.codigo, p.nombre, p.precio_mensual, p.orden
      order by p.orden asc, p.precio_mensual asc
    `;

    const diariaSql = `
      select
        to_char(d::date, 'YYYY-MM-DD') as fecha,
        to_char(d::date, 'DD/MM') as etiqueta,
        count(v.id)::int as comprobantes
      from generate_series(
        (current_timestamp at time zone 'America/Lima')::date - interval '13 days',
        (current_timestamp at time zone 'America/Lima')::date,
        interval '1 day'
      ) as d
      left join public.ventas v
        on (v.created_at at time zone 'America/Lima')::date = d::date
      group by d::date
      order by d::date asc
    `;

    const [boticaRows, distRows, diariaRows] = await Promise.all([
      query<any>(boticasSql),
      query<any>(distribucionSql),
      query<any>(diariaSql),
    ]);

    let mrrEstimado = 0;
    let boticasActivas = 0;
    let boticasPendientes = 0;
    let boticasEnRiesgo = 0;
    let oportunidadesUpgrade = 0;
    let comprobantes30dTotal = 0;
    let movimientos30dTotal = 0;

    const boticas: BoticaMetricaSaas[] = boticaRows.map((r) => {
      const estadoAprobacion = (r.estado_aprobacion || 'aprobado') as EstadoAprobacionBotica;
      const activo = Boolean(r.activo);
      const precioMensual = Number(r.precio_mensual) || 0;
      const totalSucursales = Number(r.total_sucursales) || 0;
      const maxSucursales = r.max_sucursales !== null ? Number(r.max_sucursales) : null;
      const totalUsuarios = Number(r.total_usuarios) || 0;
      const maxUsuarios = r.max_usuarios !== null ? Number(r.max_usuarios) : null;
      const totalCajas = Number(r.total_cajas) || 0;
      const maxCajas = r.max_cajas !== null ? Number(r.max_cajas) : null;
      const comprobantes7d = Number(r.comprobantes_7d) || 0;
      const comprobantes30d = Number(r.comprobantes_30d) || 0;
      const movimientos30d = Number(r.movimientos_30d) || 0;
      const diasSinActividad =
        r.dias_sin_actividad !== null && r.dias_sin_actividad !== undefined
          ? Number(r.dias_sin_actividad)
          : null;
      const diasDesdeRegistro = Number(r.dias_desde_registro) || 0;

      const isOperativa = activo && estadoAprobacion === 'aprobado';
      if (isOperativa) {
        boticasActivas += 1;
        mrrEstimado += precioMensual;
      }
      if (estadoAprobacion === 'pendiente') {
        boticasPendientes += 1;
      }

      comprobantes30dTotal += comprobantes30d;
      movimientos30dTotal += movimientos30d;

      // Salud de actividad
      let salud: SaludActividadBotica = 'activa';
      if (comprobantes7d >= 10 || comprobantes30d >= 30 || movimientos30d >= 40) {
        salud = 'muy_activa';
      } else if (
        isOperativa &&
        ((diasSinActividad !== null && diasSinActividad > 14) ||
          (diasSinActividad === null && diasDesdeRegistro > 7))
      ) {
        salud = 'en_riesgo';
        boticasEnRiesgo += 1;
      } else if (diasSinActividad === null && diasDesdeRegistro <= 7) {
        salud = 'nueva';
      }

      // Consumo máximo de cuotas
      const quotaCandidates: Array<{ pct: number; label: string }> = [];
      if (maxUsuarios && maxUsuarios > 0) {
        quotaCandidates.push({
          pct: Math.round((totalUsuarios / maxUsuarios) * 100),
          label: `Usuarios ${totalUsuarios}/${maxUsuarios}`,
        });
      }
      if (maxCajas && maxCajas > 0) {
        quotaCandidates.push({
          pct: Math.round((totalCajas / maxCajas) * 100),
          label: `Cajas ${totalCajas}/${maxCajas}`,
        });
      }
      if (maxSucursales && maxSucursales > 0) {
        quotaCandidates.push({
          pct: Math.round((totalSucursales / maxSucursales) * 100),
          label: `Sedes ${totalSucursales}/${maxSucursales}`,
        });
      }

      quotaCandidates.sort((a, b) => b.pct - a.pct);
      const topQuota = quotaCandidates[0];
      const maxUsoCuotaPct = topQuota ? Math.min(100, topQuota.pct) : 0;
      const cuotaCriticaLabel = topQuota && topQuota.pct >= 80 ? topQuota.label : null;

      if (isOperativa && maxUsoCuotaPct >= 80) {
        oportunidadesUpgrade += 1;
      }

      return {
        id: r.id,
        ruc: r.ruc,
        nombre_comercial: r.nombre_comercial,
        plan: r.plan,
        plan_nombre: r.plan_nombre || r.plan,
        precio_mensual: precioMensual,
        activo,
        estado_aprobacion: estadoAprobacion,
        plan_vence_at: r.plan_vence_at || null,
        total_sucursales: totalSucursales,
        max_sucursales: maxSucursales,
        total_usuarios: totalUsuarios,
        max_usuarios: maxUsuarios,
        total_cajas: totalCajas,
        max_cajas: maxCajas,
        total_productos: Number(r.total_productos) || 0,
        comprobantes_7d: comprobantes7d,
        comprobantes_30d: comprobantes30d,
        movimientos_30d: movimientos30d,
        ultima_actividad: r.ultima_actividad || null,
        dias_sin_actividad: diasSinActividad,
        salud,
        max_uso_cuota_pct: maxUsoCuotaPct,
        cuota_critica_label: cuotaCriticaLabel,
      };
    });

    boticas.sort((a, b) => {
      if (b.comprobantes_30d !== a.comprobantes_30d) {
        return b.comprobantes_30d - a.comprobantes_30d;
      }
      if (b.movimientos_30d !== a.movimientos_30d) {
        return b.movimientos_30d - a.movimientos_30d;
      }
      return a.nombre_comercial.localeCompare(b.nombre_comercial);
    });

    const distribucion_planes: DistribucionPlanMetrica[] = distRows.map((d) => ({
      codigo: d.codigo,
      nombre: d.nombre,
      precio_mensual: Number(d.precio_mensual) || 0,
      boticas_activas: Number(d.boticas_activas) || 0,
      mrr_aporte: Number(d.mrr_aporte) || 0,
    }));

    const actividad_diaria: ActividadDiariaSaas[] = diariaRows.map((a) => ({
      fecha: a.fecha,
      etiqueta: a.etiqueta,
      comprobantes: Number(a.comprobantes) || 0,
    }));

    return {
      mrr_estimado: mrrEstimado,
      boticas_activas: boticasActivas,
      boticas_pendientes: boticasPendientes,
      boticas_en_riesgo: boticasEnRiesgo,
      oportunidades_upgrade: oportunidadesUpgrade,
      comprobantes_30d_total: comprobantes30dTotal,
      movimientos_30d_total: movimientos30dTotal,
      distribucion_planes,
      actividad_diaria,
      boticas,
    };
  } catch (err) {
    console.error('[obtenerMetricasSaas] Error:', err);
    return emptyResumen;
  }
}
