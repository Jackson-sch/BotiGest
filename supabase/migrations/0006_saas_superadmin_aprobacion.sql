-- Migration 0006: SaaS Multi-Botica con Registro Público y Aprobación por Superadmin

alter table public.perfiles
  add column if not exists es_superadmin boolean not null default false;

alter table public.tenants
  add column if not exists estado_aprobacion text not null default 'aprobado'
    check (estado_aprobacion in ('pendiente', 'aprobado', 'rechazado', 'suspendido')),
  add column if not exists contacto_email text,
  add column if not exists contacto_telefono text,
  add column if not exists motivo_rechazo text,
  add column if not exists aprobado_at timestamptz,
  add column if not exists aprobado_por uuid references public.perfiles(id) on delete set null;

create index if not exists idx_tenants_estado_aprobacion
  on public.tenants(estado_aprobacion, created_at desc);

-- Promover al Administrador principal inicial a Superadministrador de la plataforma
update public.perfiles
   set es_superadmin = true
 where dni = '40112233';
