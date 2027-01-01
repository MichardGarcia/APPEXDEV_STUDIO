-- ============================================================================
-- Appex Studio — Migración v9: Corregir política RLS de payment_reports
-- Ejecutar una vez en Supabase SQL Editor. Idempotente y segura.
-- ============================================================================

alter table public.payment_reports enable row level security;

-- Permiso seguro para insertar comprobantes propios (clientes autenticados y admin)
drop policy if exists "Client insert own payment reports" on public.payment_reports;
create policy "Client insert own payment reports"
  on public.payment_reports
  for insert
  to authenticated
  with check (
    public.is_appex_admin()
    or (
      auth.uid() is not null
      and (user_id is null or auth.uid() = user_id)
      and amount_usd > 0
      and amount_usd <= 50000
      and length(trim(coalesce(payment_ref, ''))) between 4 and 40
      and length(coalesce(notes, '')) <= 1000
    )
  );

-- Lectura solo de los comprobantes propios (o todos si es admin)
drop policy if exists "Client read own payment reports" on public.payment_reports;
create policy "Client read own payment reports"
  on public.payment_reports
  for select
  to authenticated
  using (
    public.is_appex_admin()
    or (
      auth.uid() is not null
      and (
        auth.uid() = user_id
        or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

-- Trigger de seguridad: fija user_id real, estado Pendiente y tasa del servidor
create or replace function public.enforce_payment_report_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rate numeric;
begin
  if not public.is_appex_admin() then
    select usd_to_ves into v_rate from public.app_settings where id = 1;
    if v_rate is null or v_rate <= 0 then
      raise exception 'La tasa de cambio no está configurada en el servidor.';
    end if;

    new.user_id := auth.uid();
    new.client_email := coalesce(auth.jwt() ->> 'email', new.client_email);
    new.status := 'Pendiente';
    new.reviewed_at := null;
    new.months_credited := 0;
    new.days_credited := 0;
    new.receipt_deleted := false;
    new.usd_rate := v_rate;
    new.amount_ves := round((new.amount_usd * v_rate)::numeric, 2);

    if new.order_id is not null and not exists (
      select 1 from public.client_orders o
      where o.id = new.order_id
        and (
          o.user_id = auth.uid()
          or lower(o.client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        )
    ) then
      raise exception 'No puedes reportar un pago para un servicio que no te pertenece.';
    end if;

    if coalesce(new.receipt_url, '') <> '' then
      if length(new.receipt_url) > 7000000 then
        raise exception 'La imagen del comprobante excede el tamaño máximo permitido.';
      end if;
      if new.receipt_url !~ '^data:image/(jpeg|jpg|png|webp);base64,' and new.receipt_url !~ '^https://' then
        raise exception 'Formato de comprobante no permitido. Solo JPEG, PNG o WebP.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_payment_report_insert on public.payment_reports;
create trigger trg_enforce_payment_report_insert
  before insert on public.payment_reports
  for each row execute function public.enforce_payment_report_insert();
