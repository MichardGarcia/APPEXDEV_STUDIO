import { useState } from 'react';
import { ArrowRight, Check, Minus } from 'lucide-react';
import { BACKGROUND_IMAGES } from '../data/agencyData.ts';
import type { AddonDefinition, PageRoute, PlanDefinition, PlanId } from '../types.ts';

interface PlansViewProps {
  plans: PlanDefinition[];
  addons: AddonDefinition[];
  onSelectPlan: (planId: PlanId, target: 'cotizador' | 'get-started') => void;
  onNavigate: (route: PageRoute) => void;
}

const COMPARISON_ROWS: Array<{
  label: string;
  essential: string | boolean;
  pro: string | boolean;
  enterprise: string | boolean;
}> = [
  { label: 'Páginas / Secciones', essential: 'Hasta 3', pro: 'Hasta 6', enterprise: 'Ilimitadas' },
  { label: 'Diseño adaptativo móvil', essential: true, pro: true, enterprise: true },
  { label: 'Animaciones fluidas UI', essential: 'Esenciales', pro: 'Avanzadas', enterprise: 'A medida' },
  { label: 'Cotizador / WhatsApp', essential: false, pro: true, enterprise: true },
  { label: 'Base de datos en tiempo real', essential: false, pro: false, enterprise: true },
  { label: 'Panel administrativo privado', essential: false, pro: false, enterprise: true },
  { label: 'Indexación SEO', essential: 'Básica', pro: 'Optimizada', enterprise: 'Avanzada' },
  { label: 'Soporte post-entrega', essential: '15 días', pro: '30 días', enterprise: 'Continuo' },
];

export function PlansView({ plans, addons, onSelectPlan, onNavigate }: PlansViewProps) {
  const [billing, setBilling] = useState<'project' | 'monthly'>('project');

  return (
    <div className="relative">
      <section className="relative overflow-hidden pt-32 pb-16">
        <img
          src={BACKGROUND_IMAGES.vision}
          alt="Planes de desarrollo Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/82 via-[#05080F]/72 to-[#05080F]" />
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Planes & Tarifas Transparentes
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Inversión clara, sin costos ocultos.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Elige pago único por proyecto (50% anticipo / 50% entrega) o modalidad
            mensual con mantenimiento continuo incluido.
          </p>

          {/* Billing mode toggle */}
          <div className="mt-8 inline-flex rounded-xl border border-white/12 bg-[#0A1120]/90 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setBilling('project')}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                billing === 'project'
                  ? 'bg-sky-500 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Pago por proyecto
            </button>
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                billing === 'monthly'
                  ? 'bg-sky-500 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Suscripción mensual (-20% OFF)
            </button>
          </div>
        </div>
      </section>

      {/* Plans Grid */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => {
            const price = billing === 'project' ? plan.projectPrice : plan.monthlyPrice;
            const unit = billing === 'project' ? '/ proyecto' : '/ mes';

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border p-7 sm:p-8 ${
                  plan.featured
                    ? 'border-sky-400/60 bg-gradient-to-b from-[#0E1E38] to-[#091120] shadow-xl shadow-sky-950/40'
                    : 'border-white/12 bg-[#0B1220]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-bold text-white">
                    {plan.name}
                  </h2>
                  {plan.featured && (
                    <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                      Más elegido
                    </span>
                  )}
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {plan.tagline}
                </p>

                <div className="mt-7 flex items-baseline gap-2 border-y border-white/10 py-5">
                  <span className="font-mono text-4xl font-bold text-white tabular-nums">
                    ${price}
                  </span>
                  <span className="text-sm text-slate-400">{unit}</span>
                </div>

                <p className="mt-4 text-xs text-slate-400">
                  Entrega estimada: <span className="text-slate-200">{plan.deliveryDays}</span> ·{' '}
                  {plan.supportDays}
                </p>

                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-200">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectPlan(plan.id, 'cotizador')}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
                      plan.featured
                        ? 'bg-sky-500 text-white hover:bg-sky-400'
                        : 'bg-white text-slate-950 hover:bg-slate-200'
                    }`}
                  >
                    Personalizar en cotizador
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPlan(plan.id, 'get-started')}
                    className="w-full rounded-lg border border-white/12 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white"
                  >
                    Iniciar directamente
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add-ons */}
        <div className="mt-20">
          <h3 className="font-display text-2xl font-bold text-white">
            Complementos opcionales
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            Añade funcionalidades puntuales a cualquier plan desde el cotizador en vivo.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {addons.map((addon) => (
              <div
                key={addon.id}
                className="flex flex-col rounded-xl border border-white/10 bg-[#0B1220] p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-display text-sm font-semibold text-white">
                    {addon.name}
                  </h4>
                  <span className="shrink-0 font-mono text-sm font-semibold text-sky-400 tabular-nums">
                    +${addon.price}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {addon.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Comparison Table */}
        <div className="mt-20">
          <h3 className="font-display text-2xl font-bold text-white">
            Comparativa detallada
          </h3>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-[#0B1220]">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-[#080E1B] text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4">Característica</th>
                  <th className="px-6 py-4 text-center">Essential</th>
                  <th className="px-6 py-4 text-center text-sky-400">Pro Corporate</th>
                  <th className="px-6 py-4 text-center">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-4 font-medium text-slate-200">{row.label}</td>
                    {(['essential', 'pro', 'enterprise'] as const).map((col) => {
                      const val = row[col];
                      return (
                        <td key={col} className="px-6 py-4 text-center text-slate-300">
                          {typeof val === 'boolean' ? (
                            val ? (
                              <Check className="mx-auto h-4 w-4 text-sky-400" />
                            ) : (
                              <Minus className="mx-auto h-4 w-4 text-slate-600" />
                            )
                          ) : (
                            <span>{val}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-12 text-center">
          <p className="text-sm text-slate-400">
            ¿Necesitas un desarrollo muy específico o integración externa?{' '}
            <button
              type="button"
              onClick={() => onNavigate('contacto')}
              className="font-medium text-sky-400 hover:text-sky-300"
            >
              Hablemos directamente →
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
