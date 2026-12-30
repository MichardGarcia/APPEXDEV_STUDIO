-- Esquema SQL equivalente para migrar Appex Studio a tu propio proyecto de Supabase (PostgreSQL).
-- Puedes pegarlo en Supabase -> SQL Editor -> Run.

create table if not exists public.portfolio_items (
  id serial primary key,
  slug text not null unique,
  title text not null,
  client text not null default '',
  category text not null default 'Sitio Corporativo',
  year text not null default '2026',
  highlight_metric text not null default '',
  secondary_metric text not null default '',
  image_url text not null default '',
  mockup_type text not null default '',
  summary text not null default '',
  challenge text not null default '',
  solution text not null default '',
  stack text not null default '',
  results text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agency_plans (
  id serial primary key,
  plan_key text not null unique,
  name text not null,
  tagline text not null default '',
  project_price integer not null default 60,
  monthly_price integer not null default 12,
  featured boolean not null default false,
  delivery_days text not null default '10 – 15 días',
  support_days text not null default '15 días de soporte incluido',
  ideal_for text not null default '',
  features text not null default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.agency_addons (
  id serial primary key,
  addon_key text not null unique,
  name text not null,
  description text not null default '',
  price integer not null default 15,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id serial primary key,
  owner_uid text not null,
  name text not null,
  company text not null default '',
  email text not null,
  phone text not null default '',
  sector text not null default '',
  location text not null default '',
  status text not null default 'Prospecto',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id serial primary key,
  owner_uid text not null,
  client_id integer references public.clients(id) on delete set null,
  title text not null,
  plan text not null default 'Pro Corporate',
  category text not null default 'Sitio Corporativo',
  status text not null default 'Descubrimiento',
  progress integer not null default 10,
  budget integer not null default 90,
  paid_amount integer not null default 0,
  due_date text not null default '',
  summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id serial primary key,
  source text not null default 'contacto',
  name text not null,
  email text not null,
  phone text not null default '',
  company text not null default '',
  sector text not null default '',
  location text not null default '',
  plan_name text not null default 'Por definir',
  addons text not null default '',
  is_express boolean not null default false,
  estimated_total integer not null default 0,
  timeline text not null default '',
  details text not null default '',
  status text not null default 'Nueva',
  converted_client_id integer references public.clients(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id serial primary key,
  owner_uid text not null,
  project_id integer not null references public.projects(id) on delete cascade,
  client_id integer references public.clients(id) on delete set null,
  concept text not null,
  amount integer not null,
  method text not null default 'Transferencia',
  status text not null default 'Pendiente',
  paid_date text not null default '',
  created_at timestamptz not null default now()
);

-- Seguridad RLS recomendada para Supabase:
-- 1. Lectura pública de portafolio, planes y complementos; edición solo autenticados.
alter table public.portfolio_items enable row level security;
alter table public.agency_plans enable row level security;
alter table public.agency_addons enable row level security;
alter table public.leads enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.payments enable row level security;

drop policy if exists "Public read portfolio" on public.portfolio_items;
create policy "Public read portfolio" on public.portfolio_items for select using (true);
drop policy if exists "Auth manage portfolio" on public.portfolio_items;
create policy "Auth manage portfolio" on public.portfolio_items for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public read plans" on public.agency_plans;
create policy "Public read plans" on public.agency_plans for select using (true);
drop policy if exists "Auth manage plans" on public.agency_plans;
create policy "Auth manage plans" on public.agency_plans for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public read addons" on public.agency_addons;
create policy "Public read addons" on public.agency_addons for select using (true);
drop policy if exists "Auth manage addons" on public.agency_addons;
create policy "Auth manage addons" on public.agency_addons for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public insert leads" on public.leads;
create policy "Public insert leads" on public.leads for insert with check (true);
drop policy if exists "Auth manage leads" on public.leads;
create policy "Auth manage leads" on public.leads for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Owner manage clients" on public.clients;
create policy "Owner manage clients" on public.clients for all using (auth.uid()::text = owner_uid) with check (auth.uid()::text = owner_uid);
drop policy if exists "Owner manage projects" on public.projects;
create policy "Owner manage projects" on public.projects for all using (auth.uid()::text = owner_uid) with check (auth.uid()::text = owner_uid);
drop policy if exists "Owner manage payments" on public.payments;
create policy "Owner manage payments" on public.payments for all using (auth.uid()::text = owner_uid) with check (auth.uid()::text = owner_uid);

-- Bucket de imágenes en Supabase Storage:
insert into storage.buckets (id, name, public)
values ('portfolio-images', 'portfolio-images', true)
on conflict (id) do nothing;

drop policy if exists "Public view portfolio images" on storage.objects;
create policy "Public view portfolio images" on storage.objects
  for select using (bucket_id = 'portfolio-images');
drop policy if exists "Auth upload portfolio images" on storage.objects;
create policy "Auth upload portfolio images" on storage.objects
  for insert with check (bucket_id = 'portfolio-images' and auth.role() = 'authenticated');
drop policy if exists "Auth update portfolio images" on storage.objects;
create policy "Auth update portfolio images" on storage.objects
  for update using (bucket_id = 'portfolio-images' and auth.role() = 'authenticated') with check (bucket_id = 'portfolio-images' and auth.role() = 'authenticated');
drop policy if exists "Auth delete portfolio images" on storage.objects;
create policy "Auth delete portfolio images" on storage.objects
  for delete using (bucket_id = 'portfolio-images' and auth.role() = 'authenticated');

-- Datos iniciales de planes, complementos y portafolio
insert into public.agency_plans (plan_key, name, tagline, project_price, monthly_price, featured, delivery_days, support_days, ideal_for, features, sort_order) values
('essential', 'Essential', 'Presencia digital impecable para validar tu oferta y captar clientes.', 60, 12, false, '7 – 10 días', '15 días de soporte incluido', 'Emprendedores y marcas personales.', E'Hasta 3 secciones interactivas y fluidas\nDiseño ultra adaptativo (Mobile First)\nOptimización Core Web Vitals y carga rápida\nFormulario conectado a tu correo / Supabase\nDespliegue con SSL gratuito\nSoporte post-entrega de 15 días', 1),
('pro', 'Pro Corporate', 'La arquitectura preferida para empresas que buscan autoridad y conversión.', 90, 18, true, '10 – 15 días', '30 días de soporte incluido', 'Agencias, pymes y negocios en crecimiento.', E'Hasta 6 páginas personalizadas\nInterfaz contemporánea con animaciones suaves\nIntegración con Cotizador y WhatsApp\nSEO básico y metadatos OpenGraph\nImágenes optimizadas y transiciones\nSoporte prioritario 30 días', 2),
('enterprise', 'Enterprise / Cloud', 'Plataformas web completas con base de datos en tiempo real y panel privado.', 150, 30, false, '15 – 21 días', 'Soporte prioritario continuo', 'Startups y operaciones con clientes.', E'Páginas ilimitadas y arquitectura escalable\nAutenticación segura con Supabase Auth\nBase de datos PostgreSQL en tiempo real\nPanel administrativo con métricas\nSubida de imágenes y precios editables\nAcompañamiento técnico continuo', 3)
on conflict (plan_key) do nothing;

insert into public.agency_addons (addon_key, name, description, price, sort_order) values
('extra-page', 'Página Extra Adicional', 'Suma una sección o vista completa adicional con diseño a medida.', 15, 1),
('payments', 'Pasarela de Pagos (Stripe / PayPal)', 'Cobros en línea integrados y confirmación automática.', 35, 2),
('i18n', 'Sistema Multi-idioma (i18n)', 'Selector fluido entre español, inglés u otros idiomas.', 25, 3),
('seo-pro', 'SEO Técnico Avanzado', 'Esquema estructurado JSON-LD y optimización de keywords.', 20, 4)
on conflict (addon_key) do nothing;

insert into public.portfolio_items (slug, title, client, category, year, highlight_metric, secondary_metric, image_url, mockup_type, summary, challenge, solution, stack, results, sort_order) values
('stacey-cakes', 'Stacey Cakes', 'Pastelería Artesanal', 'E-Commerce', '2026', '+68% Pedidos', '0.8s Carga', 'assets/images/stacey-cakes.jpg', '', 'Escaparate digital de alta pastelería con fotografía gastronómica envolvente y cierre directo por WhatsApp.', 'El negocio recibía mensajes desordenados sin precios claros.', 'Diseñamos un catálogo ágil con fichas claras y pedido por WhatsApp.', E'HTML5\nCSS3\nJavaScript\nWhatsApp API', E'+68% pedidos confirmados\nMenos preguntas repetitivas\nImpecable en móvil', 1),
('nexus-global', 'Nexus Global Systems', 'Consultoría Corporativa B2B', 'Sitio Corporativo', '2026', '+55% Retención', '0.6s Carga', 'assets/images/nexus-systems.jpg', '', 'Portal corporativo moderno con narrativa arquitectónica y calificación comercial.', 'Su sitio antiguo tenía un rebote mayor al 70%.', 'Renovamos identidad visual, tipografía y velocidad.', E'HTML5\nCSS3\nJavaScript\nSEO Técnico', E'+55% permanencia\n0.6s carga inicial\nMás reuniones B2B', 2),
('aura-saas', 'Aura Software SaaS', 'Startup de Productividad', 'Landing Page', '2026', '3.8x Leads', '99 Score', '', 'saas', 'Landing de alto rendimiento enfocada en demostraciones y captura de prospectos.', 'Los visitantes abandonaban antes de entender el producto.', 'Secciones limpias y diálogo de registro cómodo.', E'HTML5\nCSS3\nSupabase\nAnalítica', E'3.8x registros\n99/100 rendimiento\nLeads en vivo', 3),
('appex-id', 'Appex ID — Auth Engine', 'Plataforma Interna Appex', 'Plataforma & Cloud', '2026', '99.9% Uptime', 'RLS Seguro', 'assets/images/cloud-infra.jpg', '', 'Autenticación y control de acceso para paneles administrativos de clientes.', 'Se requería proteger datos sensibles de forma sencilla.', 'Inicio de sesión con Supabase Auth y políticas RLS.', E'Supabase Auth\nPostgreSQL\nStorage\nJavaScript', E'99.9% disponibilidad\nPermisos por usuario\nPanel editable', 4),
('simulador-metricas', 'Simulador Web de Métricas', 'Herramienta Financiera', 'Plataforma & Cloud', '2026', 'Tiempo Real', '0ms Latencia', '', 'metrics', 'Dashboard analítico interactivo con balance de cobros y tablas claras.', 'Reportes manuales lentos y propensos a errores.', 'Consola con KPIs, barras comparativas y filtros.', E'HTML5\nCSS3\nJavaScript\nSupabase', E'Control inmediato\nSeguimiento por proyecto\nCómodo en móvil', 5),
('vanguard-infra', 'Vanguard Infrastructure', 'Ingeniería & Servidores', 'Sitio Corporativo', '2026', 'Top 1 SEO', 'Bilingüe', '', 'editorial', 'Arquitectura editorial para firma de infraestructura tecnológica.', 'Comunicar rigor técnico sin abrumar con texto.', 'Grilla modular limpia y diálogos bajo demanda.', E'HTML5\nCSS3\nJSON-LD SEO\ni18n', E'#1 SEO regional\nLectura clara\nMás contratos anuales', 6)
on conflict (slug) do nothing;
