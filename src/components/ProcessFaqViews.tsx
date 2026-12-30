import { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Search } from 'lucide-react';
import { BACKGROUND_IMAGES, FAQ_ITEMS, PROCESS_STEPS } from '../data/agencyData.ts';
import type { FaqItem, PageRoute } from '../types.ts';

export function ProcessView({ onNavigate }: { onNavigate: (route: PageRoute) => void }) {
  return (
    <div className="relative">
      <section className="relative overflow-hidden pt-32 pb-16">
        <img
          src={BACKGROUND_IMAGES.process}
          alt="Proceso de trabajo Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/80 via-[#05080F]/72 to-[#05080F]" />
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Proceso de Trabajo
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Un método ordenado para lanzar sin sorpresas.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Cada etapa incluye entregables verificables y comunicación directa para que
            sepas exactamente en qué avance se encuentra tu proyecto.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-24 sm:px-8">
        <div className="space-y-6">
          {PROCESS_STEPS.map((step) => (
            <div
              key={step.number}
              className="grid gap-6 rounded-2xl border border-white/10 bg-[#0B1220] p-7 sm:grid-cols-12 sm:p-9"
            >
              <div className="sm:col-span-4">
                <p className="font-mono text-sm font-semibold text-sky-400 tabular-nums">
                  {step.number} · {step.phase}
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-white">
                  {step.title}
                </h2>
                <p className="mt-2 font-mono text-xs text-slate-400 tabular-nums">
                  {step.days}
                </p>
              </div>
              <div className="sm:col-span-8">
                <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                  {step.description}
                </p>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4">
                  {step.deliverables.map((d) => (
                    <span key={d} className="inline-flex items-center gap-2 text-xs text-slate-300">
                      <Check className="h-3.5 w-3.5 text-sky-400" />
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => onNavigate('get-started')}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-6 py-3.5 text-sm font-semibold text-white hover:bg-sky-400"
          >
            Empezar mi proyecto hoy
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}

const FAQ_CATEGORIES: Array<'Todas' | FaqItem['category']> = [
  'Todas',
  'General',
  'Precios & Pagos',
  'Técnico & Entrega',
  'Soporte',
];

export function FaqView({ onNavigate }: { onNavigate: (route: PageRoute) => void }) {
  const [category, setCategory] = useState<'Todas' | FaqItem['category']>('Todas');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0]?.id ?? '');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchCat = category === 'Todas' || item.category === category;
      const matchQuery =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [category, query]);

  return (
    <div className="relative">
      <section className="relative overflow-hidden pt-32 pb-14">
        <img
          src={BACKGROUND_IMAGES.vision}
          alt="Preguntas frecuentes Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/82 via-[#05080F]/76 to-[#05080F]" />
        <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Centro de Ayuda
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Preguntas frecuentes.
          </h1>
          <div className="relative mt-7">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por pagos, tiempos, código o soporte..."
              className="w-full rounded-xl border border-white/15 bg-[#0A1120]/90 py-3 pr-4 pl-11 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {FAQ_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  category === cat
                    ? 'bg-sky-500 text-white'
                    : 'border border-white/12 bg-white/[0.04] text-slate-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 pb-24 sm:px-8">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-10 text-center text-sm text-slate-400">
            No encontramos preguntas con ese filtro. Escríbenos directamente en{' '}
            <button
              type="button"
              onClick={() => onNavigate('contacto')}
              className="text-sky-400 hover:underline"
            >
              Contacto
            </button>
            .
          </div>
        ) : (
          <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#0B1220] px-6">
            {filtered.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? '' : item.id)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  >
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-sky-400">
                        {item.category}
                      </p>
                      <p className="mt-1 font-display text-base font-medium text-white">
                        {item.question}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180 text-sky-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm leading-relaxed text-slate-300">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
