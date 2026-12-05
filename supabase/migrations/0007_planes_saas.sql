-- Migration 0007: Configuración de Planes SaaS, Límites por Plan y Vencimiento de Suscripción

create table if not exists public.planes_saas (
  codigo text primary key,
  nombre text not null,
  descripcion text not null default '',
  precio_mensual numeric(10, 2) not null default 0 check (precio_mensual >= 0),
  max_sucursales integer check (max_sucursales is null or max_sucursales > 0),
  max_usuarios integer check (max_usuarios is null or max_usuarios > 0),
  max_cajas integer check (max_cajas is null or max_cajas > 0),
  incluye_sunat boolean not null default true,
  incluye_digemid boolean not null default true,
  incluye_reportes boolean not null default true,
  incluye_multisede boolean not null default false,
  visible_registro boolean not null default true,
  activo boolean not null default true,
  orden integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.planes_saas (
  codigo, nombre, descripcion, precio_mensual,
  max_sucursales, max_usuarios, max_cajas,
  incluye_sunat, incluye_digemid, incluye_reportes, incluye_multisede,
  visible_registro, activo, orden
) values
  (
    'basico',
    'Plan Básico',
    'Ideal para boticas independientes con una sede y caja principal.',
    69.00,
    1,
    3,
    1,
    true,
    false,
    false,
    false,
    true,
    true,
    1
  ),
  (
    'pro',
    'Plan Pro',
    'Gestión completa DIGEMID, controlados, reportes oficiales y facturación SUNAT.',
    129.00,
    3,
    10,
    4,
    true,
    true,
    true,
    true,
    true,
    true,
    2
  ),
  (
    'cadena',
    'Plan Cadena',
    'Multi-sucursal sin límites de sedes, cajas ni usuarios para cadenas farmacéuticas.',
    249.00,
    null,
    null,
    null,
    true,
    true,
    true,
    true,
    true,
    true,
    3
  )
on conflict (codigo) do nothing;

alter table public.tenants
  add column if not exists plan_vence_at date;

do $$
declare
  c_name text;
begin
  -- Eliminar cualquier CHECK heredado sobre tenants.plan para permitir planes dinámicos
  for c_name in
    select conname
      from pg_constraint
     where conrelid = 'public.tenants'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%plan%'
  loop
    execute format('alter table public.tenants drop constraint if exists %I', c_name);
  end loop;

  -- Agregar FK hacia planes_saas(codigo) si aún no existe
  if not exists (
    select 1
      from pg_constraint
     where conrelid = 'public.tenants'::regclass
       and conname = 'tenants_plan_fkey'
  ) then
    alter table public.tenants
      add constraint tenants_plan_fkey
      foreign key (plan) references public.planes_saas(codigo) on update cascade;
  end if;
end $$;
