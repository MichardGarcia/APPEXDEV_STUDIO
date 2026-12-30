import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Mail,
  MessageCircle,
} from 'lucide-react';
import {
  BACKGROUND_IMAGES,
  buildWhatsAppUrl,
  LEGAL_PRIVACY_SECTIONS,
  LEGAL_TERMS_SECTIONS,
  STUDIO_CONTACT,
} from '../data/agencyData.ts';
import type { AddonDefinition, PageRoute, PlanDefinition, PlanId } from '../types.ts';
import { Dialog } from './ui/Dialog.tsx';

export function ContactView() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successId, setSuccessId] = useState<number | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'contacto',
          name,
          email,
          phone,
          company,
          planName: 'Por definir',
          details,
        }),
      });
      const data = (await res.json()) as { error?: string; lead?: { id: number } };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo enviar el mensaje.');
      setSuccessId(data.lead?.id ?? 0);
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setDetails('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al enviar tu mensaje.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative">
      <section className="relative overflow-hidden pt-32 pb-14">
        <img
          src={BACKGROUND_IMAGES.hero}
          alt="Contacto Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/82 via-[#05080F]/76 to-[#05080F]" />
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Contacto Directo
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Hablemos de tu próximo proyecto.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Escríbenos por correo, WhatsApp o deja tu mensaje aquí. Queda guardado
            directamente en nuestro sistema para darte seguimiento rápido.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <a
              href={`mailto:${STUDIO_CONTACT.email}`}
              className="flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B1220] p-6 transition-colors hover:border-sky-400/40"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                  <Mail className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold text-white">
                  Correo principal
                </h2>
                <p className="mt-1 text-sm text-sky-300">{STUDIO_CONTACT.email}</p>
                <p className="mt-1 text-xs text-slate-500">{STUDIO_CONTACT.altEmail}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </a>

            <a
              href={buildWhatsAppUrl('Hola Appex Studio, quiero conversar sobre mi proyecto web.')}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B1220] p-6 transition-colors hover:border-emerald-400/40"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold text-white">
                  WhatsApp Directo
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Atención ágil para dudas, alcances y seguimiento.
                </p>
                <p className="mt-1 text-xs text-slate-500">{STUDIO_CONTACT.schedule}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </a>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:p-8"
            >
              <h2 className="font-display text-2xl font-bold text-white">
                Envíanos un mensaje
              </h2>
              {errorMsg && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Nombre *
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tu nombre"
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
                    placeholder="nombre@empresa.com"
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
                    Empresa o proyecto
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Opcional"
                    className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  ¿En qué podemos ayudarte? *
                </label>
                <textarea
                  required
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Cuéntanos sobre tu idea, problema actual o meta de tu sitio web..."
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
              >
                {submitting ? 'Enviando...' : 'Enviar mensaje'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      <Dialog
        open={successId !== null}
        onClose={() => setSuccessId(null)}
        title="Mensaje recibido"
        description="Gracias por escribirnos a Appex Studio."
        size="sm"
        footer={
          <button
            type="button"
            onClick={() => setSuccessId(null)}
            className="rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400"
          >
            Entendido
          </button>
        }
      >
        <div className="flex items-start gap-3.5">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
          <p className="text-sm leading-relaxed text-slate-300">
            Tu consulta quedó registrada con el folio{' '}
            <span className="font-mono font-semibold text-white">#{successId}</span>. Te
            responderemos por correo en menos de 24 horas hábiles.
          </p>
        </div>
      </Dialog>
    </div>
  );
}

export function GetStartedView({
  plans,
  addons: availableAddons,
  initialPlanId,
  onNavigate,
}: {
  plans: PlanDefinition[];
  addons: AddonDefinition[];
  initialPlanId: PlanId;
  onNavigate: (route: PageRoute) => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [planId, setPlanId] = useState<PlanId>(initialPlanId);
  const [addons, setAddons] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [sector, setSector] = useState('');
  const [location, setLocation] = useState('');
  const [details, setDetails] = useState('');
  const [accepted, setAccepted] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successId, setSuccessId] = useState<number | null>(null);

  const plan = plans.find((p) => p.id === planId) ?? plans[1] ?? plans[0]!;
  const chosenAddons = availableAddons.filter((a) => addons.includes(a.id));
  const total = plan.projectPrice + chosenAddons.reduce((s, a) => s + a.price, 0);

  const toggleAddon = (id: string) =>
    setAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!accepted) {
      setErrorMsg('Acepta los términos y la política de privacidad para continuar.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'get-started',
          name,
          email,
          phone,
          company,
          sector,
          location,
          planName: plan.name,
          addons: chosenAddons.map((a) => a.name).join(', '),
          isExpress: false,
          estimatedTotal: total,
          timeline: plan.deliveryDays,
          details,
        }),
      });
      const data = (await res.json()) as { error?: string; lead?: { id: number } };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo enviar tu solicitud.');
      setSuccessId(data.lead?.id ?? 0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al registrar tu proyecto.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative">
      <section className="relative overflow-hidden pt-32 pb-12">
        <img
          src={BACKGROUND_IMAGES.vision}
          alt="Iniciar proyecto Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/82 via-[#05080F]/76 to-[#05080F]" />
        <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Onboarding Rápido
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Inicia tu proyecto en dos pasos.
          </h1>
          <div className="mt-6 flex items-center gap-4 text-xs font-medium">
            <span className={step === 1 ? 'text-sky-400' : 'text-slate-400'}>
              01 · Alcance y plan
            </span>
            <span className="text-slate-600">/</span>
            <span className={step === 2 ? 'text-sky-400' : 'text-slate-400'}>
              02 · Datos del cliente
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 pb-24 sm:px-8">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:p-9"
        >
          {step === 1 ? (
            <div className="space-y-8">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Selecciona tu plan
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {plans.map((p) => {
                    const active = p.id === planId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlanId(p.id)}
                        className={`rounded-xl border p-4 text-left transition-all ${
                          active
                            ? 'border-sky-400 bg-sky-500/12'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                        }`}
                      >
                        <p className="font-display text-base font-semibold text-white">
                          {p.name}
                        </p>
                        <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                          ${p.projectPrice}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">{p.deliveryDays}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Módulos adicionales (opcional)
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {availableAddons.map((a) => {
                    const checked = addons.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => toggleAddon(a.id)}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all ${
                          checked
                            ? 'border-sky-400/70 bg-sky-500/10'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 text-sm text-white">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border ${
                              checked ? 'border-sky-400 bg-sky-500' : 'border-white/30'
                            }`}
                          >
                            {checked && <Check className="h-3 w-3 text-white" />}
                          </span>
                          {a.name}
                        </span>
                        <span className="font-mono text-xs text-sky-400 tabular-nums">
                          +${a.price}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
                <div>
                  <p className="text-xs text-slate-400">Estimado actual</p>
                  <p className="font-mono text-2xl font-bold text-white tabular-nums">
                    ${total}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-400"
                >
                  Continuar al paso 2
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    Datos de contacto
                  </h2>
                  <p className="text-xs text-slate-400">
                    Plan {plan.name} · Estimado ${total}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  ← Cambiar plan
                </button>
              </div>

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
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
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
                    className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    WhatsApp / Teléfono
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Empresa / Marca
                  </label>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Sector o industria
                  </label>
                  <input
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="Ej. E-commerce, Salud, SaaS..."
                    className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Ciudad / País
                  </label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Detalles de tu proyecto
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Describe objetivos, funcionalidades clave o referencias..."
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-400">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-0.5 accent-sky-500"
                />
                <span>
                  Acepto los{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('terminos')}
                    className="text-sky-400 hover:underline"
                  >
                    Términos de Servicio
                  </button>{' '}
                  y la{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('privacidad')}
                    className="text-sky-400 hover:underline"
                  >
                    Política de Privacidad
                  </button>
                  .
                </span>
              </label>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
                >
                  {submitting ? 'Enviando solicitud...' : 'Enviar solicitud de inicio'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </form>
      </section>

      <Dialog
        open={successId !== null}
        onClose={() => {
          setSuccessId(null);
          onNavigate('inicio');
        }}
        title="¡Solicitud registrada!"
        description="Tu brief fue guardado en nuestra base de datos en tiempo real."
        size="sm"
        footer={
          <button
            type="button"
            onClick={() => {
              setSuccessId(null);
              onNavigate('inicio');
            }}
            className="rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400"
          >
            Volver al inicio
          </button>
        }
      >
        <div className="flex items-start gap-3.5">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
          <p className="text-sm leading-relaxed text-slate-300">
            Referencia <span className="font-mono font-semibold text-white">#{successId}</span>.
            Revisaremos tu selección del plan <strong className="text-white">{plan.name}</strong> y
            te escribiremos a <strong className="text-white">{email}</strong> en menos de 24 horas.
          </p>
        </div>
      </Dialog>
    </div>
  );
}

export function LegalView({ type }: { type: 'privacidad' | 'terminos' }) {
  const isPrivacy = type === 'privacidad';
  const sections = isPrivacy ? LEGAL_PRIVACY_SECTIONS : LEGAL_TERMS_SECTIONS;

  return (
    <div className="mx-auto max-w-4xl px-5 pt-32 pb-24 sm:px-8">
      <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
        Documento Legal
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white">
        {isPrivacy ? 'Política de Privacidad' : 'Términos de Servicio'}
      </h1>
      <p className="mt-2 text-sm text-slate-400">
        Última actualización: Agosto de 2026
      </p>

      <div className="mt-10 space-y-6">
        {sections.map((sec) => (
          <section
            key={sec.title}
            className="rounded-2xl border border-white/10 bg-[#0B1220] p-6 sm:p-8"
          >
            <h2 className="font-display text-lg font-semibold text-white">{sec.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
