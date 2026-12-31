-- Appex Studio v4: Reportes de pago y comprobantes desde el Chatbot de Soporte Técnico
-- Ejecútalo en Supabase -> SQL Editor -> + New query (pestaña en blanco, sin texto extra abajo).

create table if not exists public.payment_reports (
  id serial primary key,
  order_id integer references public.client_orders(id) on delete set null,
  user_id uuid,
  client_email text not null,
  client_name text not null default '',
  service_name text not null default '',
  site_slug text not null default '',
  amount_usd numeric not null default 0,
  amount_ves numeric not null default 0,
  usd_rate numeric not null default 0,
  payment_ref text not null,
  receipt_url text not null default '',
  notes text not null default '',
  status text not null default 'Pendiente',
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.payment_reports enable row level security;

drop policy if exists "Client insert own payment reports" on public.payment_reports;
create policy "Client insert own payment reports" on public.payment_reports
  for insert with check (
    public.is_appex_admin()
    or (auth.uid() is not null and auth.uid() = user_id)
  );

drop policy if exists "Client read own payment reports" on public.payment_reports;
create policy "Client read own payment reports" on public.payment_reports
  for select using (
    public.is_appex_admin()
    or (auth.uid() is not null and (auth.uid() = user_id or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))))
  );

drop policy if exists "Admin update payment reports" on public.payment_reports;
create policy "Admin update payment reports" on public.payment_reports
  for update using (public.is_appex_admin()) with check (public.is_appex_admin());

drop policy if exists "Admin delete payment reports" on public.payment_reports;
create policy "Admin delete payment reports" on public.payment_reports
  for delete using (public.is_appex_admin());
