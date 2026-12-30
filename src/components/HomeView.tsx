import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Globe,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  BACKGROUND_IMAGES,
  FAQ_ITEMS,
  PORTFOLIO_PROJECTS,
  PROCESS_STEPS,
  SOLUTIONS_GUIDE,
  TECH_STACK,
} from '../data/agencyData.ts';
import type { PageRoute, PlanId, PortfolioProject } from '../types.ts';

interface HomeViewProps {
  portfolioProjects: PortfolioProject[];
  onNavigate: (route: PageRoute) => void;
  onSelectPlan: (planId: PlanId, target: 'cotizador' | 'get-started') => void;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function HomeView({ portfolioProjects, onNavigate, onSelectPlan }: HomeViewProps) {
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0]?.id ?? '');
  const sourceProjects = portfolioProjects.length > 0 ? portfolioProjects : PORTFOLIO_PROJECTS;
  const featuredProjects = sourceProjects.slice(0, 3);
  const previewFaqs = FAQ_ITEMS.slice(0, 4);

  return (
    <div className="relative overflow-x-clip">
      {/* HERO SECTION WITH FULL-BLEED PHOTOGRAPHIC BACKDROP */}
      <section className="relative flex min-h-[100svh] items-center pt-24 pb-20">
        <img
          src={BACKGROUND_IMAGES.hero}
          alt="Estudio de desarrollo de software Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Measured scrim for crisp typography while keeping atmospheric photography visible */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/82 via-[#05080F]/68 to-[#05080F]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#05080F]/88 via-[#05080F]/45 to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8">
          <div className="max-w-3xl">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
              className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-sky-400"
            >
              Appex Studio · Ingeniería Web & Software
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT }}
              className="mt-5 font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[4.25rem]"
            >
              Diseñamos sitios web que convierten y escalan tu negocio.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: EASE_OUT }}
              className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
            >
              Combinamos diseño editorial contemporáneo, animaciones fluidas y bases de
              datos en tiempo real para que tu marca destaque en laptop y móvil desde el
              primer día.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24, ease: EASE_OUT }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <button
                type="button"
                onClick={() => onNavigate('cotizador')}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-sky-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 transition-all hover:bg-sky-400 active:scale-[0.98]"
              >
                Cotizar proyecto en vivo
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('proyectos')}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-slate-100 backdrop-blur-md transition-all hover:border-white/30 hover:bg-white/[0.09]"
              >
                Ver portafolio
                <ArrowUpRight className="h-4 w-4 text-sky-400" />
              </button>
            </motion.div>

            {/* Concise value strip (zero pills, clean tabular numbers) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.36 }}
              className="mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-white/12 pt-7"
            >
              <div>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  10–15d
                </p>
                <p className="mt-1 text-xs text-slate-400 sm:text-sm">Entrega estándar</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  50/50
                </p>
                <p className="mt-1 text-xs text-slate-400 sm:text-sm">Anticipo y entrega</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-white tabular-nums sm:text-3xl">
                  100%
                </p>
                <p className="mt-1 text-xs text-slate-400 sm:text-sm">Código propio</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* TECH STACK STRIP */}
      <section className="border-y border-white/10 bg-[#070C17]">
        <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
              Stack moderno
            </span>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-sm font-medium text-slate-300">
              {TECH_STACK.map((item) => (
                <span key={item} className="whitespace-nowrap">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* VISION / ARCHITECTURE SECTION WITH BACKGROUND IMAGE */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <img
          src={BACKGROUND_IMAGES.vision}
          alt="Arquitectura digital moderna"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F] via-[#05080F]/72 to-[#05080F]" />

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid items-center gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
                Nuestra Visión
              </p>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Software hermoso por fuera y sólido por dentro.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-slate-300">
                Muchos sitios se ven iguales o cargan lento en el teléfono. En Appex Studio
                construimos cada proyecto con dirección visual a medida, fondos fotográficos
                integrados, diálogos intuitivos y arquitectura lista para recibir clientes
                reales en tiempo real.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {[
                  { icon: Zap, title: 'Velocidad real', desc: 'Optimización Core Web Vitals y código liviano.' },
                  { icon: ShieldCheck, title: 'Datos protegidos', desc: 'PostgreSQL en la nube y acceso con Google.' },
                  { icon: Globe, title: '100% Adaptativo', desc: 'Fluido en laptop, tablet y teléfonos.' },
                  { icon: Sparkles, title: 'Transiciones suaves', desc: 'Animaciones discretas y agradables al leer.' },
                ].map((feature) => (
                  <div
                    key={feature.title}
                    className="rounded-xl border border-white/10 bg-[#0A1120]/75 p-4 backdrop-blur-md"
                  >
                    <feature.icon className="h-5 w-5 text-sky-400" />
                    <h3 className="mt-3 font-display text-sm font-semibold text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {feature.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-white/12 bg-[#0A1222]/85 p-7 backdrop-blur-xl sm:p-9">
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-sky-400">
                      Panel de Agencia incluido
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-white">
                      Control total de tu operación
                    </h3>
                  </div>
                  <Layers className="h-6 w-6 text-sky-400" />
                </div>

                <ul className="mt-6 space-y-4">
                  {[
                    'Cotizaciones del sitio guardadas al instante en la base de datos',
                    'Seguimiento de clientes, proyectos activos y fechas de entrega',
                    'Registro de pagos 50% anticipo / 50% entrega con saldo automático',
                    'Botón de WhatsApp y conversión directa de lead a cliente',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-3 text-sm text-slate-300">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-400">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200"
                  >
                    Abrir Panel de Agencia
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('planes')}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.06]"
                  >
                    Explorar planes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SOLUTIONS GUIDE (NUMBERED EDITORIAL LAYOUT) */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
              Guía de Soluciones
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              ¿Qué tipo de proyecto necesita tu negocio?
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('servicios')}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-sky-400 transition-colors hover:text-sky-300"
          >
            Ver los 6 servicios
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
          {SOLUTIONS_GUIDE.map((item) => (
            <div
              key={item.number}
              className="group grid items-center gap-5 py-8 transition-colors hover:bg-white/[0.02] md:grid-cols-12 md:px-4"
            >
              <div className="flex items-baseline gap-4 md:col-span-4">
                <span className="font-mono text-sm font-semibold text-sky-400 tabular-nums">
                  {item.number}
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400">{item.subtitle}</p>
                </div>
              </div>

              <div className="md:col-span-5">
                <p className="text-sm leading-relaxed text-slate-300">{item.description}</p>
                <p className="mt-1.5 text-xs text-slate-500">{item.examples}</p>
              </div>

              <div className="flex md:col-span-3 md:justify-end">
                <button
                  type="button"
                  onClick={() => onSelectPlan(item.recommendedPlan, 'cotizador')}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 bg-white/[0.03] px-4 py-2 text-xs font-semibold text-slate-200 transition-all group-hover:border-sky-400/50 group-hover:bg-sky-500/10 group-hover:text-white"
                >
                  Cotizar esta solución
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURED PORTFOLIO */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
              Casos Destacados
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Trabajo reciente orientado a resultados.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('proyectos')}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-sky-400 transition-colors hover:text-sky-300"
          >
            Explorar los 6 proyectos
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {featuredProjects.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => onNavigate('proyectos')}
              className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0B1220] text-left transition-all hover:border-sky-400/40"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0F172A]">
                {project.imageUrl ? (
                  <img
                    src={project.imageUrl}
                    alt={project.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#0E1B33] via-[#0A1324] to-[#05080F] p-6">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-slate-600" />
                      <span className="h-2 w-2 rounded-full bg-slate-600" />
                      <span className="h-2 w-2 rounded-full bg-sky-400/70" />
                    </div>
                    <div className="space-y-2.5">
                      <div className="h-2.5 w-2/3 rounded bg-sky-400/30" />
                      <div className="h-2 w-1/2 rounded bg-white/10" />
                      <div className="mt-4 grid grid-cols-3 gap-2">
                        <div className="h-14 rounded-lg border border-white/10 bg-white/[0.04]" />
                        <div className="h-14 rounded-lg border border-sky-400/25 bg-sky-500/10" />
                        <div className="h-14 rounded-lg border border-white/10 bg-white/[0.04]" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-medium text-slate-400">
                  {project.category} · <span className="font-mono tabular-nums">{project.year}</span>
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-white group-hover:text-sky-300">
                  {project.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">
                  {project.summary}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-mono text-sky-400 tabular-nums">
                  <span>{project.highlightMetric}</span>
                  <span className="text-slate-400">{project.secondaryMetric}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* PROCESS PREVIEW WITH BACKGROUND IMAGE */}
      <section className="relative mt-16 overflow-hidden py-24 sm:py-28">
        <img
          src={BACKGROUND_IMAGES.process}
          alt="Espacio de trabajo de ingeniería Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F] via-[#05080F]/75 to-[#05080F]" />

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
                Metodología Clara
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                De idea a lanzamiento en 4 etapas.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('proceso')}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-sky-400 hover:text-sky-300"
            >
              Ver proceso detallado
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((step) => (
              <div
                key={step.number}
                className="flex flex-col rounded-2xl border border-white/12 bg-[#0A1120]/80 p-6 backdrop-blur-md"
              >
                <div className="flex items-center justify-between text-xs font-mono text-sky-400 tabular-nums">
                  <span>{step.number}</span>
                  <span className="text-slate-400">{step.days}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-300">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ PREVIEW */}
      <section className="mx-auto max-w-4xl px-5 py-20 sm:px-8">
        <div className="text-center">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Preguntas Frecuentes
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Todo claro antes de empezar.
          </h2>
        </div>

        <div className="mt-10 divide-y divide-white/10 border-y border-white/10">
          {previewFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="font-display text-base font-medium text-white">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-sky-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm leading-relaxed text-slate-400">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => onNavigate('faq')}
            className="text-sm font-medium text-sky-400 hover:text-sky-300"
          >
            Ver todas las preguntas →
          </button>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-[#0B1324] px-6 py-16 text-center sm:px-12 sm:py-20">
          <img
            src={BACKGROUND_IMAGES.vision}
            alt="Fondo Appex Studio"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05080F]/90 via-[#071022]/75 to-[#05080F]/85" />
          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              ¿Listo para renovar tu presencia digital?
            </h2>
            <p className="mt-4 text-base text-slate-300">
              Calcula un estimado al instante o cuéntanos tu idea y te respondemos en
              menos de 24 horas hábiles.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('cotizador')}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-sky-500 px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-sky-400"
              >
                Abrir Cotizador en Vivo
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('get-started')}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/20 bg-white/[0.05] px-6 py-3.5 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.1]"
              >
                Iniciar proyecto ahora
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
