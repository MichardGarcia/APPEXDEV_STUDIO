import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, ExternalLink } from 'lucide-react';
import { BACKGROUND_IMAGES } from '../data/agencyData.ts';
import type { PageRoute, PortfolioProject } from '../types.ts';
import { Dialog } from './ui/Dialog.tsx';

interface ProjectsViewProps {
  portfolioProjects: PortfolioProject[];
  onNavigate: (route: PageRoute) => void;
}

const CATEGORIES = [
  'Todos',
  'E-Commerce',
  'Sitio Corporativo',
  'Landing Page',
  'Plataforma & Cloud',
] as const;

function ProjectMockup({ type }: { type?: PortfolioProject['mockupType'] }) {
  if (type === 'metrics') {
    return (
      <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#0A1628] via-[#0B1424] to-[#050911] p-6">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>Panel · Ingresos</span>
          <span className="text-sky-400">+42%</span>
        </div>
        <div className="flex items-end gap-2 pt-6">
          {[36, 52, 44, 70, 62, 86, 78].map((h, idx) => (
            <div
              key={idx}
              style={{ height: `${h}%` }}
              className={`flex-1 rounded-t-md ${
                idx === 5 ? 'bg-sky-400' : 'bg-sky-500/28'
              }`}
            />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 pt-4">
          <div className="h-2 rounded bg-white/15" />
          <div className="h-2 rounded bg-sky-400/35" />
          <div className="h-2 rounded bg-white/10" />
        </div>
      </div>
    );
  }

  if (type === 'editorial') {
    return (
      <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#101829] via-[#0B111E] to-[#05080F] p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="h-2 w-20 rounded bg-white/40" />
          <div className="flex gap-2">
            <div className="h-2 w-8 rounded bg-white/15" />
            <div className="h-2 w-8 rounded bg-white/15" />
          </div>
        </div>
        <div className="grid grid-cols-12 gap-3 py-4">
          <div className="col-span-7 space-y-2">
            <div className="h-3 w-full rounded bg-white/35" />
            <div className="h-3 w-4/5 rounded bg-sky-400/40" />
            <div className="h-2 w-full rounded bg-white/10" />
          </div>
          <div className="col-span-5 rounded-lg border border-white/10 bg-white/[0.04]" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="h-8 rounded border border-white/10 bg-white/[0.03]" />
          <div className="h-8 rounded border border-white/10 bg-white/[0.03]" />
          <div className="h-8 rounded border border-sky-400/30 bg-sky-500/10" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#0F203D] via-[#0A1324] to-[#05080F] p-6">
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-slate-600" />
        <span className="h-2 w-2 rounded-full bg-slate-600" />
        <span className="h-2 w-2 rounded-full bg-sky-400" />
      </div>
      <div className="space-y-3">
        <div className="h-3 w-3/4 rounded bg-sky-300/45" />
        <div className="h-2 w-1/2 rounded bg-white/15" />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="h-16 rounded-lg border border-sky-400/25 bg-sky-500/12" />
          <div className="h-16 rounded-lg border border-white/10 bg-white/[0.04]" />
        </div>
      </div>
      <div className="h-2.5 w-1/3 rounded bg-sky-400/50" />
    </div>
  );
}

export function ProjectsView({ portfolioProjects, onNavigate }: ProjectsViewProps) {
  const [activeCategory, setActiveCategory] = useState<(typeof CATEGORIES)[number]>('Todos');
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);

  const filtered =
    activeCategory === 'Todos'
      ? portfolioProjects
      : portfolioProjects.filter((p) => p.category === activeCategory);

  return (
    <div className="relative">
      <section className="relative overflow-hidden pt-32 pb-16">
        <img
          src={BACKGROUND_IMAGES.hero}
          alt="Portafolio Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/82 via-[#05080F]/72 to-[#05080F]" />
        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
            Portafolio Seleccionado
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Proyectos construidos con detalle, velocidad y propósito.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300">
            Haz clic en cualquier caso para abrir su detalle completo con reto,
            solución, tecnologías utilizadas y resultados obtenidos.
          </p>

          {/* Filter tabs */}
          <div className="mt-8 flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                  activeCategory === category
                    ? 'bg-sky-500 text-white'
                    : 'border border-white/12 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <motion.button
              layout
              key={project.id}
              type="button"
              onClick={() => setSelectedProject(project)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0B1220] text-left transition-all hover:border-sky-400/45"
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
                  <ProjectMockup type={project.mockupType} />
                )}
              </div>

              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-medium text-slate-400">
                  {project.category} · <span className="font-mono tabular-nums">{project.year}</span>
                </p>
                <h2 className="mt-2 font-display text-xl font-semibold text-white group-hover:text-sky-300">
                  {project.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">{project.client}</p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-300">
                  {project.summary}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                  <span className="font-mono font-semibold text-sky-400 tabular-nums">
                    {project.highlightMetric}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-slate-300 group-hover:text-white">
                    Ver caso
                    <ExternalLink className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Case Study Dialog */}
      <Dialog
        open={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.title ?? ''}
        description={
          selectedProject
            ? `${selectedProject.client} · ${selectedProject.category} · ${selectedProject.year}`
            : ''
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              className="rounded-lg border border-white/12 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/[0.06]"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedProject(null);
                onNavigate('cotizador');
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400"
            >
              Cotizar algo similar
              <ArrowRight className="h-4 w-4" />
            </button>
          </>
        }
      >
        {selectedProject && (
          <div className="space-y-6">
            <div className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0F172A]">
              {selectedProject.imageUrl ? (
                <img
                  src={selectedProject.imageUrl}
                  alt={selectedProject.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ProjectMockup type={selectedProject.mockupType} />
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  El reto
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  {selectedProject.challenge}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Nuestra solución
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  {selectedProject.solution}
                </p>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  Resultados clave
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {selectedProject.results.map((res) => (
                    <li key={res} className="flex items-start gap-2.5 text-sm text-slate-200">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{res}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Tecnologías utilizadas
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {selectedProject.stack.join(' · ')}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#080E1A] p-4">
                  <div>
                    <p className="text-xs text-slate-400">Impacto principal</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-sky-400 tabular-nums">
                      {selectedProject.highlightMetric}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Métrica técnica</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                      {selectedProject.secondaryMetric}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
