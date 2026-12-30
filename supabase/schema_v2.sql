-- Appex v2: Cuentas de clientes reales, notificaciones, ciclo 30+5 días, bloqueo web,
-- visitas reales del mes y carrusel 100% editable desde admin.html.
-- Ejecútalo en Supabase -> SQL Editor -> + New query (asegúrate de que no haya texto extra abajo).

create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

-- Cambia o añade tu correo de administrador aquí si usas otro en Authentication -> Users
insert into public.admin_users (email)
values ('garciamichard7@gmail.com')
on conflict (email) do nothing;

create or replace function public.is_appex_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1
    from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Ampliar agency_plans para editar todo el carrusel de Entornos Digitales desde admin.html
alter table public.agency_plans add column if not exists slots_label text not null default '15/15 cupos · Mensual';
alter table public.agency_plans add column if not exists trial_label text not null default 'Primer mes gratis ($0,00 USD)';
alter table public.agency_plans add column if not exists storage_quota text not null default '5 GB';
alter table public.agency_plans add column if not exists subadmins integer not null default 3;
alter table public.agency_plans add column if not exists slug_example text not null default 'entorno-digital-tunegocio';

-- Insertar los 3 planes reales de Entornos Digitales
insert into public.agency_plans (
  plan_key, name, tagline, project_price, monthly_price, featured,
  delivery_days, support_days, ideal_for, features, sort_order,
  slots_label, trial_label, storage_quota, subadmins, slug_example
) values
(
  'entorno-basico', 'Entorno Básico',
  'Todo lo esencial para ordenar tu negocio y captar clientes desde un entorno propio.',
  5, 5, false, 'Activación hasta 24 h hábiles', 'Soporte incluido',
  'Emprendedores, marcas locales y servicios profesionales.',
  'Entorno propio (entorno-digital-tunegocio)' || chr(10) ||
  'Marca, logo y estética personalizables' || chr(10) ||
  'Blog con SEO y catálogo de servicios' || chr(10) ||
  'Hasta 3 sub-administradores' || chr(10) ||
  'Chat integrado y CRM básico de clientes' || chr(10) ||
  'Agenda y gestor de cobros' || chr(10) ||
  'Panel de consumo de recursos (5 GB)' || chr(10) ||
  'Conexión directa a WhatsApp',
  1, '15/15 cupos · Ref. 30/12/2026', 'Primer mes gratis ($0,00 USD)', '5 GB', 3, 'entorno-digital-tunegocio'
),
(
  'entorno-profesional', 'Entorno Profesional',
  'Capacidad ampliada para equipos que gestionan clientes, tareas y contenido.',
  15, 15, true, 'Activación prioritaria', 'Soporte prioritario',
  'Negocios activos, estudios y equipos pequeños.',
  'Todo lo incluido en el Entorno Básico' || chr(10) ||
  'Más usuarios, contenido y almacenamiento (25 GB)' || chr(10) ||
  'Hasta 5 sub-administradores con roles' || chr(10) ||
  'Agenda y gestor de cobros avanzado' || chr(10) ||
  'Tareas, objetivos y guías técnicas para equipos' || chr(10) ||
  'Comunidad y portafolio ampliados' || chr(10) ||
  'Soporte técnico prioritario',
  2, '15/15 cupos · Mensual', 'Primer mes gratis ($0,00 USD)', '25 GB', 5, 'entorno-digital-tuempresa'
),
(
  'entorno-empresarial', 'Entorno Empresarial',
  'Infraestructura de alta capacidad con cuota real de uso justo y acompañamiento dedicado.',
  45, 45, false, 'Activación prioritaria', 'Acompañamiento dedicado',
  'Empresas consolidadas y operaciones multisede.',
  'Todo lo incluido en el Entorno Profesional' || chr(10) ||
  'Cuota real ampliada: hasta 100 GB (uso justo, escalable)' || chr(10) ||
  'Hasta 15 sub-administradores' || chr(10) ||
  'Agenda, cobros y seguimiento multi-equipo' || chr(10) ||
  'Tareas, objetivos y guías técnicas para toda la empresa' || chr(10) ||
  'Acompañamiento técnico personalizado' || chr(10) ||
  'Prioridad en nuevas funciones y módulos',
  3, '15/15 cupos · Mensual', 'Primer mes gratis ($0,00 USD)', '100 GB (uso justo)', 15, 'entorno-digital-corporacion'
)
on conflict (plan_key) do nothing;

-- Cuentas reales de clientes registrados
create table if not exists public.client_accounts (
  id serial primary key,
  user_id uuid unique not null,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  company text not null default '',
  doc_id text not null default '',
  address text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Solicitudes / Servicios con ciclo real de 30 días + 5 días de gracia + control de bloqueo web
create table if not exists public.client_orders (
  id serial primary key,
  user_id uuid,
  client_email text not null,
  client_name text not null,
  phone text not null default '',
  company text not null default '',
  doc_id text not null default '',
  service_name text not null,
  plan_key text not null default '',
  billing_mode text not null default 'trial',
  amount_usd integer not null default 0,
  payment_ref text not null default '',
  details text not null default '',
  status text not null default 'En revisión',
  completed_at timestamptz,
  due_at timestamptz,
  grace_until timestamptz,
  site_slug text not null default '',
  site_url text not null default '',
  site_disabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Notificaciones reales del Admin hacia el cliente
create table if not exists public.client_notifications (
  id serial primary key,
  user_id uuid,
  client_email text not null,
  order_id integer references public.client_orders(id) on delete set null,
  title text not null,
  message text not null,
  kind text not null default 'info',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Visitas reales del sitio web (0% datos simulados)
create table if not exists public.page_visits (
  id bigserial primary key,
  visitor_id text not null,
  path text not null default 'inicio',
  visited_at timestamptz not null default now()
);

-- Activar RLS en todas las tablas nuevas
alter table public.admin_users enable row level security;
alter table public.client_accounts enable row level security;
alter table public.client_orders enable row level security;
alter table public.client_notifications enable row level security;
alter table public.page_visits enable row level security;

-- Políticas admin_users
drop policy if exists "Admin read admin_users" on public.admin_users;
create policy "Admin read admin_users" on public.admin_users
  for select using (public.is_appex_admin());

-- Políticas client_accounts (el cliente ve/edita solo su cuenta; el admin ve todas)
drop policy if exists "Client manage own account" on public.client_accounts;
create policy "Client manage own account" on public.client_accounts
  for all using (auth.uid() = user_id or public.is_appex_admin())
  with check (auth.uid() = user_id or public.is_appex_admin());

-- Políticas client_orders
drop policy if exists "Public insert client_orders" on public.client_orders;
create policy "Public insert client_orders" on public.client_orders
  for insert with check (true);
drop policy if exists "Client read own orders" on public.client_orders;
create policy "Client read own orders" on public.client_orders
  for select using (
    public.is_appex_admin()
    or (auth.uid() is not null and (auth.uid() = user_id or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))))
  );
drop policy if exists "Admin update client_orders" on public.client_orders;
create policy "Admin update client_orders" on public.client_orders
  for update using (public.is_appex_admin()) with check (public.is_appex_admin());
drop policy if exists "Admin delete client_orders" on public.client_orders;
create policy "Admin delete client_orders" on public.client_orders
  for delete using (public.is_appex_admin());

-- Políticas client_notifications
drop policy if exists "Admin insert notifications" on public.client_notifications;
create policy "Admin insert notifications" on public.client_notifications
  for insert with check (public.is_appex_admin());
drop policy if exists "Client read own notifications" on public.client_notifications;
create policy "Client read own notifications" on public.client_notifications
  for select using (
    public.is_appex_admin()
    or (auth.uid() is not null and (auth.uid() = user_id or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))))
  );
drop policy if exists "Client mark read notifications" on public.client_notifications;
create policy "Client mark read notifications" on public.client_notifications
  for update using (
    public.is_appex_admin()
    or (auth.uid() is not null and (auth.uid() = user_id or lower(client_email) = lower(coalesce(auth.jwt() ->> 'email', ''))))
  );
drop policy if exists "Admin delete notifications" on public.client_notifications;
create policy "Admin delete notifications" on public.client_notifications
  for delete using (public.is_appex_admin());

-- Políticas page_visits (cualquiera registra visita, solo admin lee totales)
drop policy if exists "Public insert visits" on public.page_visits;
create policy "Public insert visits" on public.page_visits
  for insert with check (true);
drop policy if exists "Admin read visits" on public.page_visits;
create policy "Admin read visits" on public.page_visits
  for select using (public.is_appex_admin());

-- Endurecer políticas existentes para que un cliente registrado NO pueda editar precios ni leer otros leads
drop policy if exists "Auth manage portfolio" on public.portfolio_items;
create policy "Auth manage portfolio" on public.portfolio_items
  for all using (public.is_appex_admin()) with check (public.is_appex_admin());

drop policy if exists "Auth manage plans" on public.agency_plans;
create policy "Auth manage plans" on public.agency_plans
  for all using (public.is_appex_admin()) with check (public.is_appex_admin());

drop policy if exists "Auth manage addons" on public.agency_addons;
create policy "Auth manage addons" on public.agency_addons
  for all using (public.is_appex_admin()) with check (public.is_appex_admin());

drop policy if exists "Auth manage leads" on public.leads;
create policy "Auth manage leads" on public.leads
  for all using (public.is_appex_admin()) with check (public.is_appex_admin());

-- Función pública segura para que cualquier web del cliente verifique si está deshabilitada por impago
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
        'due_at', o.due_at,
        'grace_until', o.grace_until
      )
      from public.client_orders o
      where lower(o.site_slug) = lower(p_slug)
      order by o.updated_at desc
      limit 1
    ),
    json_build_object('found', false, 'site_disabled', false)
  );
$$;
