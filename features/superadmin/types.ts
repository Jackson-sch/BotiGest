export type EstadoAprobacionBotica = 'pendiente' | 'aprobado' | 'rechazado' | 'suspendido';
export type PlanBotica = 'basico' | 'pro' | 'cadena';

export interface BoticaTenantSummary {
  id: string;
  ruc: string;
  razon_social: string;
  nombre_comercial: string;
  plan: PlanBotica;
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
}
