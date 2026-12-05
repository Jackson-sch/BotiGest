-- Migration 0005: Cuentas Corrientes de Clientes y Método de Pago en Ventas

alter table public.ventas
  add column if not exists metodo_pago text not null default 'efectivo';

alter table public.clientes
  add column if not exists tiene_credito boolean not null default false,
  add column if not exists limite_credito numeric(12,2) not null default 0.00,
  add column if not exists dias_credito integer not null default 30,
  add column if not exists saldo_deudor numeric(12,2) not null default 0.00,
  add column if not exists alergias text,
  add column if not exists condicion_medica text,
  add column if not exists notas text;

create table if not exists public.cuentas_corrientes_movimientos (
  id                      uuid primary key default gen_random_uuid(),
  tenant_id               uuid not null references public.tenants(id) on delete cascade,
  sucursal_id             uuid references public.sucursales(id),
  cliente_id              uuid not null references public.clientes(id) on delete cascade,
  tipo_movimiento         text not null check (tipo_movimiento in ('cargo', 'abono', 'ajuste')),
  monto                   numeric(12,2) not null check (monto > 0),
  saldo_anterior          numeric(12,2) not null default 0.00,
  saldo_posterior         numeric(12,2) not null default 0.00,
  venta_id                uuid references public.ventas(id) on delete set null,
  comprobante_referencia  text,
  metodo_pago             text default 'efectivo',
  turno_caja_id           uuid references public.turnos_caja(id) on delete set null,
  registrado_por          uuid references public.perfiles(id) on delete set null,
  registrado_por_nombre   text,
  observaciones           text,
  created_at              timestamptz not null default now()
);

create index if not exists idx_cc_cliente on public.cuentas_corrientes_movimientos(cliente_id, created_at desc);
create index if not exists idx_cc_tenant on public.cuentas_corrientes_movimientos(tenant_id);
