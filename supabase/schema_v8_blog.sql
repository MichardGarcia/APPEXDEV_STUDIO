-- ============================================================================
-- Appex Studio — Migración v8: Gestión de Blog desde el Panel Administrativo
-- Ejecutar una vez en Supabase SQL Editor. Idempotente (seguro si se repite).
-- ============================================================================

create table if not exists public.blog_posts (
  id serial primary key,
  slug text unique not null,
  category text not null default 'Sistemas Digitales',
  published_date text not null default '01/01/2027',
  read_time text not null default '4 min',
  title text not null,
  excerpt text not null,
  content text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.blog_posts enable row level security;

drop policy if exists "blog_posts_public_read" on public.blog_posts;
create policy "blog_posts_public_read"
  on public.blog_posts
  for select
  using (true);

drop policy if exists "blog_posts_admin_insert" on public.blog_posts;
create policy "blog_posts_admin_insert"
  on public.blog_posts
  for insert
  to authenticated
  with check (public.is_appex_admin());

drop policy if exists "blog_posts_admin_update" on public.blog_posts;
create policy "blog_posts_admin_update"
  on public.blog_posts
  for update
  to authenticated
  using (public.is_appex_admin())
  with check (public.is_appex_admin());

drop policy if exists "blog_posts_admin_delete" on public.blog_posts;
create policy "blog_posts_admin_delete"
  on public.blog_posts
  for delete
  to authenticated
  using (public.is_appex_admin());

-- Semilla inicial con los 3 artículos actuales de Appex Studio (no sobrescribe ediciones)
insert into public.blog_posts (slug, category, published_date, read_time, title, excerpt, content, sort_order)
values
  (
    'ordenar-negocio-whatsapp',
    'Sistemas Digitales',
    '05/01/2027',
    '4 min',
    'Cómo pasar de atender todo por WhatsApp a tener un sistema real',
    'Señales claras de que tu negocio necesita un entorno digital con agenda, cotizaciones y control de cobros antes de seguir perdiendo ventas.',
    E'Cuando un negocio crece, los mensajes se acumulan más rápido que las respuestas. Cotizar a mano, buscar capturas de pago en chats antiguos y anotar entregas en papel genera retrasos y pérdida de ventas.\n\nEl primer paso es centralizar tres piezas: una presentación clara de tus servicios con precios o rangos, un formulario corto de captación conectado a WhatsApp y una tabla ordenada de clientes y cobros.\n\nCon un Entorno Digital de Appex Studio puedes empezar en un mes de prueba validado o activar de forma prioritaria el mismo día, delegar en sub-administradores y mantener todo tu historial en orden sin aprender a programar.',
    1
  ),
  (
    'arquitectura-web-rapida',
    'Desarrollo Web',
    '02/01/2027',
    '3 min',
    'Por qué una plataforma web ligera convierte más que una página pesada',
    'Velocidad real en móvil, tipografía clara y flujos directos de contacto para que tus visitantes no abandonen antes de cotizar.',
    E'Más del 70% de los clientes revisan tu propuesta desde un teléfono. Si la página tarda en cargar, tiene textos apretados o botones tapados, se van antes de escribirte.\n\nDiseñamos sistemas web con código limpio, arquitectura clara y navegación pensada para el pulgar: cada pantalla guía hacia una acción concreta sin distracciones.\n\nCon mantenimiento preventivo y auditorías técnicas, tu plataforma conserva su rendimiento a medida que crece tu catálogo de servicios o clientes.',
    2
  ),
  (
    'validar-software-medida',
    'Software a Medida',
    '01/01/2027',
    '5 min',
    'Qué validar en el primer vistazo antes de desarrollar tu sistema completo',
    'Cómo estructurar una propuesta funcional en etapas cortas para ahorrar presupuesto y lanzar antes con usuarios reales.',
    E'El error más común al contratar software a medida es aprobar un desarrollo largo sin validar antes cómo se verá y cómo lo usará el equipo.\n\nEn Appex Studio trabajamos con un proceso de cinco pasos: evaluación, reunión, primer vistazo gratuito, cierre y publicación. Así validas pantallas, flujo comercial y prioridades desde el inicio.\n\nEsto reduce retrabajos, asegura que cada módulo resuelva un problema real y permite evolucionar tu plataforma sobre una base sólida.',
    3
  )
on conflict (slug) do nothing;
