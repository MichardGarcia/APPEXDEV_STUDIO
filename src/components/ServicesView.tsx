import {
  ArrowRight,
  Database,
  Gauge,
  Globe,
  Layers,
  Smartphone,
  Sparkles,
  Check,
} from 'lucide-react';
import { BACKGROUND_IMAGES, SERVICES } from '../data/agencyData.ts';
import type { PageRoute, ServiceItem } from '../types.ts';

interface ServicesViewProps {
  onNavigate: (route: PageRoute) => void;
}

const ICONS: Record<ServiceItem['icon'], typeof Globe> = {
  globe: Globe,
  smartphone: Smartphone,
  database: Database,
  sparkles: Sparkles,
  layers: Layers,
  gauge: Gauge,
};

export function ServicesView({ onNavigate }: ServicesViewProps) {
  return (
    <div className="relative">
      {/* Header Banner with Background Image */}
      <section className="relative overflow-hidden pt-32 pb-20">
        <img
          src={BACKGROUND_IMAGES.process}
          alt="Servicios digitales Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/80 via-[#05080F]/75 to-[#05080F]" />
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Servicios Especializados
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Ingeniería y diseño para cada etapa de tu crecimiento digital.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300">
            Desde landing pages de alta conversión hasta plataformas administrativas con
            base de datos PostgreSQL en tiempo real y autenticación segura.
          </p>
        </div>
      </section>

      {/* Asymmetric Bento Grid */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service) => {
            const Icon = ICONS[service.icon];
            return (
              <div
                key={service.id}
                className={`group flex flex-col rounded-2xl border p-7 transition-all hover:border-sky-400/40 ${
                  service.featured
                    ? 'border-sky-500/25 bg-gradient-to-b from-[#0D1A30] to-[#09101E]'
                    : 'border-white/10 bg-[#0B1220]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/12 text-sky-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                    {service.number}
                  </span>
                </div>

                <h2 className="mt-6 font-display text-xl font-semibold text-white">
                  {service.title}
                </h2>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-300">
                  {service.shortDesc}
                </p>

                <ul className="mt-6 space-y-2 border-t border-white/10 pt-5">
                  {service.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-xs text-slate-300"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/12 bg-[#0B1324] p-8 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">
              ¿Combinamos varios servicios en un solo plan?
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Usa el cotizador interactivo para armar tu presupuesto exacto en segundos.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('cotizador')}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-sky-500 px-5 py-3 text-sm font-semibold text-white hover:bg-sky-400"
            >
              Cotizar ahora
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('planes')}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-white/[0.06]"
            >
              Comparar planes
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
