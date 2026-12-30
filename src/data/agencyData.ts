import type {
  AddonDefinition,
  FaqItem,
  PlanDefinition,
  PortfolioProject,
  ProcessStep,
  ServiceItem,
  SolutionGuideItem,
} from '../types.ts';

export const STUDIO_CONTACT = {
  brand: 'Appex Studio',
  email: 'appexdeveloperstudio@gmail.com',
  altEmail: 'contacto@appexstudio.com',
  whatsappNumber: '584120000000',
  whatsappDisplay: 'WhatsApp Directo',
  schedule: 'Lunes a Viernes · Respuesta < 24h',
  location: 'Latinoamérica & Europa · Remoto global',
};

export const BACKGROUND_IMAGES = {
  hero: '/src/assets/images/hero_studio_backdrop_1798604948806.jpg',
  vision: '/src/assets/images/vision_architecture_bg_1798604949020.jpg',
  process: '/src/assets/images/process_workspace_bg_1798604951550.jpg',
};

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${STUDIO_CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export const PLANS: PlanDefinition[] = [
  {
    id: 'essential',
    name: 'Essential',
    tagline: 'Presencia digital impecable para validar tu oferta y captar clientes.',
    projectPrice: 60,
    monthlyPrice: 12,
    deliveryDays: '7 – 10 días',
    supportDays: '15 días de soporte incluido',
    idealFor: 'Emprendedores, marcas personales y lanzamientos rápidos.',
    features: [
      'Hasta 3 secciones interactivas y fluidas',
      'Diseño ultra adaptativo (Mobile First)',
      'Optimización Core Web Vitals y carga rápida',
      'Formulario de captura conectado a tu correo / CRM',
      'Despliegue con certificado SSL gratuito',
      'Soporte técnico post-entrega de 15 días',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Corporate',
    tagline: 'La arquitectura preferida para empresas que buscan autoridad y conversión.',
    projectPrice: 90,
    monthlyPrice: 18,
    featured: true,
    deliveryDays: '10 – 15 días',
    supportDays: '30 días de soporte incluido',
    idealFor: 'Agencias, pymes, clínicas y negocios en crecimiento.',
    features: [
      'Hasta 6 páginas personalizadas de alto impacto',
      'Interfaz contemporánea con animaciones suaves',
      'Integración directa con Cotizador y WhatsApp',
      'Indexación SEO básica y metadatos OpenGraph',
      'Gestión de imágenes optimizadas y transiciones',
      'Soporte prioritario durante 30 días',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise / Cloud',
    tagline: 'Plataformas web completas con base de datos en tiempo real y panel privado.',
    projectPrice: 150,
    monthlyPrice: 30,
    deliveryDays: '15 – 21 días',
    supportDays: 'Soporte prioritario continuo',
    idealFor: 'Startups SaaS, operaciones con clientes y sistemas internos.',
    features: [
      'Páginas ilimitadas y arquitectura escalable',
      'Autenticación segura (Appex ID / Google Auth)',
      'Base de datos PostgreSQL / Cloud en tiempo real',
      'Panel de control administrativo con métricas',
      'Integración de APIs y automatización de flujo',
      'Optimización técnica y acompañamiento continuo',
    ],
  },
];

export const ADDONS: AddonDefinition[] = [
  {
    id: 'extra-page',
    name: 'Página Extra Adicional',
    description: 'Suma una sección o vista completa adicional con diseño a medida.',
    price: 15,
  },
  {
    id: 'payments',
    name: 'Pasarela de Pagos (Stripe / PayPal)',
    description: 'Cobros en línea integrados y confirmación automática de órdenes.',
    price: 35,
  },
  {
    id: 'i18n',
    name: 'Sistema Multi-idioma (i18n)',
    description: 'Selector fluido entre español, inglés u otros idiomas para escalar.',
    price: 25,
  },
  {
    id: 'seo-pro',
    name: 'SEO Técnico Avanzado',
    description: 'Esquema estructurado JSON-LD, mapa del sitio y optimización de keywords.',
    price: 20,
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'corp-landings',
    number: '01',
    title: 'Sitios Corporativos & Landings',
    shortDesc:
      'Diseñamos sitios web claros y persuasivos con jerarquía editorial, fondos visuales envolventes y llamados a la acción pensados para convertir visitas en clientes.',
    deliverables: ['Arquitectura de conversión', 'Copy visual optimizado', 'Formularios integrados'],
    icon: 'globe',
    featured: true,
  },
  {
    id: 'responsive-ui',
    number: '02',
    title: 'Interfaces Web Adaptativas',
    shortDesc:
      'Cada vista, diálogo y tabla se comporta con fluidez tanto en pantallas ultra anchas y laptops como en teléfonos móviles de cualquier tamaño.',
    deliverables: ['Diseño Mobile First', 'Diálogos cómodos y claros', 'Navegación táctil'],
    icon: 'smartphone',
  },
  {
    id: 'backend-cloud',
    number: '03',
    title: 'Integración Backend & Cloud API',
    shortDesc:
      'Conectamos tu sitio a bases de datos PostgreSQL / Firebase, autenticación segura y paneles internos para operar clientes, cotizaciones y pagos en tiempo real.',
    deliverables: ['API REST segura', 'Base de datos en tiempo real', 'Autenticación Google'],
    icon: 'database',
    featured: true,
  },
  {
    id: 'custom-ui',
    number: '04',
    title: 'Diseño UI Custom & Microinteracciones',
    shortDesc:
      'Paletas sofisticadas, tipografía contemporánea y transiciones sutiles aceleradas por hardware que comunican precisión sin distraer.',
    deliverables: ['Sistema visual único', 'Animaciones fluidas', 'Contraste accesible'],
    icon: 'sparkles',
  },
  {
    id: 'custom-platforms',
    number: '05',
    title: 'Plataformas Web a Medida',
    shortDesc:
      'Desde cotizadores interactivos y catálogos dinámicos hasta dashboards ejecutivos con gráficas y control completo de operaciones.',
    deliverables: ['Paneles administrativos', 'Reportes y KPIs', 'Roles y seguridad'],
    icon: 'layers',
  },
  {
    id: 'optimization',
    number: '06',
    title: 'Optimización Técnica & Refactorización',
    shortDesc:
      'Modernizamos código heredado, mejoramos tiempos de carga y elevamos las métricas Core Web Vitals para que tu marca destaque frente a la competencia.',
    deliverables: ['Refactorización limpia', 'Compresión multimedia', 'SEO técnico'],
    icon: 'gauge',
  },
];

export const SOLUTIONS_GUIDE: SolutionGuideItem[] = [
  {
    number: '01',
    title: 'Landing Page',
    subtitle: 'Captación directa',
    description:
      'Una sola página estratégica diseñada para explicar tu propuesta de valor en segundos y llevar al visitante a cotizar o escribirte.',
    examples: 'Ideal para campañas, servicios puntuales y lanzamientos.',
    recommendedPlan: 'essential',
  },
  {
    number: '02',
    title: 'Web Institucional',
    subtitle: 'Autoridad de marca',
    description:
      'Múltiples secciones estructuradas (Servicios, Portafolio, Proceso, FAQ y Contacto) que respaldan tu experiencia ante clientes exigentes.',
    examples: 'Ideal para agencias, consultoras, clínicas y firmas B2B.',
    recommendedPlan: 'pro',
  },
  {
    number: '03',
    title: 'E-commerce & Catálogo',
    subtitle: 'Ventas sin fricción',
    description:
      'Catálogo visual elegante con filtros, fichas de producto cómodas y cierre directo por pasarela de pago o WhatsApp.',
    examples: 'Ideal para repostería, moda, retail y reservas.',
    recommendedPlan: 'pro',
  },
  {
    number: '04',
    title: 'Sistema a Medida',
    subtitle: 'Operación en tiempo real',
    description:
      'Aplicaciones web con inicio de sesión, base de datos relacional, CRM de clientes, gestión de pagos y tableros con métricas en vivo.',
    examples: 'Ideal para startups SaaS y control interno de agencias.',
    recommendedPlan: 'enterprise',
  },
];

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'stacey-cakes',
    title: 'Stacey Cakes',
    client: 'Pastelería Artesanal',
    category: 'E-Commerce',
    year: '2026',
    highlightMetric: '+68% Pedidos',
    secondaryMetric: '0.8s Carga',
    imageUrl: '/src/assets/images/project_stacey_cakes_1798604949794.jpg',
    summary:
      'Escaparate digital de alta pastelería con fotografía gastronómica envolvente, catálogo navegable y cierre directo por WhatsApp.',
    challenge:
      'El negocio recibía mensajes desordenados por redes sociales sin precios claros ni referencias visuales, perdiendo ventas cada fin de semana.',
    solution:
      'Diseñamos un catálogo visual ágil con fichas claras, tamaños, tiempos de entrega y un botón de pedido que arma el resumen listo para confirmar.',
    stack: ['React', 'Tailwind CSS', 'Animaciones fluidas', 'WhatsApp API'],
    results: [
      'Aumento del 68% en pedidos confirmados el primer mes',
      'Reducción drástica de preguntas repetitivas sobre precios',
      'Experiencia impecable desde dispositivos móviles',
    ],
  },
  {
    id: 'nexus-global',
    title: 'Nexus Global Systems',
    client: 'Consultoría Corporativa B2B',
    category: 'Sitio Corporativo',
    year: '2026',
    highlightMetric: '+55% Retención',
    secondaryMetric: '0.6s Carga',
    imageUrl: '/src/assets/images/project_nexus_systems_1798604950529.jpg',
    summary:
      'Portal corporativo moderno con narrativa arquitectónica, comparativas de servicio claras y formulario de calificación comercial.',
    challenge:
      'Su antiguo sitio proyectaba una imagen anticuada y tenía una tasa de rebote superior al 70% en visitas desde LinkedIn.',
    solution:
      'Renovamos identidad visual, jerarquía tipográfica y velocidad de carga bajo una arquitectura editorial oscura y sobria.',
    stack: ['React', 'TypeScript', 'SEO Técnico', 'Core Web Vitals'],
    results: [
      '+55% en tiempo promedio de permanencia por sesión',
      'Carga inicial en 0.6 segundos en desktop y móvil',
      'Incremento de solicitudes de reunión corporativas',
    ],
  },
  {
    id: 'aura-saas',
    title: 'Aura Software SaaS',
    client: 'Startup de Productividad',
    category: 'Landing Page',
    year: '2026',
    highlightMetric: '3.8x Leads',
    secondaryMetric: '99 Score',
    mockupType: 'saas',
    summary:
      'Landing de alto rendimiento enfocada en demostraciones guiadas, bloques comparativos transparentes y captura directa de prospectos.',
    challenge:
      'Las campañas pagadas llevaban tráfico calificado, pero los visitantes abandonaban antes de entender la diferencia del producto.',
    solution:
      'Estructuramos la página en secciones respirables con vista previa del producto, prueba social sobria y un diálogo de registro sin fricción.',
    stack: ['Vite', 'Framer Motion', 'PostgreSQL', 'Analítica'],
    results: [
      '3.8x más registros calificados con la misma inversión',
      'Puntaje de rendimiento 99/100 en auditoría móvil',
      'Integración directa de leads con su CRM comercial',
    ],
  },
  {
    id: 'appex-id',
    title: 'Appex ID — Auth Engine',
    client: 'Plataforma Interna Appex',
    category: 'Plataforma & Cloud',
    year: '2026',
    highlightMetric: '99.9% Uptime',
    secondaryMetric: 'OAuth 2.0',
    imageUrl: '/src/assets/images/project_cloud_infra_1798604950520.jpg',
    summary:
      'Infraestructura de autenticación, gestión de sesiones y control de acceso para dashboards administrativos de clientes Enterprise.',
    challenge:
      'Los clientes con áreas privadas necesitaban una forma confiable y sencilla de proteger datos sensibles sin recordar contraseñas.',
    solution:
      'Implementamos acceso con Google Auth verificado en servidor mediante tokens JWT, conectado a una base PostgreSQL con registros aislados.',
    stack: ['Firebase Auth', 'Node.js', 'PostgreSQL', 'Drizzle ORM'],
    results: [
      'Disponibilidad sostenida del 99.9% en producción',
      'Verificación criptográfica de sesiones en cada petición',
      'Cero exposición de credenciales en el navegador',
    ],
  },
  {
    id: 'simulador-metricas',
    title: 'Simulador Web de Métricas',
    client: 'Herramienta Financiera',
    category: 'Plataforma & Cloud',
    year: '2026',
    highlightMetric: '0ms Latencia',
    secondaryMetric: 'Tiempo Real',
    mockupType: 'metrics',
    summary:
      'Dashboard analítico interactivo con proyecciones visuales, desglose de estados de cobro y tablas ordenadas numéricamente.',
    challenge:
      'Los reportes en hojas de cálculo tomaban horas y dificultaban detectar pagos pendientes o proyectos retrasados.',
    solution:
      'Construimos una consola ejecutiva con KPIs claros, gráficas comparativas y filtros rápidos pensados para lectura instantánea.',
    stack: ['React', 'Recharts', 'Express API', 'Tailwind CSS'],
    results: [
      'Visualización inmediata de ingresos cobrados y pendientes',
      'Seguimiento claro del avance porcentual por proyecto',
      'Interfaz consistente en laptops y tablets',
    ],
  },
  {
    id: 'vanguard-infra',
    title: 'Vanguard Infrastructure',
    client: 'Ingeniería & Servidores',
    category: 'Sitio Corporativo',
    year: '2026',
    highlightMetric: 'Top 1 SEO',
    secondaryMetric: 'Bilingüe',
    mockupType: 'editorial',
    summary:
      'Arquitectura web editorial para una firma de infraestructura tecnológica, destacando certificaciones, casos y soporte continuo.',
    challenge:
      'Necesitaban comunicar rigor técnico a directores de TI sin abrumar con bloques densos de texto.',
    solution:
      'Organizamos toda la oferta técnica en una grilla modular limpia con metadatos estructurados y diálogos detallados bajo demanda.',
    stack: ['React', 'TypeScript', 'JSON-LD SEO', 'i18n'],
    results: [
      'Posicionamiento #1 en búsquedas de nicho regional',
      'Lectura clara en todos los niveles directivos',
      'Incremento de contratos anuales de mantenimiento',
    ],
  },
];

export const PROCESS_STEPS: ProcessStep[] = [
  {
    number: '01',
    phase: 'Estrategia',
    days: 'Día 1 – 2',
    title: 'Descubrimiento & Estrategia',
    description:
      'Escuchamos tu modelo de negocio, definimos el público objetivo, la arquitectura de páginas y el tono visual exacto que tu marca necesita.',
    deliverables: ['Brief estructurado', 'Mapa de navegación', 'Cronograma confirmado'],
  },
  {
    number: '02',
    phase: 'Diseño',
    days: 'Día 3 – 5',
    title: 'Diseño UI/UX Contemporáneo',
    description:
      'Creamos una experiencia visual atractiva con fondos fotográficos, tipografía moderna, diálogos claros y vista adaptativa para móvil y laptop.',
    deliverables: ['Propuesta visual completa', 'Sistema de color y fuentes', 'Revisión conjunta'],
  },
  {
    number: '03',
    phase: 'Ingeniería',
    days: 'Día 6 – 10',
    title: 'Desarrollo Front-End & Cloud',
    description:
      'Programamos cada vista con animaciones suaves, formularios conectados a base de datos en tiempo real y código limpio preparado para crecer.',
    deliverables: ['Código React + TypeScript', 'Integración CRM / Cotizador', 'Enlace de prueba en vivo'],
  },
  {
    number: '04',
    phase: 'Entrega',
    days: 'Día 11 – 12',
    title: 'Auditoría & Lanzamiento',
    description:
      'Validamos rendimiento, seguridad SSL, visualización en teléfonos y SEO básico antes de publicar oficialmente y darte soporte post-entrega.',
    deliverables: ['Despliegue en producción', 'Propiedad 100% del código', 'Soporte y acompañamiento'],
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'General',
    question: '¿Cómo funciona el inicio de un proyecto con Appex Studio?',
    answer:
      'Puedes calcular un presupuesto estimado en nuestro Cotizador en Vivo o completar el formulario de Inicio. En menos de 24 horas revisamos tus objetivos, te confirmamos la fecha de entrega y arrancamos con la fase de descubrimiento.',
  },
  {
    id: 'faq-2',
    category: 'General',
    question: '¿Qué necesito tener listo antes de contratar?',
    answer:
      'Solo tu idea, nombre de marca y qué deseas lograr con la web. Si ya tienes logotipo, fotos o textos los integramos; si aún no, te ayudamos a estructurar el contenido y la dirección visual.',
  },
  {
    id: 'faq-3',
    category: 'Precios & Pagos',
    question: '¿Cómo se manejan los pagos y anticipos?',
    answer:
      'Trabajamos con un esquema transparente 50% / 50%: un 50% al iniciar el proyecto para reservar tu cupo y 50% una vez que apruebas el resultado final listo para lanzamiento. También ofrecemos modalidad de suscripción mensual con -20% de ahorro.',
  },
  {
    id: 'faq-4',
    category: 'Precios & Pagos',
    question: '¿Qué métodos de pago aceptan?',
    answer:
      'Aceptamos transferencias bancarias, PayPal, Binance Pay (USDT), Zelle y tarjetas mediante Stripe en proyectos habilitados. Todo queda registrado en tu historial dentro de nuestro panel.',
  },
  {
    id: 'faq-5',
    category: 'Técnico & Entrega',
    question: '¿El sitio funcionará bien en celulares y computadoras?',
    answer:
      'Absolutamente. Cada sección, formulario, menú y diálogo se construye con enfoque adaptativo para verse nítido y rápido tanto en teléfonos móviles como en tablets, laptops y monitores amplios.',
  },
  {
    id: 'faq-6',
    category: 'Técnico & Entrega',
    question: '¿El código y la base de datos son 100% de mi propiedad?',
    answer:
      'Sí. Al finalizar y liquidar el saldo del proyecto, te entregamos acceso completo y propiedad total del código fuente y los activos desplegados (PostgreSQL, Firebase, Cloud o hosting propio).',
  },
  {
    id: 'faq-7',
    category: 'Técnico & Entrega',
    question: '¿Puedo tener un panel para administrar clientes y cotizaciones?',
    answer:
      'Sí. El plan Enterprise / Cloud incluye un panel privado protegido con inicio de sesión de Google conectado a una base de datos en tiempo real para ver métricas, leads, proyectos y pagos.',
  },
  {
    id: 'faq-8',
    category: 'Soporte',
    question: '¿Incluyen soporte después de entregar la página?',
    answer:
      'Sí. Essential incluye 15 días de soporte técnico sin costo adicional, Pro Corporate incluye 30 días y Enterprise cuenta con acompañamiento prioritario continuo.',
  },
];

export const TECH_STACK = [
  'React 19',
  'TypeScript',
  'Tailwind CSS',
  'PostgreSQL Cloud',
  'Firebase Auth',
  'Node.js',
  'SEO Técnico',
  'Core Web Vitals',
];

export const LEGAL_PRIVACY_SECTIONS = [
  {
    title: '1. Información que recopilamos',
    body: 'Cuando utilizas el cotizador, el formulario de inicio o nos escribes por contacto directo, recopilamos únicamente los datos necesarios para preparar tu propuesta: nombre, correo electrónico, teléfono opcional, nombre de empresa, alcance estimado y detalles del proyecto.',
  },
  {
    title: '2. Uso de los datos',
    body: 'Tus datos se almacenan de forma segura en nuestra base de datos en la nube con el único propósito de dar seguimiento a tu solicitud, elaborar cotizaciones precisas, gestionar proyectos activos y registrar pagos asociados. No vendemos ni cedemos tu información a terceros.',
  },
  {
    title: '3. Seguridad y acceso',
    body: 'El acceso administrativo a las solicitudes y datos de clientes está protegido mediante autenticación cifrada con Google (OAuth / Firebase Auth) y verificación en servidor en cada consulta.',
  },
  {
    title: '4. Derechos del cliente',
    body: 'Puedes solicitar en cualquier momento la actualización, exportación o eliminación completa de tus datos escribiéndonos a appexdeveloperstudio@gmail.com.',
  },
];

export const LEGAL_TERMS_SECTIONS = [
  {
    title: '1. Alcance y cotizaciones',
    body: 'Los montos calculados en el Cotizador en Vivo son estimaciones referenciales basadas en el plan y complementos seleccionados. El alcance definitivo y el calendario se confirman formalmente antes de iniciar el desarrollo.',
  },
  {
    title: '2. Condiciones de pago',
    body: 'Salvo acuerdo distinto por escrito, los proyectos se desarrollan bajo esquema 50% anticipo para iniciar y 50% saldo previo a la publicación definitiva. En planes de suscripción mensual, la tarifa mantiene el servicio activo mientras la suscripción esté vigente.',
  },
  {
    title: '3. Revisiones y propiedad intelectual',
    body: 'Durante las fases de diseño y desarrollo incluimos rondas de revisión para asegurar que el resultado cumpla tus objetivos. Una vez liquidado el 100% del proyecto, la propiedad del código entregado corresponde al cliente.',
  },
  {
    title: '4. Soporte y garantías',
    body: 'Todos los proyectos incluyen garantía técnica post-entrega (15 días en Essential, 30 días en Pro Corporate y acompañamiento continuo en Enterprise) para corregir cualquier incidencia derivada del desarrollo entregado.',
  },
];
