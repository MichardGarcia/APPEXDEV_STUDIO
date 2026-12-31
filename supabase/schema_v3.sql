-- Appex Studio v3: Tasa USD->Bs editable desde admin.html, Pago Móvil actualizado,
-- portafolio multi-imagen (cualquier proporción 9:19, 5:4, etc.) con link real,
-- y bloqueo automático web/Android tras vencimiento + 5 días de gracia.
-- Ejecútalo en Supabase -> SQL Editor -> + New query (pestaña en blanco, sin ')' extra abajo).

-- 1. Configuración global editable desde admin.html (tasa USD/Bs y Pago Móvil)
create table if not exists public.app_settings (
  id integer primary key check (id = 1),
  usd_to_ves numeric not null default 948.966,
  eur_to_usd numeric not null default 1.08,
  rate_date text not null default '01/01/2027',
  rate_note text not null default 'Tasa guía referencial. Confirma el monto exacto en Bs. antes de emitir tu Pago Móvil.',
  pm_bank_code text not null default '0102',
  pm_bank_name text not null default 'Banco de Venezuela',
  pm_phone text not null default '04120230496',
  pm_id_number text not null default '31647096',
  updated_at timestamptz not null default now()
);

insert into public.app_settings (
  id, usd_to_ves, eur_to_usd, rate_date, pm_bank_code, pm_bank_name, pm_phone, pm_id_number
) values (
  1, 948.966, 1.08, '01/01/2027', '0102', 'Banco de Venezuela', '04120230496', '31647096'
)
on conflict (id) do update set
  pm_bank_code = excluded.pm_bank_code,
  pm_bank_name = excluded.pm_bank_name,
  pm_phone = excluded.pm_phone,
  pm_id_number = excluded.pm_id_number;

alter table public.app_settings enable row level security;

drop policy if exists "Public read app_settings" on public.app_settings;
create policy "Public read app_settings" on public.app_settings
  for select using (true);

drop policy if exists "Admin manage app_settings" on public.app_settings;
create policy "Admin manage app_settings" on public.app_settings
  for all using (public.is_appex_admin()) with check (public.is_appex_admin());

-- 2. Ampliar portfolio_items para varias imágenes (cualquier proporción) y enlace web real
alter table public.portfolio_items add column if not exists images jsonb not null default '[]'::jsonb;
alter table public.portfolio_items add column if not exists project_url text not null default '';
alter table public.portfolio_items add column if not exists metric text not null default '';
alter table public.portfolio_items add column if not exists specs text not null default '';

-- Si algún proyecto ya tiene image_url y images está vacío, copiarlo al arreglo
update public.portfolio_items
set images = jsonb_build_array(image_url)
where coalesce(image_url, '') <> ''
  and (images is null or jsonb_array_length(images) = 0);

-- 3. Actualizar get_site_status para bloqueo automático en Web y Apps Android
-- Se bloquea si el admin lo deshabilitó manualmente O si ya venció la fecha de gracia (+5 días)
create or replace function public.get_site_status(p_slug text)
returns json
language sql
stable
security definer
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
      where lower(o.site_slug) = lower(p_slug)
      order by o.updated_at desc
      limit 1
    ),
    json_build_object('found', false, 'site_disabled', false, 'grace_expired', false, 'is_locked', false)
  );
$$;
