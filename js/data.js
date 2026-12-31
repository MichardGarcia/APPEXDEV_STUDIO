// Datos oficiales de Appex Studio — Agencia de desarrollo web y sistemas digitales.
window.APPEX_DATA = {
  contact: {
    brand: 'Appex Studio',
    legalName: 'Appex Studio · Desarrollo Web y Sistemas Digitales',
    taxDoc: 'V-31.647.096',
    taxDocRaw: '31647096',
    email: 'appexdeveloperstudio@gmail.com',
    whatsappNumber: '584120230496',
    whatsappDisplay: '+58 412-023-0496',
    schedule: 'Lunes a Sábado · Respuesta en menos de 24 h hábiles',
    location: 'Los Puertos de Altagracia, Estado Zulia, Venezuela',
    gracePeriodDays: 5,
    termsDate: '01/01/2027',
    launchYear: '2027',
  },

  pagoMovil: {
    bankCode: '0102',
    bankName: 'Banco de Venezuela',
    phone: '04120230496',
    phoneDisplay: '0412-023-0496',
    idNumber: '31647096',
    idDisplay: 'V-31.647.096',
  },

  // Tasa editable en tiempo real desde admin.html (tabla app_settings en Supabase)
  exchangeRates: {
    usdToVes: 948.966,
    eurToUsd: 1.08,
    referenceDate: '01/01/2027',
    note: 'Tasa guía configurable desde el Panel Administrativo. Confirma el monto en Bs. antes de emitir tu Pago Móvil.',
  },

  images: {
    hero: 'assets/images/hero-studio.jpg',
    vision: 'assets/images/vision-bg.jpg',
    process: 'assets/images/process-bg.jpg',
    cloud: 'assets/images/cloud-infra.jpg',
    systems: 'assets/images/nexus-systems.jpg',
    showcase: 'assets/images/stacey-cakes.jpg',
  },

  // Beneficios narrativos de Inicio
  narrativeBlocks: [
    {
      index: '01',
      title: 'Te devolvemos tu tiempo',
      desc: 'Automatizamos respuestas, cotizaciones, agenda y seguimiento comercial para que dejes de copiar y pegar información en chats todo el día.',
    },
    {
      index: '02',
      title: 'Tu negocio te desborda, necesitas un sistema',
      desc: 'Cuando los pedidos, clientes y cobros viven dispersos en libretas o mensajes, se pierden ventas. Un Entorno Digital centraliza todo en un solo lugar.',
    },
    {
      index: '03',
      title: 'Cada negocio es distinto',
      desc: 'No te obligamos a encajar en una plantilla rígida: personalizamos tu estructura, colores, secciones, servicios y flujos según tu operación real.',
    },
    {
      index: '04',
      title: 'Cuando tu negocio tiene sistema, todo cambia',
      desc: 'Pasas de improvisar cada cierre a proyectar autoridad, medir tus ingresos con claridad y atender más clientes sin multiplicar el estrés.',
    },
    {
      index: '05',
      title: 'Trabajar con nosotros no termina cuando entregamos el proyecto',
      desc: 'Te acompañamos con soporte técnico, mejoras continuas, actualizaciones de seguridad y evolución de tu plataforma web.',
    },
  ],

  // Onboarding de Entornos Digitales (4 pasos — promesas unificadas y transparentes)
  onboardingSteps: [
    {
      number: '01',
      title: 'Elige tu plan',
      desc: 'Selecciona Entorno Básico, Profesional o Empresarial. Completa el formulario en menos de 5 minutos con tus datos de marca y contacto.',
    },
    {
      number: '02',
      title: 'Validación por foto o pago',
      desc: 'Para activar tu mes gratis ($0,00 USD), sube una foto en tu emprendimiento (revisión manual en hasta 24 h hábiles). Si prefieres empezar hoy, paga el primer mes.',
    },
    {
      number: '03',
      title: 'Personalización de tu entorno',
      desc: 'Configuramos tu dirección entorno-digital-tunegocio, estética corporativa, servicios, blog, WhatsApp, agenda y gestor de cobros.',
    },
    {
      number: '04',
      title: 'Crecimiento continuo',
      desc: 'Gestiona clientes, cobros, sub-administradores y consumo de recursos desde un solo panel con acompañamiento de nuestro equipo.',
    },
  ],

  // Proceso de proyectos a medida (5 pasos)
  projectProcessSteps: [
    {
      number: '01',
      title: 'Evaluación',
      desc: 'Analizamos tu idea y requerimientos técnicos para definir alcance realista, tiempos y presupuesto claro.',
    },
    {
      number: '02',
      title: 'Reunión',
      desc: 'Alineamos objetivos, arquitectura de software, referencias visuales y prioridades de lanzamiento.',
    },
    {
      number: '03',
      title: 'Primer vistazo gratuito',
      desc: 'Te mostramos una maqueta o propuesta inicial sin compromiso para validar dirección antes de desarrollar el sistema completo.',
    },
    {
      number: '04',
      title: 'Cierre',
      desc: 'Confirmamos entregables, cronograma, acuerdos de pago y términos del proyecto con total transparencia.',
    },
    {
      number: '05',
      title: 'Publicación',
      desc: 'Desplegamos tu plataforma web con pruebas de calidad, seguridad y soporte técnico post-entrega.',
    },
  ],

  // Planes recurrentes: Entornos Digitales (renovación cada 30 días, primer mes gratis a $0,00 USD)
  plans: [
    {
      id: 'entorno-basico',
      name: 'Entorno Básico',
      slugExample: 'entorno-digital-tunegocio',
      tagline: 'Todo lo esencial para ordenar tu negocio y captar clientes desde un entorno propio.',
      monthly_price: 5,
      project_price: 5,
      billing_label: 'Mensual · Renovación cada 30 días',
      trial_label: 'Primer mes gratis ($0,00 USD)',
      slots_label: '15/15 cupos · Lanzamiento 2027',
      subadmins: 3,
      storage_quota: '5 GB',
      featured: false,
      ideal_for: 'Emprendedores, marcas locales y servicios profesionales.',
      features: [
        'Entorno propio (entorno-digital-tunegocio)',
        'Marca, logo y estética personalizables',
        'Blog con SEO y catálogo de servicios',
        'Hasta 3 sub-administradores',
        'Chat integrado y CRM básico de clientes',
        'Agenda y gestor de cobros',
        'Panel de consumo de recursos (5 GB)',
        'Conexión directa a WhatsApp',
      ],
    },
    {
      id: 'entorno-profesional',
      name: 'Entorno Profesional',
      slugExample: 'entorno-digital-tuempresa',
      tagline: 'Capacidad ampliada para equipos que gestionan clientes, tareas y contenido.',
      monthly_price: 15,
      project_price: 15,
      billing_label: 'Mensual · Renovación cada 30 días',
      trial_label: 'Primer mes gratis ($0,00 USD)',
      slots_label: '15/15 cupos · Mensual',
      subadmins: 5,
      storage_quota: '25 GB',
      featured: true,
      ideal_for: 'Negocios activos, estudios y equipos pequeños.',
      features: [
        'Todo lo incluido en el Entorno Básico',
        'Más usuarios, contenido y almacenamiento (25 GB)',
        'Hasta 5 sub-administradores con roles',
        'Agenda y gestor de cobros avanzado',
        'Tareas, objetivos y guías técnicas para equipos',
        'Comunidad y portafolio ampliados',
        'Soporte técnico prioritario',
      ],
    },
    {
      id: 'entorno-empresarial',
      name: 'Entorno Empresarial',
      slugExample: 'entorno-digital-corporacion',
      tagline: 'Infraestructura de alta capacidad con cuota real de uso justo y acompañamiento dedicado.',
      monthly_price: 45,
      project_price: 45,
      billing_label: 'Mensual · Renovación cada 30 días',
      trial_label: 'Primer mes gratis ($0,00 USD)',
      slots_label: '15/15 cupos · Mensual',
      subadmins: 15,
      storage_quota: '100 GB (uso justo)',
      featured: false,
      ideal_for: 'Empresas consolidadas y operaciones multisede.',
      features: [
        'Todo lo incluido en el Entorno Profesional',
        'Cuota real ampliada: hasta 100 GB (uso justo, escalable)',
        'Hasta 15 sub-administradores',
        'Agenda, cobros y seguimiento multi-equipo',
        'Tareas, objetivos y guías técnicas para toda la empresa',
        'Acompañamiento técnico personalizado',
        'Prioridad en nuevas funciones y módulos',
      ],
    },
  ],

  // Catálogo de servicios por proyecto (10/10 cupos · Mensual)
  projectServices: [
    {
      id: 'web-pro',
      number: '01',
      title: 'Web Pro (Landings que convierten)',
      rangeLabel: '$350 – $750 USD',
      basePrice: 350,
      slots: '10/10 cupos · Mensual',
      timeline: '7 – 12 días hábiles',
      desc: 'Páginas de aterrizaje y sitios corporativos diseñados a medida para convertir visitas en consultas y ventas.',
      features: [
        'Diseño visual a medida orientado a conversión',
        'Optimización completa para teléfonos móviles',
        'SEO técnico para posicionamiento en Google',
        'Formularios conectados a WhatsApp y correo',
      ],
    },
    {
      id: 'tienda-expres',
      number: '02',
      title: 'Tienda Exprés (E-commerce)',
      rangeLabel: '$650 – $1.800 USD',
      basePrice: 650,
      slots: '10/10 cupos · Mensual',
      timeline: 'Primera versión en < 3 días hábiles',
      desc: 'Plataforma de comercio electrónico lista para vender rápido con catálogo, carrito, inventario y comprobantes digitales.',
      features: [
        'Primera versión operativa en menos de 3 días hábiles',
        'Carrito, gestión de inventario y comprobantes digitales',
        'Flujo de pagos y cálculo configurable de impuestos',
        'Protección básica y alcance fiscal transparente*',
      ],
      footnote: '*El alcance fiscal incluye cálculo de impuestos y comprobantes digitales internos; la homologación fiscal ante el ente tributario corresponde al cliente.',
    },
    {
      id: 'software-medida',
      number: '03',
      title: 'Software a Medida para Empresas',
      rangeLabel: '$500 – $2.500 USD',
      basePrice: 500,
      slots: '10/10 cupos · Mensual',
      timeline: '3 – 8 semanas según módulos',
      desc: 'Sistemas administrativos y comerciales diseñados exactamente alrededor de tu proceso interno.',
      features: [
        'CRM de clientes, historial y seguimiento comercial',
        'Panel de administración, cotizaciones y cobranzas',
        'Control de roles, permisos y reportes claros',
        'Base de datos en tiempo real con respaldo',
      ],
    },
    {
      id: 'modernizacion',
      number: '04',
      title: 'Modernización y mantenimiento de plataformas digitales',
      rangeLabel: '$100 – $450 USD',
      basePrice: 100,
      slots: '10/10 cupos · Mensual',
      timeline: '3 – 10 días hábiles',
      desc: 'Auditoría técnica, renovación visual y optimización de rendimiento en sistemas propios o de terceros.',
      features: [
        'Auditoría de velocidad, seguridad y experiencia móvil',
        'Renovación visual y corrección de fallos',
        'Optimización de bases de datos y carga',
        'Mantenimiento preventivo continuo',
      ],
    },
  ],

  // Portafolio fallback (cuando se guarda en el Dashboard, la web muestra SOLO los proyectos reales de Supabase)
  portfolio: [],

  // Blog técnico y SEO
  blogPosts: [
    {
      id: 'ordenar-negocio-whatsapp',
      category: 'Sistemas Digitales',
      date: '05/01/2027',
      readTime: '4 min',
      title: 'Cómo pasar de atender todo por WhatsApp a tener un sistema real',
      excerpt: 'Señales claras de que tu negocio necesita un entorno digital con agenda, cotizaciones y control de cobros antes de seguir perdiendo ventas.',
      content: [
        'Cuando un negocio crece, los mensajes se acumulan más rápido que las respuestas. Cotizar a mano, buscar capturas de pago en chats antiguos y anotar entregas en papel genera retrasos y pérdida de ventas.',
        'El primer paso es centralizar tres piezas: una presentación clara de tus servicios con precios o rangos, un formulario corto de captación conectado a WhatsApp y una tabla ordenada de clientes y cobros.',
        'Con un Entorno Digital de Appex Studio puedes empezar en un mes de prueba validado o activar de forma prioritaria el mismo día, delegar en sub-administradores y mantener todo tu historial en orden sin aprender a programar.',
      ],
    },
    {
      id: 'arquitectura-web-rapida',
      category: 'Desarrollo Web',
      date: '02/01/2027',
      readTime: '3 min',
      title: 'Por qué una plataforma web ligera convierte más que una página pesada',
      excerpt: 'Velocidad real en móvil, tipografía clara y flujos directos de contacto para que tus visitantes no abandonen antes de cotizar.',
      content: [
        'Más del 70% de los clientes revisan tu propuesta desde un teléfono. Si la página tarda en cargar, tiene textos apretados o botones tapados, se van antes de escribirte.',
        'Diseñamos sistemas web con código limpio, arquitectura clara y navegación pensada para el pulgar: cada pantalla guía hacia una acción concreta sin distracciones.',
        'Con mantenimiento preventivo y auditorías técnicas, tu plataforma conserva su rendimiento a medida que crece tu catálogo de servicios o clientes.',
      ],
    },
    {
      id: 'validar-software-medida',
      category: 'Software a Medida',
      date: '01/01/2027',
      readTime: '5 min',
      title: 'Qué validar en el primer vistazo antes de desarrollar tu sistema completo',
      excerpt: 'Cómo estructurar una propuesta funcional en etapas cortas para ahorrar presupuesto y lanzar antes con usuarios reales.',
      content: [
        'El error más común al contratar software a medida es aprobar un desarrollo largo sin validar antes cómo se verá y cómo lo usará el equipo.',
        'En Appex Studio trabajamos con un proceso de cinco pasos: evaluación, reunión, primer vistazo gratuito, cierre y publicación. Así validas pantallas, flujo comercial y prioridades desde el inicio.',
        'Esto reduce retrabajos, asegura que cada módulo resuelva un problema real y permite evolucionar tu plataforma sobre una base sólida.',
      ],
    },
  ],

  // Términos y Condiciones — 14 cláusulas (Appex Studio · 2027 · Los Puertos de Altagracia, Zulia)
  termsMeta: {
    version: 'Versión vigente 2027',
    date: '01/01/2027',
    entity: 'Appex Studio · Identificación fiscal V-31.647.096 · Los Puertos de Altagracia, Zulia',
    gracePeriod: '5 días calendario',
  },
  termsClauses: [
    {
      number: '1',
      title: 'Definiciones',
      body: 'A los efectos de estos Términos y Condiciones se entiende por: (a) "Plataforma madre": la infraestructura tecnológica y sitio principal operado por Appex Studio (identificación fiscal V-31.647.096, Los Puertos de Altagracia, Estado Zulia, Venezuela); (b) "Entorno Digital": el espacio web modular asignado al Cliente (por ejemplo, entorno-digital-tunegocio); (c) "Cliente": la persona natural o jurídica que contrata un plan o servicio de desarrollo, modernización o mantenimiento; (d) "Usuario final": toda persona que visita o interactúa con el Entorno Digital del Cliente; y (e) "Contenido": textos, imágenes, precios, archivos, datos y comprobantes cargados por el Cliente o sus sub-administradores.',
    },
    {
      number: '2',
      title: 'Objeto del servicio SaaS',
      body: 'Appex Studio otorga al Cliente una licencia de uso no exclusiva, temporal y revocable para acceder a su Entorno Digital bajo modalidad de software como servicio (SaaS), así como la prestación opcional de servicios de desarrollo web (Web Pro, Tienda Exprés), software a medida, apps y modernización o mantenimiento de plataformas digitales.',
    },
    {
      number: '3',
      title: 'Cuenta, registro y validación de identidad',
      body: 'El Cliente se compromete a suministrar información veraz, actualizada y verificable (nombre, documento de identidad o fiscal, marca, teléfono y correo electrónico). Para optar por la prueba de 30 días ($0,00 USD) es obligatorio completar la validación mediante fotografía en el emprendimiento o elegir el pago inmediato del primer mes. Las fotografías de validación y comprobantes se tratan de forma privada únicamente para verificación antifraude y pueden eliminarse tras la activación o en un máximo de 90 días a solicitud del Cliente.',
    },
    {
      number: '4',
      title: 'Planes, renovación, período de gracia y pagos',
      body: 'Los Entornos Digitales se facturan por períodos de 30 días calendario: Entorno Básico ($5,00 USD/mes), Entorno Profesional ($15,00 USD/mes) y Entorno Empresarial ($45,00 USD/mes, sujeto a política de uso justo ampliado de hasta 100 GB y 15 sub-administradores). Solo el primer mes de prueba aplica a $0,00 USD; finalizado dicho mes, el servicio renueva según la tarifa vigente del plan elegido. Una vez vencido el período, el Cliente dispone de un período de gracia unificado de 5 días calendario antes de la suspensión temporal automática de su web o app. Los pagos confirmados no son reembolsables una vez activado el servicio o iniciado el desarrollo. El Cliente es responsable de sus obligaciones fiscales y tributarias derivadas de las ventas o cobros que gestione a través de su entorno.',
    },
    {
      number: '5',
      title: 'Responsabilidad sobre el contenido',
      body: 'El Cliente es el único responsable de la veracidad, legalidad, precios, garantías, políticas de entrega y derechos de autor de todo el Contenido publicado en su Entorno Digital, incluyendo el uso que hagan sus sub-administradores autorizados.',
    },
    {
      number: '6',
      title: 'Contenido y usos prohibidos',
      body: 'Queda estrictamente prohibido utilizar la Plataforma madre o cualquier Entorno Digital para actividades ilícitas, fraude, suplantación de identidad, spam masivo, distribución de software malicioso, violación de propiedad intelectual o intentos de acceso no autorizado a sistemas de terceros.',
    },
    {
      number: '7',
      title: 'Moderación y medidas preventivas',
      body: 'Appex Studio se reserva el derecho de revisar, ocultar temporalmente o retirar cualquier Contenido que incumpla estos Términos, afecte la estabilidad técnica o sea requerido por autoridad competente, notificando al Cliente cuando sea legal y operativamente posible.',
    },
    {
      number: '8',
      title: 'Propiedad intelectual',
      body: 'El código base de la Plataforma madre, diseño de marca Appex Studio, arquitectura, plantillas y documentación pertenecen exclusivamente a Appex Studio. El Cliente conserva la titularidad de su marca, logotipo, base de datos comercial y Contenido propio. En proyectos de desarrollo a medida, los derechos sobre los entregables acordados se transfieren una vez saldado el 100% del proyecto.',
    },
    {
      number: '9',
      title: 'Limitación de responsabilidad',
      body: 'Appex Studio realiza esfuerzos razonables para mantener la disponibilidad y seguridad de la plataforma, sin garantizar operación ininterrumpida frente a fallas de terceros, energía, conectividad o fuerza mayor. En ningún caso la responsabilidad total acumulada de Appex Studio frente al Cliente excederá el monto efectivamente pagado por el Cliente a Appex Studio durante los últimos 30 días calendario previos al evento reclamado.',
    },
    {
      number: '10',
      title: 'Indemnidad',
      body: 'El Cliente acepta mantener indemne a Appex Studio frente a cualquier reclamo, sanción, pérdida o gasto derivado de su Contenido, incumplimiento de estos Términos, disputas comerciales con sus Usuarios finales u omisiones fiscales propias.',
    },
    {
      number: '11',
      title: 'Suspensión y terminación',
      body: 'Appex Studio podrá suspender automáticamente el acceso a una web o app ante falta de pago tras el período de gracia de 5 días calendario, detección de fraude, uso abusivo de recursos o incumplimiento grave de estas cláusulas. El servicio se reactiva una vez confirmado el pago con soporte técnico.',
    },
    {
      number: '12',
      title: 'Modificaciones a los Términos',
      body: 'Appex Studio podrá actualizar estos Términos y Condiciones para reflejar mejoras técnicas, nuevos servicios o cambios normativos. La versión vigente indicará siempre su fecha de actualización en esta página; el uso continuado del servicio implica la aceptación de los ajustes.',
    },
    {
      number: '13',
      title: 'Legislación aplicable y jurisdicción',
      body: 'Estos Términos se rigen por las leyes aplicables de la República Bolivariana de Venezuela. Cualquier controversia procurará resolverse primero de forma amistosa y directa; en caso contrario, se someterá a los tribunales competentes del Estado Zulia.',
    },
    {
      number: '14',
      title: 'Contacto y atención',
      body: 'Para soporte técnico, reactivación de servicios, validación de pagos, privacidad o eliminación de fotos de verificación, puedes escribir a appexdeveloperstudio@gmail.com o comunicarte por WhatsApp al +58 412-023-0496 (Los Puertos de Altagracia, Estado Zulia · referencia fiscal V-31.647.096).',
    },
  ],

  // Preguntas Frecuentes reales (0% datos ficticios)
  faqs: [
    {
      q: '¿Cuánto cuesta un Entorno Digital y cómo funciona el primer mes gratis?',
      a: 'Entorno Básico cuesta $5/mes, Profesional $15/mes y Empresarial $45/mes, con renovación cada 30 días calendario. Solo el primer mes es gratis ($0,00 USD) tras validar una foto en tu emprendimiento (revisión manual en hasta 24 h hábiles). Si prefieres activar sin espera, puedes elegir el pago del primer mes.',
    },
    {
      q: '¿Desde qué fecha comienzan a correr los 30 días de mi servicio?',
      a: 'El conteo de los 30 días inicia únicamente desde la fecha real en que Appex Studio marca tu proyecto o entorno como "Concluido" y te lo entrega. Podrás ver esa fecha exacta, los días restantes y tus notificaciones dentro de tu cuenta en la web.',
    },
    {
      q: '¿Qué pasa si vence la mensualidad y no pago a tiempo?',
      a: 'Tienes un período de gracia unificado de 5 días calendario tras el vencimiento de los 30 días. Si al concluir esos 5 días el pago no ha sido confirmado, tu web o app se bloqueará automáticamente mostrando un aviso para reactivarlo iniciando sesión y contactando al soporte técnico desde el menú.',
    },
    {
      q: '¿Qué datos se usan para pagar por Pago Móvil?',
      a: 'Únicamente los datos oficiales de Appex Studio: Banco de Venezuela (0102), teléfono 0412-023-0496, documento V-31.647.096. El monto en Bolívares se calcula con la tasa vigente publicada desde nuestro panel administrativo.',
    },
    {
      q: '¿Cómo funciona la privacidad de la foto de validación del mes gratis?',
      a: 'La fotografía en tu emprendimiento y las capturas de comprobantes se usan solo para verificar tu identidad y evitar cuentas duplicadas. Puedes solicitar su eliminación tras aprobar la activación o dentro de un plazo máximo de 90 días escribiendo a appexdeveloperstudio@gmail.com.',
    },
    {
      q: '¿Qué incluye el alcance fiscal de Tienda Exprés?',
      a: 'Tienda Exprés ($650 – $1.800 USD, primera versión en menos de 3 días hábiles) incluye carrito, gestión de inventario, cálculo configurable de impuestos y comprobantes digitales internos. La homologación o facturación fiscal ante el ente tributario corresponde siempre al cliente.',
    },
    {
      q: '¿Dónde están ubicados y atienden fuera del Zulia?',
      a: 'Appex Studio está ubicado en Los Puertos de Altagracia, Estado Zulia, Venezuela, y atendemos proyectos web, sistemas digitales y apps de forma remota para todo el país y el exterior.',
    },
  ],

  legalPrivacy: [
    {
      title: '1. Datos que recopilamos',
      body: 'Solo solicitamos los datos necesarios para procesar tu solicitud: nombre o razón social, documento de identidad/fiscal (cédula o RIF), marca o proyecto, teléfono (+58), correo electrónico, domicilio fiscal opcional y archivos de verificación si activas un Entorno Digital.',
    },
    {
      title: '2. Fotos de validación y comprobantes de pago',
      body: 'Las fotografías en el emprendimiento (para optar por el mes gratis de 30 días) y las capturas de Pago Móvil se utilizan exclusivamente para validar tu solicitud y prevenir cuentas duplicadas. Se almacenan bajo acceso restringido y puedes solicitar su eliminación tras aprobar la activación o dentro de un plazo máximo de 90 días.',
    },
    {
      title: '3. Almacenamiento y seguridad',
      body: 'La información se gestiona con Supabase (PostgreSQL, autenticación segura y políticas Row Level Security) para que solo el administrador autorizado pueda consultar solicitudes y pagos.',
    },
    {
      title: '4. Derechos del titular',
      body: 'Puedes solicitar actualización, acceso o eliminación de tus datos personales escribiendo a appexdeveloperstudio@gmail.com.',
    },
  ],
};
