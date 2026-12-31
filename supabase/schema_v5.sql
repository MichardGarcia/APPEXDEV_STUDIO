-- Appex Studio v5: Registro permanente de ingresos (USD y Bs.), saldo a favor por cliente,
-- doble pago / suma automática de días y limpieza de solicitudes antiguas (+30 días).
-- Ejecútalo en Supabase -> SQL Editor -> + New query (pestaña en blanco, sin texto extra abajo).

-- 1. Saldo a favor prepagado por servicio/cliente
alter table public.client_orders
  add column if not exists balance_usd numeric not null default 0;

-- 2. Campos adicionales en payment_reports para doble pago y borrado seguro de comprobantes
alter table public.payment_reports
  add column if not exists months_credited integer not null default 1;
alter table public.payment_reports
  add column if not exists days_credited integer not null default 30;
alter table public.payment_reports
  add column if not exists receipt_deleted boolean not null default false;

-- 3. Libro mayor permanente de ingresos (conserva USD y Bs. aunque se borre el comprobante o la solicitud)
create table if not exists public.revenue_ledger (
  id serial primary key,
  payment_report_id integer references public.payment_reports(id) on delete set null,
  order_id integer references public.client_orders(id) on delete set null,
  client_email text not null default '',
  client_name text not null default '',
  service_name text not null default '',
  payment_ref text not null default '',
  amount_usd numeric not null default 0,
  amount_ves numeric not null default 0,
  usd_rate numeric not null default 0,
  months_credited integer not null default 1,
  days_credited integer not null default 30,
  recorded_at timestamptz not null default now()
);

alter table public.revenue_ledger enable row level security;

drop policy if exists "Admin manage revenue_ledger" on public.revenue_ledger;
create policy "Admin manage revenue_ledger" on public.revenue_ledger
  for all using (public.is_appex_admin()) with check (public.is_appex_admin());

-- 4. Función segura para limpiar solicitudes finalizadas o de contacto con más de 30 días
create or replace function public.cleanup_old_orders(p_days integer default 30)
returns integer
language plpgsql
security definer
as $$
declare
  v_deleted integer := 0;
begin
  if not public.is_appex_admin() then
    raise exception 'Solo administradores pueden ejecutar esta limpieza.';
  end if;

  delete from public.client_orders
  where created_at < (now() - make_interval(days => greatest(p_days, 1)))
    and (
      status in ('Finalizado', 'Cancelado', 'Completado')
      or billing_mode = 'contact'
    )
    and site_disabled = false;

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- 5. Índice para acelerar consultas por fecha de visitas e ingresos
create index if not exists idx_revenue_ledger_recorded_at on public.revenue_ledger(recorded_at desc);
create index if not exists idx_client_orders_created_at on public.client_orders(created_at desc);
