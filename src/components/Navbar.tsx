import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ArrowUpRight, LayoutDashboard } from 'lucide-react';
import type { PageRoute } from '../types.ts';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
}

const PRIMARY_LINKS: Array<{ route: PageRoute; label: string }> = [
  { route: 'servicios', label: 'Servicios' },
  { route: 'planes', label: 'Planes' },
  { route: 'proyectos', label: 'Proyectos' },
  { route: 'contacto', label: 'Contacto' },
  { route: 'admin', label: 'Panel' },
];

const MOBILE_EXTRA_LINKS: Array<{ route: PageRoute; label: string }> = [
  { route: 'proceso', label: 'Proceso de Trabajo' },
  { route: 'faq', label: 'Preguntas Frecuentes' },
  { route: 'get-started', label: 'Iniciar Proyecto' },
  { route: 'privacidad', label: 'Política de Privacidad' },
  { route: 'terminos', label: 'Términos de Servicio' },
];

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (route: PageRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled || currentRoute === 'admin'
            ? 'border-b border-white/10 bg-[#05080F]/88 backdrop-blur-xl'
            : 'border-b border-white/[0.05] bg-[#05080F]/45 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('inicio')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-left focus:outline-none"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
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
              <path
                d="M16 7L24 23H20.2L16 14.3L11.8 23H8L16 7Z"
                fill="#38BDF8"
              />
              <path d="M13 19.5H19L16 24.5L13 19.5Z" fill="#E0F2FE" fillOpacity="0.9" />
            </svg>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Appex <span className="text-sky-400">Studio</span>
            </span>
          </button>

          {/* Zone 2: Primary navigation (desktop) */}
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-7 lg:flex"
          >
            {PRIMARY_LINKS.map((item) => {
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`relative shrink-0 whitespace-nowrap py-1.5 text-sm font-medium transition-colors ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-sky-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => handleNav('cotizador')}
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-sky-400 active:scale-[0.98] sm:inline-flex"
            >
              Cotizar web
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-slate-200 transition-colors hover:bg-white/[0.08] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#02040A]/80 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col border-l border-white/10 bg-[#090F1D] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <span className="font-display text-lg font-bold text-white">
                  Appex <span className="text-sky-400">Studio</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Cerrar menú"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/[0.08]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 flex flex-1 flex-col gap-1 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => handleNav('inicio')}
                  className={`rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    currentRoute === 'inicio'
                      ? 'bg-sky-500/15 text-sky-300'
                      : 'text-slate-200 hover:bg-white/[0.05]'
                  }`}
                >
                  Inicio
                </button>
                {PRIMARY_LINKS.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNav(item.route)}
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                      currentRoute === item.route
                        ? 'bg-sky-500/15 text-sky-300'
                        : 'text-slate-200 hover:bg-white/[0.05]'
                    }`}
                  >
                    {item.route === 'admin' && <LayoutDashboard className="h-4 w-4" />}
                    {item.route === 'admin' ? 'Panel de Agencia' : item.label}
                  </button>
                ))}

                <div className="my-3 border-t border-white/10" />
                <p className="px-3.5 pb-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                  Recursos
                </p>
                {MOBILE_EXTRA_LINKS.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNav(item.route)}
                    className={`rounded-lg px-3.5 py-2 text-left text-sm transition-colors ${
                      currentRoute === item.route
                        ? 'bg-sky-500/15 text-sky-300'
                        : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => handleNav('cotizador')}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-400"
                >
                  Cotizar mi web ahora
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
