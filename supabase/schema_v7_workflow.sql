-- Appex Studio v7: Flujo de aprobación de solicitudes (Aceptar/Rechazar),
-- imagen de validación con borrado manual, y compatibilidad con servicios personalizados.
-- Ejecútalo en Supabase -> SQL Editor -> + New query (después de schema_v6_security.sql).

-- 1. Campos nuevos en client_orders para el flujo Solicitudes -> Clientes + Administrador de proyectos
alter table public.client_orders
  add column if not exists validation_image_url text not null default '';
alter table public.client_orders
  add column if not exists validation_image_deleted boolean not null default false;
alter table public.client_orders
  add column if not exists accepted_at timestamptz;
alter table public.client_orders
  add column if not exists rejection_reason text not null default '';

-- 2. Marcar como ya aceptados los proyectos que ya estaban en desarrollo, concluidos o bloqueados
update public.client_orders
set accepted_at = coalesce(accepted_at, created_at)
where status in ('En proceso de desarrollo', 'Concluido', 'Reactivada', 'Suspendida', 'Finalizado', 'Completado')
   or site_disabled = true
   or completed_at is not null;

-- 3. Actualizar trigger de inserción en client_orders para validar imagen de validación
--    y soportar cotizaciones de servicios a medida (billing_mode = 'project' o 'contact')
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
    new.accepted_at := null;
    new.rejection_reason := '';
    new.validation_image_deleted := false;
    new.due_at := null;
    new.grace_until := null;
    new.site_slug := '';
    new.site_url := '';

    if coalesce(new.validation_image_url, '') <> '' then
      if length(new.validation_image_url) > 7000000 then
        raise exception 'La imagen de validación excede el tamaño máximo permitido.';
      end if;
      if new.validation_image_url !~ '^data:image/(jpeg|jpg|png|webp);base64,' and new.validation_image_url !~ '^https://' then
        raise exception 'Formato de imagen de validación no permitido. Solo JPEG, PNG o WebP.';
      end if;
    end if;

    if new.billing_mode = 'contact' then
      new.amount_usd := 0;
    elsif new.billing_mode = 'project' then
      if new.amount_usd < 0 or new.amount_usd > 50000 then
        raise exception 'Monto de proyecto inválido.';
      end if;
    elsif coalesce(new.plan_key, '') <> '' then
      select monthly_price into v_plan_price
      from public.agency_plans
      where plan_key = new.plan_key
      limit 1;

      if v_plan_price is null then
        if new.amount_usd < 0 or new.amount_usd > 50000 then
          raise exception 'El plan seleccionado no existe.';
        end if;
      elsif new.billing_mode = 'trial' then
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

-- 4. Permitir que el administrador gestione el campo client_accounts sin bloqueos adicionales
drop policy if exists "Client manage own account" on public.client_accounts;
create policy "Client manage own account" on public.client_accounts
  for all using (auth.uid() = user_id or public.is_appex_admin())
  with check (auth.uid() = user_id or public.is_appex_admin());

-- 5. Índice para separar rápidamente solicitudes pendientes vs proyectos activos
create index if not exists idx_client_orders_status on public.client_orders(status);
