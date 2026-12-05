export type EstadoAprobacionBotica = 'pendiente' | 'aprobado' | 'rechazado' | 'suspendido';
export type PlanBotica = string;

export interface PlanSaasItem {
  codigo: string;
  nombre: string;
  descripcion: string;
  precio_mensual: number;
  max_sucursales: number | null;
  max_usuarios: number | null;
  max_cajas: number | null;
  incluye_sunat: boolean;
  incluye_digemid: boolean;
  incluye_reportes: boolean;
  incluye_multisede: boolean;
  visible_registro: boolean;
  activo: boolean;
  orden: number;
  total_boticas?: number;
}

export interface BoticaTenantSummary {
  id: string;
  ruc: string;
  razon_social: string;
  nombre_comercial: string;
  plan: PlanBotica;
  plan_vence_at: string | null;
  activo: boolean;
  estado_aprobacion: EstadoAprobacionBotica;
  contacto_email: string | null;
  contacto_telefono: string | null;
  motivo_rechazo: string | null;
  created_at: string;
  aprobado_at: string | null;
  propietario_nombre: string | null;
  propietario_dni: string | null;
  total_sucursales: number;
  total_usuarios: number;
  total_cajas: number;
}

export type SaludActividadBotica = 'muy_activa' | 'activa' | 'en_riesgo' | 'nueva';

export interface BoticaMetricaSaas {
  id: string;
  ruc: string;
  nombre_comercial: string;
  plan: string;
  plan_nombre: string;
  precio_mensual: number;
  activo: boolean;
  estado_aprobacion: EstadoAprobacionBotica;
  plan_vence_at: string | null;
  total_sucursales: number;
  max_sucursales: number | null;
  total_usuarios: number;
  max_usuarios: number | null;
  total_cajas: number;
  max_cajas: number | null;
  total_productos: number;
  comprobantes_7d: number;
  comprobantes_30d: number;
  movimientos_30d: number;
  ultima_actividad: string | null;
  dias_sin_actividad: number | null;
  salud: SaludActividadBotica;
  max_uso_cuota_pct: number;
  cuota_critica_label: string | null;
}

export interface DistribucionPlanMetrica {
  codigo: string;
  nombre: string;
  precio_mensual: number;
  boticas_activas: number;
  mrr_aporte: number;
}

export interface ActividadDiariaSaas {
  fecha: string;
  etiqueta: string;
  comprobantes: number;
}

export interface MetricasSaasResumen {
  mrr_estimado: number;
  boticas_activas: number;
  boticas_pendientes: number;
  boticas_en_riesgo: number;
  oportunidades_upgrade: number;
  comprobantes_30d_total: number;
  movimientos_30d_total: number;
  distribucion_planes: DistribucionPlanMetrica[];
  actividad_diaria: ActividadDiariaSaas[];
  boticas: BoticaMetricaSaas[];
}
