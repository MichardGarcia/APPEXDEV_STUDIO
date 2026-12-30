import { ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, STUDIO_CONTACT } from '../data/agencyData.ts';
import type { PageRoute } from '../types.ts';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="relative border-t border-white/10 bg-[#04070D]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate('inicio')}
              className="flex items-center gap-2.5 text-left"
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="8" fill="#0EA5E9" fillOpacity="0.16" />
                <rect
                  x="0.5"
                  y="0.5"
                  width="31"
                  height="31"
                  rx="7.5"
                  stroke="#38BDF8"
                  strokeOpacity="0.45"
                />
                <path d="M16 7L24 23H20.2L16 14.3L11.8 23H8L16 7Z" fill="#38BDF8" />
                <path d="M13 19.5H19L16 24.5L13 19.5Z" fill="#E0F2FE" fillOpacity="0.9" />
              </svg>
              <span className="font-display text-xl font-bold tracking-tight text-white">
                Appex <span className="text-sky-400">Studio</span>
              </span>
            </button>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Agencia de desarrollo de software e ingeniería web. Construimos sitios
              modernos, cotizadores interactivos y plataformas en la nube conectadas a
              tu negocio en tiempo real.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`mailto:${STUDIO_CONTACT.email}`}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
              >
                <Mail className="h-3.5 w-3.5 text-sky-400" />
                {STUDIO_CONTACT.email}
              </a>
              <a
                href={buildWhatsAppUrl('Hola Appex Studio, quiero información sobre un proyecto web.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-400/40 hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                WhatsApp
                <ArrowUpRight className="h-3 w-3 text-slate-400" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Navegación
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                {(
                  [
                    ['inicio', 'Inicio'],
                    ['servicios', 'Servicios'],
                    ['planes', 'Planes y Precios'],
                    ['proyectos', 'Portafolio'],
                  ] as const
                ).map(([route, label]) => (
                  <li key={route}>
                    <button
                      type="button"
                      onClick={() => onNavigate(route)}
                      className="transition-colors hover:text-white"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Herramientas
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                {(
                  [
                    ['cotizador', 'Cotizador en Vivo'],
                    ['get-started', 'Iniciar Proyecto'],
                    ['proceso', 'Proceso de Trabajo'],
                    ['faq', 'Preguntas Frecuentes'],
                  ] as const
                ).map(([route, label]) => (
                  <li key={route}>
                    <button
                      type="button"
                      onClick={() => onNavigate(route)}
                      className="transition-colors hover:text-white"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Agencia & Legal
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                {(
                  [
                    ['contacto', 'Contacto Directo'],
                    ['admin', 'Panel de Agencia'],
                    ['privacidad', 'Privacidad'],
                    ['terminos', 'Términos'],
                  ] as const
                ).map(([route, label]) => (
                  <li key={route}>
                    <button
                      type="button"
                      onClick={() => onNavigate(route)}
                      className="transition-colors hover:text-white"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Appex Studio. Todos los derechos reservados.</p>
          <p>{STUDIO_CONTACT.location} · {STUDIO_CONTACT.schedule}</p>
        </div>
      </div>
    </footer>
  );
}
