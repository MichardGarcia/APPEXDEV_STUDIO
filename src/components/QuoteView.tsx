import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Zap,
} from 'lucide-react';
import {
  BACKGROUND_IMAGES,
  buildWhatsAppUrl,
} from '../data/agencyData.ts';
import type { AddonDefinition, PlanDefinition, PlanId } from '../types.ts';
import { Dialog } from './ui/Dialog.tsx';

interface QuoteViewProps {
  plans: PlanDefinition[];
  addons: AddonDefinition[];
  initialPlanId: PlanId;
}

export function QuoteView({ plans, addons, initialPlanId }: QuoteViewProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>(initialPlanId);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [isExpress, setIsExpress] = useState(false);

  // Comfortable send-quote dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedQuote, setSubmittedQuote] = useState<{
    leadId: number;
    summaryText: string;
    total: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? plans[1] ?? plans[0]!,
    [plans, selectedPlanId],
  );

  const addonObjects = useMemo(
    () => addons.filter((a) => selectedAddons.includes(a.id)),
    [addons, selectedAddons],
  );

  const subtotal = useMemo(
    () => selectedPlan.projectPrice + addonObjects.reduce((s, a) => s + a.price, 0),
    [selectedPlan, addonObjects],
  );

  const expressFee = isExpress ? Math.round(subtotal * 0.25) : 0;
  const total = subtotal + expressFee;
  const anticipo = Math.round(total / 2);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const buildSummaryText = (clientName?: string) => {
    const lines = [
      `Hola Appex Studio, quiero confirmar esta cotización:`,
      clientName ? `• Nombre: ${clientName}` : null,
      `• Plan base: ${selectedPlan.name} ($${selectedPlan.projectPrice})`,
      addonObjects.length
        ? `• Complementos: ${addonObjects.map((a) => `${a.name} (+$${a.price})`).join(', ')}`
        : `• Complementos: Ninguno`,
      `• Entrega: ${isExpress ? `Express / Prioritaria (+$${expressFee})` : `Estándar (${selectedPlan.deliveryDays})`}`,
      `• Total estimado: $${total} (Anticipo 50%: $${anticipo})`,
    ];
    return lines.filter(Boolean).join('\n');
  };

  const handleSubmitQuote = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'cotizador',
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          company: company.trim(),
          planName: selectedPlan.name,
          addons: addonObjects.map((a) => a.name).join(', '),
          isExpress,
          estimatedTotal: total,
          timeline: isExpress ? 'Express / Prioritaria (5–7 días)' : `Estándar (${selectedPlan.deliveryDays})`,
          details: details.trim(),
        }),
      });

      const data = (await response.json()) as { error?: string; lead?: { id: number } };
      if (!response.ok) {
        throw new Error(data.error ?? 'No se pudo enviar la cotización.');
      }

      setSubmittedQuote({
        leadId: data.lead?.id ?? 0,
        summaryText: buildSummaryText(name.trim()),
        total,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Ocurrió un error al guardar tu cotización.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    const text = submittedQuote?.summaryText ?? buildSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const openQuoteDialog = () => {
    setErrorMsg('');
    setSubmittedQuote(null);
    setDialogOpen(true);
  };

  return (
    <div className="relative">
      <section className="relative overflow-hidden pt-32 pb-12">
        <img
          src={BACKGROUND_IMAGES.process}
          alt="Cotizador interactivo Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/82 via-[#05080F]/76 to-[#05080F]" />
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Cotizador en Vivo
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Calcula tu proyecto en tiempo real.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Selecciona tu plan, agrega complementos y define la prioridad de entrega. Tu
            solicitud llega directamente a nuestro panel para responderte con una
            propuesta formal.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Configuration panel */}
          <div className="space-y-8 lg:col-span-8">
            {/* Step 1: Plan */}
            <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:p-8">
              <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-4">
                <h2 className="font-display text-xl font-semibold text-white">
                  1. Elige tu plan base
                </h2>
                <span className="font-mono text-xs text-slate-400">Obligatorio</span>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {plans.map((plan) => {
                  const active = selectedPlanId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`flex flex-col rounded-xl border p-5 text-left transition-all ${
                        active
                          ? 'border-sky-400 bg-sky-500/12 shadow-lg shadow-sky-950/30'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-semibold text-white">
                          {plan.name}
                        </span>
                        {active && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-500 text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <span className="mt-3 font-mono text-2xl font-bold text-white tabular-nums">
                        ${plan.projectPrice}
                      </span>
                      <span className="mt-2 text-xs leading-relaxed text-slate-400">
                        {plan.deliveryDays}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Add-ons */}
            <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:p-8">
              <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-4">
                <h2 className="font-display text-xl font-semibold text-white">
                  2. Complementos opcionales
                </h2>
                <span className="font-mono text-xs text-slate-400">
                  {selectedAddons.length} seleccionados
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {addons.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                        checked
                          ? 'border-sky-400/70 bg-sky-500/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          checked
                            ? 'border-sky-400 bg-sky-500 text-white'
                            : 'border-white/25 bg-transparent'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-white">
                            {addon.name}
                          </span>
                          <span className="shrink-0 font-mono text-xs font-semibold text-sky-400 tabular-nums">
                            +${addon.price}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {addon.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Delivery speed */}
            <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:p-8">
              <div className="border-b border-white/10 pb-4">
                <h2 className="font-display text-xl font-semibold text-white">
                  3. Prioridad de entrega
                </h2>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIsExpress(false)}
                  className={`rounded-xl border p-5 text-left transition-all ${
                    !isExpress
                      ? 'border-sky-400 bg-sky-500/10'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                  }`}
                >
                  <p className="font-display text-base font-semibold text-white">
                    Estándar
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {selectedPlan.deliveryDays} hábiles · Sin recargo
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setIsExpress(true)}
                  className={`rounded-xl border p-5 text-left transition-all ${
                    isExpress
                      ? 'border-amber-400/80 bg-amber-500/10'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-white">
                      <Zap className="h-4 w-4 text-amber-400" />
                      Express / Prioritaria
                    </span>
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums">
                      +25%
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Entrega acelerada en 5–7 días con prioridad de agenda
                  </p>
                </button>
              </div>
            </div>
          </div>

          {/* Sticky Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-sky-400/35 bg-[#0A1324] p-6 sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                Resumen estimado
              </p>

              <div className="mt-5 space-y-3 border-b border-white/10 pb-5 text-sm">
                <div className="flex items-center justify-between text-slate-200">
                  <span>Plan {selectedPlan.name}</span>
                  <span className="font-mono tabular-nums">${selectedPlan.projectPrice}</span>
                </div>

                {addonObjects.map((addon) => (
                  <div key={addon.id} className="flex items-center justify-between text-slate-400">
                    <span className="truncate pr-3">{addon.name}</span>
                    <span className="shrink-0 font-mono tabular-nums">+${addon.price}</span>
                  </div>
                ))}

                {isExpress && (
                  <div className="flex items-center justify-between text-amber-300">
                    <span>Entrega Express (+25%)</span>
                    <span className="font-mono tabular-nums">+${expressFee}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-sm font-medium text-slate-300">Total estimado</span>
                <span className="font-mono text-3xl font-bold text-white tabular-nums">
                  ${total}
                </span>
              </div>
              <p className="mt-1.5 text-right text-xs text-slate-400">
                Anticipo inicial (50%):{' '}
                <span className="font-mono font-medium text-slate-200 tabular-nums">
                  ${anticipo}
                </span>
              </p>

              <div className="mt-7 space-y-2.5">
                <button
                  type="button"
                  onClick={openQuoteDialog}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-400"
                >
                  Enviar y guardar cotización
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href={buildWhatsAppUrl(buildSummaryText())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-emerald-400/40 hover:text-white"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-400" />
                  Consultar por WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Resumen copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar desglose
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Comfortable Send Quote Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={submittedQuote ? '¡Cotización enviada!' : 'Guardar y recibir tu propuesta'}
        description={
          submittedQuote
            ? 'Registramos tu presupuesto en tiempo real. Te contactaremos en menos de 24 horas.'
            : `Plan ${selectedPlan.name} · Total estimado $${total} · Anticipo $${anticipo}`
        }
        size="md"
      >
        {submittedQuote ? (
          <div className="space-y-5">
            <div className="flex items-start gap-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
              <div className="text-sm text-slate-200">
                <p className="font-semibold text-white">
                  Solicitud registrada #{submittedQuote.leadId}
                </p>
                <p className="mt-1 text-slate-300">
                  Ya aparece en el panel de Appex Studio para que nuestro equipo prepare
                  tu propuesta final y fecha exacta de arranque.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#080E1A] p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Resumen de tu solicitud
              </p>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                {submittedQuote.summaryText}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/[0.06]"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copiado' : 'Copiar resumen'}
              </button>
              <a
                href={buildWhatsAppUrl(submittedQuote.summaryText)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                Abrir en WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitQuote} className="space-y-4">
            {errorMsg && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {errorMsg}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Nombre completo *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. María González"
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Correo electrónico *
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maria@tuempresa.com"
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  WhatsApp / Teléfono
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+58 412 000 0000"
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Empresa o marca
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Nombre de tu negocio"
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Cuéntanos brevemente qué necesitas
              </label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Objetivos, referencias visuales o fecha ideal de lanzamiento..."
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="rounded-lg border border-white/12 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/[0.06]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
              >
                {submitting ? 'Guardando...' : 'Confirmar y enviar'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
