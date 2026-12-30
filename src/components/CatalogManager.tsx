import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ImagePlus,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import type {
  AddonDefinition,
  PlanDefinition,
  PortfolioProject,
} from '../types.ts';
import { ConfirmDialog, Dialog } from './ui/Dialog.tsx';

interface CatalogManagerProps {
  mode: 'portafolio' | 'planes';
  portfolioProjects: PortfolioProject[];
  plans: PlanDefinition[];
  addons: AddonDefinition[];
  onCatalogUpdated: () => Promise<void>;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

const CATEGORIES: PortfolioProject['category'][] = [
  'E-Commerce',
  'Sitio Corporativo',
  'Landing Page',
  'Plataforma & Cloud',
];

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido.'));
      img.onload = () => {
        const maxWidth = 1200;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CatalogManager({
  mode,
  portfolioProjects,
  plans,
  addons,
  onCatalogUpdated,
  onError,
  onSuccess,
}: CatalogManagerProps) {
  // Portfolio state
  const [projDialogOpen, setProjDialogOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<PortfolioProject | null>(null);
  const [projSaving, setProjSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [projForm, setProjForm] = useState({
    title: '',
    client: '',
    category: 'Sitio Corporativo' as PortfolioProject['category'],
    year: String(new Date().getFullYear()),
    highlightMetric: '',
    secondaryMetric: '',
    imageUrl: '',
    mockupType: '' as '' | 'saas' | 'metrics' | 'editorial',
    summary: '',
    challenge: '',
    solution: '',
    stackText: '',
    resultsText: '',
    sortOrder: 10,
  });

  // Plan state
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanDefinition | null>(null);
  const [planSaving, setPlanSaving] = useState(false);
  const [planForm, setPlanForm] = useState({
    name: '',
    tagline: '',
    projectPrice: 60,
    monthlyPrice: 12,
    featured: false,
    deliveryDays: '10 – 15 días',
    supportDays: '15 días de soporte incluido',
    idealFor: '',
    featuresText: '',
    sortOrder: 10,
  });

  // Add-on state
  const [addonDialogOpen, setAddonDialogOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<AddonDefinition | null>(null);
  const [addonSaving, setAddonSaving] = useState(false);
  const [addonForm, setAddonForm] = useState({
    name: '',
    description: '',
    price: 15,
    sortOrder: 10,
  });

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'portfolio' | 'plan' | 'addon';
    id: number;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openNewProject = () => {
    setEditingProj(null);
    setProjForm({
      title: '',
      client: '',
      category: 'Sitio Corporativo',
      year: String(new Date().getFullYear()),
      highlightMetric: '',
      secondaryMetric: '',
      imageUrl: '',
      mockupType: '',
      summary: '',
      challenge: '',
      solution: '',
      stackText: 'React\nTypeScript\nTailwind CSS',
      resultsText: '',
      sortOrder: portfolioProjects.length + 1,
    });
    setProjDialogOpen(true);
  };

  const openEditProject = (p: PortfolioProject) => {
    setEditingProj(p);
    setProjForm({
      title: p.title,
      client: p.client,
      category: p.category,
      year: p.year,
      highlightMetric: p.highlightMetric,
      secondaryMetric: p.secondaryMetric,
      imageUrl: p.imageUrl ?? '',
      mockupType: p.mockupType ?? '',
      summary: p.summary,
      challenge: p.challenge,
      solution: p.solution,
      stackText: p.stack.join('\n'),
      resultsText: p.results.join('\n'),
      sortOrder: p.sortOrder ?? 10,
    });
    setProjDialogOpen(true);
  };

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    onError('');
    try {
      const dataUrl = await compressImageFile(file);
      setProjForm((prev) => ({ ...prev, imageUrl: dataUrl, mockupType: '' }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al procesar imagen.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const saveProject = async (e: FormEvent) => {
    e.preventDefault();
    setProjSaving(true);
    onError('');
    try {
      const payload = {
        title: projForm.title,
        client: projForm.client,
        category: projForm.category,
        year: projForm.year,
        highlightMetric: projForm.highlightMetric,
        secondaryMetric: projForm.secondaryMetric,
        imageUrl: projForm.imageUrl,
        mockupType: projForm.mockupType,
        summary: projForm.summary,
        challenge: projForm.challenge,
        solution: projForm.solution,
        stack: projForm.stackText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        results: projForm.resultsText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        sortOrder: Number(projForm.sortOrder),
      };

      const isEdit = Boolean(editingProj?.dbId);
      const url = isEdit
        ? `/api/admin/portfolio/${editingProj!.dbId}`
        : '/api/admin/portfolio';
      const res = await authFetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo guardar el proyecto.');
      setProjDialogOpen(false);
      await onCatalogUpdated();
      onSuccess(
        isEdit
          ? 'Proyecto e imagen actualizados en la web.'
          : 'Nuevo proyecto agregado al portafolio.',
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al guardar proyecto.');
    } finally {
      setProjSaving(false);
    }
  };

  const openNewPlan = () => {
    setEditingPlan(null);
    setPlanForm({
      name: '',
      tagline: '',
      projectPrice: 120,
      monthlyPrice: 24,
      featured: false,
      deliveryDays: '10 – 15 días',
      supportDays: '30 días de soporte incluido',
      idealFor: '',
      featuresText: 'Diseño ultra adaptativo (Mobile First)\nOptimización de velocidad y SEO',
      sortOrder: plans.length + 1,
    });
    setPlanDialogOpen(true);
  };

  const openEditPlan = (plan: PlanDefinition) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name,
      tagline: plan.tagline,
      projectPrice: plan.projectPrice,
      monthlyPrice: plan.monthlyPrice,
      featured: Boolean(plan.featured),
      deliveryDays: plan.deliveryDays,
      supportDays: plan.supportDays,
      idealFor: plan.idealFor,
      featuresText: plan.features.join('\n'),
      sortOrder: plan.sortOrder ?? 10,
    });
    setPlanDialogOpen(true);
  };

  const savePlan = async (e: FormEvent) => {
    e.preventDefault();
    setPlanSaving(true);
    onError('');
    try {
      const payload = {
        name: planForm.name,
        tagline: planForm.tagline,
        projectPrice: Number(planForm.projectPrice),
        monthlyPrice: Number(planForm.monthlyPrice),
        featured: planForm.featured,
        deliveryDays: planForm.deliveryDays,
        supportDays: planForm.supportDays,
        idealFor: planForm.idealFor,
        features: planForm.featuresText
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        sortOrder: Number(planForm.sortOrder),
      };

      const isEdit = Boolean(editingPlan?.dbId);
      const url = isEdit ? `/api/admin/plans/${editingPlan!.dbId}` : '/api/admin/plans';
      const res = await authFetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo guardar el plan.');
      setPlanDialogOpen(false);
      await onCatalogUpdated();
      onSuccess(
        isEdit
          ? 'Plan y precios actualizados en vivo en Planes y Cotizador.'
          : 'Nuevo plan creado y publicado.',
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al guardar plan.');
    } finally {
      setPlanSaving(false);
    }
  };

  const openNewAddon = () => {
    setEditingAddon(null);
    setAddonForm({ name: '', description: '', price: 20, sortOrder: addons.length + 1 });
    setAddonDialogOpen(true);
  };

  const openEditAddon = (addon: AddonDefinition) => {
    setEditingAddon(addon);
    setAddonForm({
      name: addon.name,
      description: addon.description,
      price: addon.price,
      sortOrder: addon.sortOrder ?? 10,
    });
    setAddonDialogOpen(true);
  };

  const saveAddon = async (e: FormEvent) => {
    e.preventDefault();
    setAddonSaving(true);
    onError('');
    try {
      const payload = {
        name: addonForm.name,
        description: addonForm.description,
        price: Number(addonForm.price),
        sortOrder: Number(addonForm.sortOrder),
      };
      const isEdit = Boolean(editingAddon?.dbId);
      const url = isEdit
        ? `/api/admin/addons/${editingAddon!.dbId}`
        : '/api/admin/addons';
      const res = await authFetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo guardar el complemento.');
      setAddonDialogOpen(false);
      await onCatalogUpdated();
      onSuccess(
        isEdit ? 'Complemento actualizado en vivo.' : 'Nuevo complemento agregado.',
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al guardar complemento.');
    } finally {
      setAddonSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    onError('');
    try {
      const routeMap = {
        portfolio: `/api/admin/portfolio/${deleteTarget.id}`,
        plan: `/api/admin/plans/${deleteTarget.id}`,
        addon: `/api/admin/addons/${deleteTarget.id}`,
      };
      const res = await authFetch(routeMap[deleteTarget.kind], { method: 'DELETE' });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo eliminar.');
      setDeleteTarget(null);
      await onCatalogUpdated();
      onSuccess('Elemento eliminado correctamente.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error al eliminar.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mt-6 space-y-8">
      {mode === 'portafolio' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B1220] p-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Proyectos públicos e imágenes
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Sube imágenes desde tu equipo o pega una URL. Los cambios se reflejan al
                instante en Inicio y Portafolio.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewProject}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-400"
            >
              <Plus className="h-4 w-4" />
              Agregar proyecto
            </button>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {portfolioProjects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0B1220]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0F172A]">
                  {project.imageUrl ? (
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-500">
                      <ImagePlus className="h-7 w-7" />
                      <span className="text-xs">
                        {project.mockupType ? `Vista mockup: ${project.mockupType}` : 'Sin imagen'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs text-slate-400">
                    {project.category} · <span className="font-mono">{project.year}</span>
                  </p>
                  <h3 className="mt-1 font-display text-base font-semibold text-white">
                    {project.title}
                  </h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-400">
                    {project.summary}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="font-mono text-xs text-sky-400">
                      {project.highlightMetric || '—'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProject(project)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar / Foto
                      </button>
                      {project.dbId && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              kind: 'portfolio',
                              id: project.dbId!,
                              label: project.title,
                            })
                          }
                          className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {mode === 'planes' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B1220] p-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Planes de desarrollo y precios
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Cualquier ajuste de precio, nombre o beneficio actualiza al instante las
                páginas de Planes, Cotizador en Vivo e Iniciar Proyecto.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewPlan}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-400"
            >
              <Plus className="h-4 w-4" />
              Nuevo plan
            </button>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-6 ${
                  plan.featured
                    ? 'border-sky-400/50 bg-gradient-to-b from-[#0E1E38] to-[#091120]'
                    : 'border-white/10 bg-[#0B1220]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {plan.name}
                    </h3>
                    {plan.featured && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-sky-400">
                        <Star className="h-3 w-3" /> Destacado
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditPlan(plan)}
                      className="rounded-lg border border-white/12 p-1.5 text-slate-200 hover:border-sky-400/50 hover:text-white"
                      title="Editar plan"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {plan.dbId && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            kind: 'plan',
                            id: plan.dbId!,
                            label: plan.name,
                          })
                        }
                        className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-400"
                        title="Eliminar plan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-400">
                  {plan.tagline}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#070C17] p-3">
                  <div>
                    <p className="text-[11px] text-slate-400">Por proyecto</p>
                    <p className="font-mono text-xl font-bold text-white tabular-nums">
                      ${plan.projectPrice}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Mensual</p>
                    <p className="font-mono text-xl font-bold text-sky-400 tabular-nums">
                      ${plan.monthlyPrice}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  {plan.deliveryDays} · {plan.features.length} características
                </p>
              </div>
            ))}
          </div>

          {/* Add-ons section */}
          <div className="space-y-4 border-t border-white/10 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Complementos del cotizador
                </h2>
                <p className="text-xs text-slate-400">
                  Ajusta los precios de los extras opcionales.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewAddon}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white hover:bg-white/[0.08]"
              >
                <Plus className="h-4 w-4" />
                Agregar complemento
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {addons.map((addon) => (
                <div
                  key={addon.id}
                  className="flex flex-col rounded-xl border border-white/10 bg-[#0B1220] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-white">
                      {addon.name}
                    </h3>
                    <span className="shrink-0 font-mono text-sm font-bold text-sky-400 tabular-nums">
                      +${addon.price}
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-400">
                    {addon.description}
                  </p>
                  <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditAddon(addon)}
                      className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:border-sky-400/50 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {addon.dbId && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            kind: 'addon',
                            id: addon.dbId!,
                            label: addon.name,
                          })
                        }
                        className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Portfolio Edit/Create Dialog */}
      <Dialog
        open={projDialogOpen}
        onClose={() => setProjDialogOpen(false)}
        title={editingProj ? 'Editar proyecto e imagen' : 'Nuevo proyecto del portafolio'}
        description="Sube una imagen optimizada desde tu dispositivo o pega un enlace directo."
        size="lg"
      >
        <form onSubmit={saveProject} className="space-y-5">
          {/* Image uploader + preview */}
          <div className="grid gap-4 rounded-xl border border-white/10 bg-[#080E1A] p-4 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <div className="flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#05080F]">
                {projForm.imageUrl ? (
                  <img
                    src={projForm.imageUrl}
                    alt="Vista previa"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-slate-500">
                    <ImagePlus className="h-6 w-6" />
                    <span className="text-xs">Vista previa</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col justify-center gap-3 sm:col-span-7">
              <div className="flex flex-wrap gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingImg ? 'Procesando...' : 'Subir imagen desde equipo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => void handleImageFile(e)}
                  />
                </label>
                {projForm.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setProjForm((p) => ({ ...p, imageUrl: '' }))}
                    className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-300 hover:text-white"
                  >
                    Quitar imagen
                  </button>
                )}
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  O pega una URL de imagen (https://...)
                </label>
                <input
                  type="text"
                  value={projForm.imageUrl.startsWith('data:') ? '' : projForm.imageUrl}
                  onChange={(e) =>
                    setProjForm((p) => ({ ...p, imageUrl: e.target.value, mockupType: '' }))
                  }
                  placeholder={
                    projForm.imageUrl.startsWith('data:')
                      ? 'Imagen subida desde tu dispositivo'
                      : 'https://ejemplo.com/mi-proyecto.jpg'
                  }
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nombre del proyecto *
              </label>
              <input
                required
                value={projForm.title}
                onChange={(e) => setProjForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Cliente / Rubro
              </label>
              <input
                value={projForm.client}
                onChange={(e) => setProjForm((p) => ({ ...p, client: e.target.value }))}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Categoría</label>
              <select
                value={projForm.category}
                onChange={(e) =>
                  setProjForm((p) => ({
                    ...p,
                    category: e.target.value as PortfolioProject['category'],
                  }))
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Año</label>
                <input
                  value={projForm.year}
                  onChange={(e) => setProjForm((p) => ({ ...p, year: e.target.value }))}
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 font-mono text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Orden</label>
                <input
                  type="number"
                  min={0}
                  value={projForm.sortOrder}
                  onChange={(e) =>
                    setProjForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 font-mono text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Métrica destacada
              </label>
              <input
                value={projForm.highlightMetric}
                onChange={(e) =>
                  setProjForm((p) => ({ ...p, highlightMetric: e.target.value }))
                }
                placeholder="Ej. +65% Ventas"
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Métrica secundaria
              </label>
              <input
                value={projForm.secondaryMetric}
                onChange={(e) =>
                  setProjForm((p) => ({ ...p, secondaryMetric: e.target.value }))
                }
                placeholder="Ej. 0.7s Carga"
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Resumen</label>
            <textarea
              rows={2}
              value={projForm.summary}
              onChange={(e) => setProjForm((p) => ({ ...p, summary: e.target.value }))}
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">El reto</label>
              <textarea
                rows={2}
                value={projForm.challenge}
                onChange={(e) => setProjForm((p) => ({ ...p, challenge: e.target.value }))}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Solución</label>
              <textarea
                rows={2}
                value={projForm.solution}
                onChange={(e) => setProjForm((p) => ({ ...p, solution: e.target.value }))}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Tecnologías (una por línea)
              </label>
              <textarea
                rows={3}
                value={projForm.stackText}
                onChange={(e) => setProjForm((p) => ({ ...p, stackText: e.target.value }))}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Resultados clave (uno por línea)
              </label>
              <textarea
                rows={3}
                value={projForm.resultsText}
                onChange={(e) => setProjForm((p) => ({ ...p, resultsText: e.target.value }))}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setProjDialogOpen(false)}
              className="rounded-lg border border-white/12 px-4 py-2 text-sm text-slate-300 hover:bg-white/[0.06]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={projSaving || uploadingImg}
              className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
            >
              {projSaving ? 'Guardando...' : 'Guardar proyecto'}
            </button>
          </div>
        </form>
      </Dialog>

      {/* Plan Edit/Create Dialog */}
      <Dialog
        open={planDialogOpen}
        onClose={() => setPlanDialogOpen(false)}
        title={editingPlan ? `Editar plan: ${editingPlan.name}` : 'Nuevo plan'}
        size="md"
      >
        <form onSubmit={savePlan} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nombre del plan *
              </label>
              <input
                required
                value={planForm.name}
                onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Orden</label>
              <input
                type="number"
                min={0}
                value={planForm.sortOrder}
                onChange={(e) =>
                  setPlanForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 font-mono text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Precio por proyecto (USD) *
              </label>
              <input
                required
                type="number"
                min={0}
                value={planForm.projectPrice}
                onChange={(e) =>
                  setPlanForm((p) => ({ ...p, projectPrice: Number(e.target.value) }))
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 font-mono text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Precio mensual (USD) *
              </label>
              <input
                required
                type="number"
                min={0}
                value={planForm.monthlyPrice}
                onChange={(e) =>
                  setPlanForm((p) => ({ ...p, monthlyPrice: Number(e.target.value) }))
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 font-mono text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Tiempo de entrega
              </label>
              <input
                value={planForm.deliveryDays}
                onChange={(e) =>
                  setPlanForm((p) => ({ ...p, deliveryDays: e.target.value }))
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Soporte</label>
              <input
                value={planForm.supportDays}
                onChange={(e) =>
                  setPlanForm((p) => ({ ...p, supportDays: e.target.value }))
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Descripción corta
            </label>
            <input
              value={planForm.tagline}
              onChange={(e) => setPlanForm((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Características incluidas (una por línea)
            </label>
            <textarea
              rows={5}
              value={planForm.featuresText}
              onChange={(e) =>
                setPlanForm((p) => ({ ...p, featuresText: e.target.value }))
              }
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-xs leading-relaxed text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={planForm.featured}
              onChange={(e) =>
                setPlanForm((p) => ({ ...p, featured: e.target.checked }))
              }
              className="accent-sky-500"
            />
            Marcar como plan destacado ("Más elegido")
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPlanDialogOpen(false)}
              className="rounded-lg border border-white/12 px-4 py-2 text-sm text-slate-300 hover:bg-white/[0.06]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={planSaving}
              className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
            >
              {planSaving ? 'Guardando...' : 'Guardar plan'}
            </button>
          </div>
        </form>
      </Dialog>

      {/* Add-on Edit/Create Dialog */}
      <Dialog
        open={addonDialogOpen}
        onClose={() => setAddonDialogOpen(false)}
        title={editingAddon ? 'Editar complemento' : 'Nuevo complemento'}
        size="sm"
      >
        <form onSubmit={saveAddon} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Nombre *</label>
            <input
              required
              value={addonForm.name}
              onChange={(e) => setAddonForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Precio adicional (USD) *
            </label>
            <input
              required
              type="number"
              min={0}
              value={addonForm.price}
              onChange={(e) =>
                setAddonForm((p) => ({ ...p, price: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 font-mono text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Descripción
            </label>
            <textarea
              rows={2}
              value={addonForm.description}
              onChange={(e) =>
                setAddonForm((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAddonDialogOpen(false)}
              className="rounded-lg border border-white/12 px-4 py-2 text-sm text-slate-300 hover:bg-white/[0.06]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={addonSaving}
              className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
            >
              {addonSaving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Confirmar eliminación"
        description={`¿Eliminar "${deleteTarget?.label ?? ''}" del catálogo público?`}
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        destructive
        loading={deleting}
      />
    </div>
  );
}
