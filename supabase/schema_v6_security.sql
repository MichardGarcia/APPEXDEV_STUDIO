-- Appex Studio v6: Blindaje de seguridad en el servidor (PostgreSQL / Supabase)
-- Ejecútalo en Supabase -> SQL Editor -> + New query (después de schema.sql, v2, v3, v4 y v5).

-- 1. Fijar search_path seguro en funciones SECURITY DEFINER
create or replace function public.is_appex_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.get_site_status(p_slug text)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select json_build_object(
        'found', true,
        'site_slug', o.site_slug,
        'service_name', o.service_name,
        'status', o.status,
        'site_disabled', o.site_disabled,
        'grace_expired', (o.grace_until is not null and now() > o.grace_until),
        'is_locked', (o.site_disabled or (o.grace_until is not null and now() > o.grace_until)),
        'due_at', o.due_at,
        'grace_until', o.grace_until
      )
      from public.client_orders o
      where lower(o.site_slug) = lower(coalesce(p_slug, ''))
      order by o.updated_at desc
      limit 1
    ),
    json_build_object('found', false, 'site_disabled', false, 'grace_expired', false, 'is_locked', false)
  );
$$;

create or replace function public.cleanup_old_orders(p_days integer default 30)
returns integer
language plpgsql
security definer
set search_path = public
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

-- 2. Storage: solo administradores pueden subir, editar o borrar imágenes del portafolio
drop policy if exists "Auth upload portfolio images" on storage.objects;
drop policy if exists "Admin upload portfolio images" on storage.objects;
create policy "Admin upload portfolio images" on storage.objects
  for insert with check (bucket_id = 'portfolio-images' and public.is_appex_admin());

drop policy if exists "Auth update portfolio images" on storage.objects;
drop policy if exists "Admin update portfolio images" on storage.objects;
create policy "Admin update portfolio images" on storage.objects
  for update using (bucket_id = 'portfolio-images' and public.is_appex_admin())
  with check (bucket_id = 'portfolio-images' and public.is_appex_admin());

drop policy if exists "Auth delete portfolio images" on storage.objects;
drop policy if exists "Admin delete portfolio images" on storage.objects;
create policy "Admin delete portfolio images" on storage.objects
  for delete using (bucket_id = 'portfolio-images' and public.is_appex_admin());

-- 3. Endurecer INSERT en leads (longitud, correo válido y estado inicial forzado)
drop policy if exists "Public insert leads" on public.leads;
drop policy if exists "Validated insert leads" on public.leads;
create policy "Validated insert leads" on public.leads
  for insert with check (
    status = 'Nueva'
    and length(trim(coalesce(name, ''))) between 2 and 140
    and position('@' in coalesce(email, '')) > 1
    and length(coalesce(email, '')) <= 180
    and length(coalesce(details, '')) <= 4000
  );

-- 4. Endurecer client_orders: solo usuarios autenticados y campos sensibles controlados por el servidor
drop policy if exists "Public insert client_orders" on public.client_orders;
drop policy if exists "Authenticated insert own client_orders" on public.client_orders;
create policy "Authenticated insert own client_orders" on public.client_orders
  for insert with check (
    public.is_appex_admin()
    or (
      auth.uid() is not null
      and auth.uid() = user_id
      and length(trim(coalesce(client_name, ''))) between 2 and 140
      and length(coalesce(details, '')) <= 4000
    )
  );

create or replace function public.enforce_client_order_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_plan_price numeric;
begin
  if not public.is_appex_admin() then
    new.user_id := auth.uid();
    new.client_email := coalesce(auth.jwt() ->> 'email', new.client_email);
    new.status := 'En revisión';
    new.site_disabled := false;
    new.balance_usd := 0;
    new.completed_at := null;
    new.due_at := null;
    new.grace_until := null;
    new.site_slug := '';
    new.site_url := '';

    if new.billing_mode = 'contact' then
      new.amount_usd := 0;
    elsif coalesce(new.plan_key, '') <> '' then
      select monthly_price into v_plan_price
      from public.agency_plans
      where plan_key = new.plan_key
      limit 1;

      if v_plan_price is null then
        raise exception 'El plan seleccionado no existe.';
      end if;

      if new.billing_mode = 'trial' then
        new.amount_usd := 0;
      else
        new.amount_usd := v_plan_price;
      end if;
    elsif new.amount_usd < 0 then
      raise exception 'Monto inválido.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_client_order_insert on public.client_orders;
create trigger trg_enforce_client_order_insert
  before insert on public.client_orders
  for each row execute function public.enforce_client_order_insert();

-- 5. Endurecer client_notifications: el cliente solo puede marcar is_read en sus propias notificaciones
drop policy if exists "Client mark read notifications" on public.client_notifications;
create policy "Client mark read notifications" on public.client_notifications
  for update using (
    public.is_appex_admin()
    or (auth.uid() is not null and (auth.uid() = user_id or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))))
  )
  with check (
    public.is_appex_admin()
    or (auth.uid() is not null and (auth.uid() = user_id or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))))
  );

create or replace function public.enforce_notification_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_appex_admin() then
    new.id := old.id;
    new.user_id := old.user_id;
    new.client_email := old.client_email;
    new.order_id := old.order_id;
    new.title := old.title;
    new.message := old.message;
    new.kind := old.kind;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_notification_update on public.client_notifications;
create trigger trg_enforce_notification_update
  before update on public.client_notifications
  for each row execute function public.enforce_notification_update();

-- 6. Endurecer payment_reports: el cliente nunca puede pre-aprobar pagos ni manipular la tasa USD/Bs
drop policy if exists "Client insert own payment reports" on public.payment_reports;
create policy "Client insert own payment reports" on public.payment_reports
  for insert with check (
    public.is_appex_admin()
    or (
      auth.uid() is not null
      and auth.uid() = user_id
      and amount_usd > 0
      and amount_usd <= 50000
      and length(trim(coalesce(payment_ref, ''))) between 4 and 40
      and length(coalesce(notes, '')) <= 1000
    )
  );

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
        and (o.user_id = auth.uid() or lower(o.client_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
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

-- 7. Verificación atómica de pagos en el servidor (calcula meses, días dobles, saldo a favor y libro mayor)
create or replace function public.verify_payment_report(
  p_payment_id integer,
  p_delete_receipt boolean default true
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pay public.payment_reports%rowtype;
  v_ord public.client_orders%rowtype;
  v_plan_price numeric;
  v_months integer;
  v_days integer;
  v_excess numeric;
  v_base_ts timestamptz;
  v_new_due timestamptz;
  v_new_grace timestamptz;
  v_now timestamptz := now();
begin
  if not public.is_appex_admin() then
    raise exception 'Solo administradores pueden verificar pagos.';
  end if;

  select * into v_pay
  from public.payment_reports
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'Reporte de pago no encontrado.';
  end if;

  if v_pay.status = 'Verificado' then
    raise exception 'Este pago ya fue verificado anteriormente.';
  end if;

  if v_pay.order_id is not null then
    select * into v_ord
    from public.client_orders
    where id = v_pay.order_id
    for update;
  end if;

  if v_ord.id is not null and coalesce(v_ord.plan_key, '') <> '' then
    select monthly_price into v_plan_price from public.agency_plans where plan_key = v_ord.plan_key limit 1;
  end if;
  v_plan_price := coalesce(nullif(v_plan_price, 0), nullif(v_ord.amount_usd, 0), greatest(1, v_pay.amount_usd));

  if v_pay.amount_usd + 0.01 >= v_plan_price then
    v_months := floor((v_pay.amount_usd + 0.01) / v_plan_price)::integer;
  else
    v_months := 0;
  end if;
  v_days := v_months * 30;
  v_excess := greatest(0, round((v_pay.amount_usd - v_months * v_plan_price)::numeric, 2));

  insert into public.revenue_ledger (
    payment_report_id, order_id, client_email, client_name, service_name,
    payment_ref, amount_usd, amount_ves, usd_rate, months_credited, days_credited, recorded_at
  ) values (
    v_pay.id, v_pay.order_id, v_pay.client_email, v_pay.client_name, v_pay.service_name,
    v_pay.payment_ref, v_pay.amount_usd, v_pay.amount_ves, v_pay.usd_rate, v_months, v_days, v_now
  );

  update public.payment_reports
  set status = 'Verificado',
      reviewed_at = v_now,
      months_credited = v_months,
      days_credited = v_days,
      receipt_url = case when p_delete_receipt then '' else receipt_url end,
      receipt_deleted = case when p_delete_receipt then true else receipt_deleted end
  where id = v_pay.id;

  if v_ord.id is not null then
    v_base_ts := case when v_ord.due_at is not null and v_ord.due_at > v_now then v_ord.due_at else v_now end;
    v_new_due := v_base_ts + make_interval(days => v_days);
    v_new_grace := v_new_due + interval '5 days';

    update public.client_orders
    set site_disabled = false,
        status = 'Concluido',
        payment_ref = v_pay.payment_ref,
        completed_at = case when v_days > 0 and completed_at is null then v_now else completed_at end,
        due_at = case when v_days > 0 then v_new_due else due_at end,
        grace_until = case when v_days > 0 then v_new_grace else grace_until end,
        balance_usd = round((coalesce(balance_usd, 0) + v_excess)::numeric, 2),
        updated_at = v_now
    where id = v_ord.id;
  end if;

  return json_build_object(
    'ok', true,
    'months_credited', v_months,
    'days_credited', v_days,
    'excess_usd', v_excess,
    'due_at', v_new_due
  );
end;
$$;

-- 8. Permisos de ejecución explícitos
revoke all on function public.cleanup_old_orders(integer) from public, anon;
grant execute on function public.cleanup_old_orders(integer) to authenticated;

revoke all on function public.verify_payment_report(integer, boolean) from public, anon;
grant execute on function public.verify_payment_report(integer, boolean) to authenticated;
