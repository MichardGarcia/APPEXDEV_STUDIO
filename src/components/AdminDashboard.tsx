import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  CreditCard,
  Database,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { BACKGROUND_IMAGES } from '../data/agencyData.ts';
import type {
  AddonDefinition,
  ClientRecord,
  ClientStatus,
  DashboardSummary,
  LeadRecord,
  LeadStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PlanDefinition,
  PortfolioProject,
  ProjectRecord,
  ProjectStatus,
} from '../types.ts';
import { CatalogManager } from './CatalogManager.tsx';
import { ConfirmDialog, Dialog } from './ui/Dialog.tsx';

type AdminTab = 'resumen' | 'leads' | 'clientes' | 'proyectos' | 'pagos' | 'portafolio' | 'planes';

const LEAD_STATUSES: LeadStatus[] = ['Nueva', 'Contactada', 'Convertida', 'Archivada'];
const CLIENT_STATUSES: ClientStatus[] = ['Prospecto', 'Activo', 'En pausa', 'Cerrado'];
const PROJECT_STATUSES: ProjectStatus[] = [
  'Descubrimiento',
  'Diseño UI/UX',
  'Desarrollo',
  'Revisión',
  'Lanzado',
];
const PAYMENT_METHODS: PaymentMethod[] = [
  'Transferencia',
  'PayPal',
  'Binance Pay',
  'Stripe / Tarjeta',
  'Zelle',
];

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

function statusClass(status: string): string {
  switch (status) {
    case 'Pagado':
    case 'Activo':
    case 'Lanzado':
    case 'Convertida':
      return 'text-emerald-400';
    case 'Pendiente':
    case 'En pausa':
    case 'Revisión':
    case 'Contactada':
      return 'text-amber-400';
    case 'Nueva':
    case 'Desarrollo':
    case 'Diseño UI/UX':
    case 'Descubrimiento':
    case 'Prospecto':
      return 'text-sky-400';
    default:
      return 'text-slate-400';
  }
}

function toWaUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

interface AdminDashboardProps {
  portfolioProjects: PortfolioProject[];
  plans: PlanDefinition[];
  addons: AddonDefinition[];
  onCatalogUpdated: () => Promise<void>;
}

export function AdminDashboard({
  portfolioProjects,
  plans,
  addons,
  onCatalogUpdated,
}: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('resumen');
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Data state
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  // Filters
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState('Todas');
  const [clientSearch, setClientSearch] = useState('');
  const [clientStatusFilter, setClientStatusFilter] = useState('Todos');
  const [projectStatusFilter, setProjectStatusFilter] = useState('Todos');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('Todos');

  // Dialogs
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [convertingLeadId, setConvertingLeadId] = useState<number | null>(null);

  const [clientDialogOpen, setClientDialogOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null);
  const [clientForm, setClientForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    sector: '',
    location: '',
    status: 'Activo' as ClientStatus,
    notes: '',
  });

  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);
  const [projectForm, setProjectForm] = useState({
    clientId: '' as string,
    title: '',
    plan: 'Pro Corporate',
    category: 'Sitio Corporativo',
    status: 'Descubrimiento' as ProjectStatus,
    progress: 15,
    budget: 90,
    dueDate: '',
    summary: '',
  });

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    projectId: '' as string,
    concept: 'Anticipo inicial (50%)',
    amount: 45,
    method: 'Transferencia' as PaymentMethod,
    status: 'Pendiente' as PaymentStatus,
    paidDate: '',
  });

  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'lead' | 'client' | 'project' | 'payment';
    id: number;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [savingForm, setSavingForm] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const loadAll = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    setErrorBanner('');
    try {
      const [sumRes, leadRes, cliRes, projRes, payRes] = await Promise.all([
        authFetch('/api/admin/summary'),
        authFetch('/api/admin/leads'),
        authFetch('/api/admin/clients'),
        authFetch('/api/admin/projects'),
        authFetch('/api/admin/payments'),
      ]);

      if (!sumRes.ok) {
        const err = (await sumRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? 'Error al cargar métricas del panel.');
      }

      const [sumData, leadData, cliData, projData, payData] = await Promise.all([
        sumRes.json() as Promise<DashboardSummary>,
        leadRes.json() as Promise<{ leads: LeadRecord[] }>,
        cliRes.json() as Promise<{ clients: ClientRecord[] }>,
        projRes.json() as Promise<{ projects: ProjectRecord[] }>,
        payRes.json() as Promise<{ payments: PaymentRecord[] }>,
      ]);

      setSummary(sumData);
      setLeads(leadData.leads ?? []);
      setClients(cliData.clients ?? []);
      setProjects(projData.projects ?? []);
      setPayments(payData.payments ?? []);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'No se pudo conectar con la base de datos.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadAll();
    }
  }, [user, loadAll]);

  const handleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión con Google.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setErrorBanner('');
    try {
      const res = await authFetch('/api/admin/seed', { method: 'POST' });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'No se pudieron cargar ejemplos.');
      showToast(data.message ?? 'Datos cargados.');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al cargar datos.');
    } finally {
      setSeeding(false);
    }
  };

  const handleLeadStatusChange = async (id: number, status: LeadStatus) => {
    try {
      const res = await authFetch(`/api/admin/leads/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('No se pudo actualizar el estado.');
      showToast('Estado actualizado.');
      await loadAll();
      if (selectedLead?.id === id) {
        setSelectedLead((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al actualizar.');
    }
  };

  const handleConvertLead = async (lead: LeadRecord) => {
    setConvertingLeadId(lead.id);
    setErrorBanner('');
    try {
      const res = await authFetch(`/api/admin/leads/${lead.id}/convert`, {
        method: 'POST',
      });
      const data = (await res.json()) as { error?: string; alreadyConverted?: boolean };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo convertir el lead.');
      showToast(
        data.alreadyConverted
          ? 'Este lead ya estaba convertido.'
          : 'Convertido en cliente, proyecto y plan 50/50 de pagos.',
      );
      setSelectedLead(null);
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al convertir.');
    } finally {
      setConvertingLeadId(null);
    }
  };

  // Client CRUD
  const openNewClient = () => {
    setEditingClient(null);
    setClientForm({
      name: '',
      company: '',
      email: '',
      phone: '',
      sector: '',
      location: '',
      status: 'Activo',
      notes: '',
    });
    setClientDialogOpen(true);
  };

  const openEditClient = (client: ClientRecord) => {
    setEditingClient(client);
    setClientForm({
      name: client.name,
      company: client.company,
      email: client.email,
      phone: client.phone,
      sector: client.sector,
      location: client.location,
      status: client.status,
      notes: client.notes,
    });
    setClientDialogOpen(true);
  };

  const handleSaveClient = async (e: FormEvent) => {
    e.preventDefault();
    setSavingForm(true);
    setErrorBanner('');
    try {
      const url = editingClient
        ? `/api/admin/clients/${editingClient.id}`
        : '/api/admin/clients';
      const method = editingClient ? 'PATCH' : 'POST';
      const res = await authFetch(url, { method, body: JSON.stringify(clientForm) });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo guardar el cliente.');
      setClientDialogOpen(false);
      showToast(editingClient ? 'Cliente actualizado.' : 'Cliente creado.');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSavingForm(false);
    }
  };

  // Project CRUD
  const openNewProject = () => {
    setEditingProject(null);
    setProjectForm({
      clientId: clients[0] ? String(clients[0].id) : '',
      title: '',
      plan: 'Pro Corporate',
      category: 'Sitio Corporativo',
      status: 'Descubrimiento',
      progress: 15,
      budget: 90,
      dueDate: '',
      summary: '',
    });
    setProjectDialogOpen(true);
  };

  const openEditProject = (project: ProjectRecord) => {
    setEditingProject(project);
    setProjectForm({
      clientId: project.clientId ? String(project.clientId) : '',
      title: project.title,
      plan: project.plan,
      category: project.category,
      status: project.status,
      progress: project.progress,
      budget: project.budget,
      dueDate: project.dueDate,
      summary: project.summary,
    });
    setProjectDialogOpen(true);
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    setSavingForm(true);
    setErrorBanner('');
    try {
      const payload = {
        clientId: projectForm.clientId ? Number(projectForm.clientId) : null,
        title: projectForm.title,
        plan: projectForm.plan,
        category: projectForm.category,
        status: projectForm.status,
        progress: Number(projectForm.progress),
        budget: Number(projectForm.budget),
        dueDate: projectForm.dueDate,
        summary: projectForm.summary,
      };
      const url = editingProject
        ? `/api/admin/projects/${editingProject.id}`
        : '/api/admin/projects';
      const method = editingProject ? 'PATCH' : 'POST';
      const res = await authFetch(url, { method, body: JSON.stringify(payload) });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo guardar el proyecto.');
      setProjectDialogOpen(false);
      showToast(editingProject ? 'Proyecto actualizado.' : 'Proyecto creado.');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al guardar.');
    } finally {
      setSavingForm(false);
    }
  };

  // Payment CRUD
  const openNewPayment = () => {
    const firstProj = projects[0];
    setPaymentForm({
      projectId: firstProj ? String(firstProj.id) : '',
      concept: 'Anticipo inicial (50%)',
      amount: firstProj ? Math.max(1, Math.round(firstProj.budget / 2)) : 45,
      method: 'Transferencia',
      status: 'Pendiente',
      paidDate: '',
    });
    setPaymentDialogOpen(true);
  };

  const handleSavePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!paymentForm.projectId) {
      setErrorBanner('Crea primero un proyecto para registrar pagos.');
      return;
    }
    setSavingForm(true);
    setErrorBanner('');
    try {
      const res = await authFetch('/api/admin/payments', {
        method: 'POST',
        body: JSON.stringify({
          projectId: Number(paymentForm.projectId),
          concept: paymentForm.concept,
          amount: Number(paymentForm.amount),
          method: paymentForm.method,
          status: paymentForm.status,
          paidDate: paymentForm.paidDate,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'No se pudo registrar el pago.');
      setPaymentDialogOpen(false);
      showToast('Pago registrado.');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al registrar.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleTogglePaymentStatus = async (payment: PaymentRecord) => {
    const nextStatus: PaymentStatus = payment.status === 'Pagado' ? 'Pendiente' : 'Pagado';
    try {
      const res = await authFetch(`/api/admin/payments/${payment.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('No se pudo actualizar el pago.');
      showToast(nextStatus === 'Pagado' ? 'Pago marcado como pagado.' : 'Pago marcado como pendiente.');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al actualizar.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    setErrorBanner('');
    try {
      const map = {
        lead: `/api/admin/leads/${confirmDelete.id}`,
        client: `/api/admin/clients/${confirmDelete.id}`,
        project: `/api/admin/projects/${confirmDelete.id}`,
        payment: `/api/admin/payments/${confirmDelete.id}`,
      };
      const res = await authFetch(map[confirmDelete.type], { method: 'DELETE' });
      if (!res.ok) throw new Error('No se pudo eliminar el registro.');
      setConfirmDelete(null);
      showToast('Registro eliminado.');
      await loadAll();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error al eliminar.');
    } finally {
      setDeleting(false);
    }
  };

  // Filtered views
  const filteredLeads = leads.filter((l) => {
    const matchStatus = leadStatusFilter === 'Todas' || l.status === leadStatusFilter;
    const q = leadSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      l.name.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      l.company.toLowerCase().includes(q) ||
      l.planName.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const filteredClients = clients.filter((c) => {
    const matchStatus = clientStatusFilter === 'Todos' || c.status === clientStatusFilter;
    const q = clientSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.company.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const filteredProjects = projects.filter(
    (p) => projectStatusFilter === 'Todos' || p.status === projectStatusFilter,
  );

  const filteredPayments = payments.filter(
    (p) => paymentStatusFilter === 'Todos' || p.status === paymentStatusFilter,
  );

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-18 text-sm text-slate-400">
        Verificando sesión...
      </div>
    );
  }

  // Auth Gate
  if (!user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 pt-24 pb-16">
        <img
          src={BACKGROUND_IMAGES.vision}
          alt="Acceso administrativo Appex Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080F]/85 via-[#05080F]/80 to-[#05080F]" />
        <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/12 bg-[#0B1220]/90 p-8 shadow-2xl backdrop-blur-xl">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <Database className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-white">
            Panel Privado de Agencia
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Inicia sesión con Google para monitorear cotizaciones en vivo, clientes,
            proyectos y pagos conectados a PostgreSQL Cloud SQL.
          </p>

          {authError && (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            disabled={signingIn}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200 disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.08.72-2.46 1.15-4.06 1.15-3.12 0-5.76-2.11-6.7-4.95H1.29v3.1A12 12 0 0 0 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.29a12 12 0 0 0 0 10.8l4.01-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4.01 3.1C6.24 6.86 8.88 4.75 12 4.75z"
              />
            </svg>
            {signingIn ? 'Conectando...' : 'Continuar con Google'}
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
    { id: 'leads', label: 'Cotizaciones', icon: Inbox, count: summary?.kpis.newLeads },
    { id: 'clientes', label: 'Clientes', icon: Users, count: clients.length },
    { id: 'proyectos', label: 'Proyectos', icon: FolderKanban, count: projects.length },
    { id: 'pagos', label: 'Pagos', icon: CreditCard, count: payments.length },
    { id: 'portafolio', label: 'Portafolio', icon: ImageIcon, count: portfolioProjects.length },
    { id: 'planes', label: 'Planes & Precios', icon: Tag, count: plans.length },
  ];

  const isEmptyWorkspace =
    !loading &&
    summary !== null &&
    clients.length === 0 &&
    projects.length === 0 &&
    payments.length === 0;

  return (
    <div className="min-h-screen bg-[#05080F] pt-18">
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="border-b border-white/10 bg-[#080D19] px-4 py-4 lg:min-h-[calc(100vh-4.5rem)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0 lg:px-5 lg:py-6">
          <div className="mb-5 hidden border-b border-white/10 pb-4 lg:block">
            <p className="text-xs font-medium uppercase tracking-wider text-sky-400">
              Agencia · Tiempo Real
            </p>
            <p className="mt-1 truncate text-sm font-medium text-white">
              {user.displayName || user.email}
            </p>
            <p className="truncate text-xs text-slate-400">{user.email}</p>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors lg:w-full ${
                    active
                      ? 'bg-sky-500/15 text-sky-300'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="font-mono text-xs tabular-nums text-slate-400">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 hidden space-y-2 border-t border-white/10 pt-4 lg:block">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.05] hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualizar datos
            </button>
            <button
              type="button"
              onClick={() => void logOut()}
              className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2 text-xs font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 px-5 py-7 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Conectado a PostgreSQL Cloud SQL
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {isEmptyWorkspace && (
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-sky-400/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {seeding ? 'Cargando...' : 'Cargar datos de ejemplo'}
                </button>
              )}
              <button
                type="button"
                onClick={() => void loadAll()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] lg:hidden"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refrescar
              </button>
              <button
                type="button"
                onClick={() => void logOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </button>
              {tab === 'clientes' && (
                <button
                  type="button"
                  onClick={openNewClient}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400"
                >
                  <Plus className="h-4 w-4" />
                  Nuevo cliente
                </button>
              )}
              {tab === 'proyectos' && (
                <button
                  type="button"
                  onClick={openNewProject}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400"
                >
                  <Plus className="h-4 w-4" />
                  Nuevo proyecto
                </button>
              )}
              {tab === 'pagos' && (
                <button
                  type="button"
                  onClick={openNewPayment}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400"
                >
                  <Plus className="h-4 w-4" />
                  Registrar pago
                </button>
              )}
            </div>
          </div>

          {errorBanner && (
            <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {errorBanner}
            </div>
          )}

          {toastMsg && (
            <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              {toastMsg}
            </div>
          )}

          {/* TAB: RESUMEN */}
          {tab === 'resumen' && (
            <div className="mt-6 space-y-6">
              {isEmptyWorkspace && (
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-sky-400/30 bg-[#0B172A] p-6 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">
                      Tu panel está listo para estrenarse
                    </h2>
                    <p className="mt-1 text-sm text-slate-300">
                      Carga clientes, proyectos y pagos de demostración con un clic, o
                      crea tu primer registro real.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeed}
                    disabled={seeding}
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {seeding ? 'Cargando...' : 'Cargar datos de ejemplo'}
                  </button>
                </div>
              )}

              {/* KPI Grid */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Ingresos cobrados',
                    value: formatMoney(summary?.kpis.totalCollected ?? 0),
                    sub: `Pipeline total ${formatMoney(summary?.kpis.totalPipeline ?? 0)}`,
                    tone: 'text-emerald-400',
                  },
                  {
                    label: 'Saldo por cobrar',
                    value: formatMoney(summary?.kpis.pendingBalance ?? 0),
                    sub: 'Anticipos y saldos pendientes',
                    tone: 'text-amber-400',
                  },
                  {
                    label: 'Proyectos activos',
                    value: String(summary?.kpis.activeProjects ?? 0),
                    sub: `${summary?.kpis.totalClients ?? 0} clientes registrados`,
                    tone: 'text-sky-400',
                  },
                  {
                    label: 'Nuevas cotizaciones',
                    value: String(summary?.kpis.newLeads ?? 0),
                    sub: `${summary?.kpis.totalLeads ?? 0} solicitudes totales`,
                    tone: 'text-white',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-white/10 bg-[#0B1220] p-5"
                  >
                    <p className="text-xs font-medium text-slate-400">{kpi.label}</p>
                    <p className={`mt-3 font-mono text-3xl font-bold tabular-nums ${kpi.tone}`}>
                      {kpi.value}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Chart & Recent Leads */}
              <div className="grid gap-6 xl:grid-cols-12">
                <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-6 xl:col-span-7">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-semibold text-white">
                        Cobrado vs Pendiente (últimos 6 meses)
                      </h2>
                      <p className="text-xs text-slate-400">En USD según fecha de pago</p>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summary?.revenueSeries ?? []}>
                        <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                        <XAxis
                          dataKey="month"
                          stroke="#94a3b8"
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          stroke="#94a3b8"
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => `$${v}`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0A1222',
                            borderColor: 'rgba(255,255,255,0.14)',
                            borderRadius: '10px',
                            color: '#f1f5f9',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="cobrado" name="Cobrado" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="pendiente" name="Pendiente" fill="#D97706" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-6 xl:col-span-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-white">
                      Cotizaciones recientes
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('leads')}
                      className="text-xs font-medium text-sky-400 hover:text-sky-300"
                    >
                      Ver todas →
                    </button>
                  </div>
                  {(summary?.recentLeads ?? []).length === 0 ? (
                    <p className="py-10 text-center text-sm text-slate-500">
                      Aún no hay solicitudes entrantes.
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.08]">
                      {(summary?.recentLeads ?? []).map((lead) => (
                        <button
                          key={lead.id}
                          type="button"
                          onClick={() => setSelectedLead(lead)}
                          className="flex w-full items-center justify-between gap-3 py-3.5 text-left hover:bg-white/[0.02]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">
                              {lead.name}
                              {lead.company ? (
                                <span className="text-slate-400"> · {lead.company}</span>
                              ) : null}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {lead.planName} ·{' '}
                              <span className={statusClass(lead.status)}>{lead.status}</span>
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-sm font-semibold text-sky-400 tabular-nums">
                            {lead.estimatedTotal > 0 ? formatMoney(lead.estimatedTotal) : '—'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: LEADS & COTIZACIONES */}
          {tab === 'leads' && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Buscar por nombre, empresa o plan..."
                    className="w-full rounded-lg border border-white/12 bg-[#0B1220] py-2 pr-4 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <select
                  value={leadStatusFilter}
                  onChange={(e) => setLeadStatusFilter(e.target.value)}
                  className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
                >
                  <option value="Todas">Todos los estados</option>
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0B1220]">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#080E1B] text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3.5">Prospecto</th>
                      <th className="px-5 py-3.5">Origen</th>
                      <th className="px-5 py-3.5">Plan</th>
                      <th className="px-5 py-3.5 text-right">Estimado</th>
                      <th className="px-5 py-3.5">Estado</th>
                      <th className="px-5 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {filteredLeads.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                          No hay cotizaciones ni mensajes con este filtro.
                        </td>
                      </tr>
                    ) : (
                      filteredLeads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-4">
                            <button
                              type="button"
                              onClick={() => setSelectedLead(lead)}
                              className="text-left"
                            >
                              <p className="font-medium text-white hover:text-sky-300">
                                {lead.name}
                              </p>
                              <p className="text-xs text-slate-400">
                                {lead.email}
                                {lead.company ? ` · ${lead.company}` : ''}
                              </p>
                            </button>
                          </td>
                          <td className="px-5 py-4 text-xs capitalize text-slate-300">
                            {lead.source}
                          </td>
                          <td className="px-5 py-4 text-slate-200">{lead.planName}</td>
                          <td className="px-5 py-4 text-right font-mono font-semibold text-white tabular-nums">
                            {lead.estimatedTotal > 0 ? formatMoney(lead.estimatedTotal) : '—'}
                          </td>
                          <td className="px-5 py-4">
                            <select
                              value={lead.status}
                              onChange={(e) =>
                                void handleLeadStatusChange(lead.id, e.target.value as LeadStatus)
                              }
                              className={`rounded-md border border-white/10 bg-[#070C17] px-2.5 py-1 text-xs font-medium focus:border-sky-400 focus:outline-none ${statusClass(lead.status)}`}
                            >
                              {LEAD_STATUSES.map((s) => (
                                <option key={s} value={s} className="text-white">
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              {lead.phone && (
                                <a
                                  href={toWaUrl(
                                    lead.phone,
                                    `Hola ${lead.name}, te escribo de Appex Studio sobre tu solicitud (${lead.planName}).`,
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Abrir WhatsApp"
                                  className="rounded-lg border border-white/10 p-1.5 text-emerald-400 hover:bg-emerald-500/10"
                                >
                                  <MessageCircle className="h-4 w-4" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedLead(lead)}
                                className="rounded-lg border border-white/10 px-2.5 py-1 text-xs font-medium text-sky-400 hover:bg-sky-500/10"
                              >
                                Ver
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({ type: 'lead', id: lead.id, label: lead.name })
                                }
                                className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: CLIENTES */}
          {tab === 'clientes' && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    value={clientSearch}
                    onChange={(e) => setClientSearch(e.target.value)}
                    placeholder="Buscar cliente o empresa..."
                    className="w-full rounded-lg border border-white/12 bg-[#0B1220] py-2 pr-4 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <select
                  value={clientStatusFilter}
                  onChange={(e) => setClientStatusFilter(e.target.value)}
                  className="rounded-lg border border-white/12 bg-[#0B1220] px-3 py-2 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
                >
                  <option value="Todos">Todos los estados</option>
                  {CLIENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0B1220]">
                <table className="w-full min-w-[740px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#080E1B] text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3.5">Cliente</th>
                      <th className="px-5 py-3.5">Contacto</th>
                      <th className="px-5 py-3.5">Estado</th>
                      <th className="px-5 py-3.5 text-right">Proyectos</th>
                      <th className="px-5 py-3.5 text-right">Valor</th>
                      <th className="px-5 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {filteredClients.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                          No hay clientes registrados. Crea uno o convierte una cotización.
                        </td>
                      </tr>
                    ) : (
                      filteredClients.map((client) => (
                        <tr key={client.id} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-4">
                            <p className="font-medium text-white">{client.name}</p>
                            <p className="text-xs text-slate-400">
                              {client.company || 'Independiente'}
                              {client.sector ? ` · ${client.sector}` : ''}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-300">
                            <p>{client.email}</p>
                            {client.phone && <p className="text-slate-500">{client.phone}</p>}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`text-xs font-semibold ${statusClass(client.status)}`}>
                              {client.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right font-mono tabular-nums text-slate-300">
                            {client.projectCount ?? 0}
                          </td>
                          <td className="px-5 py-4 text-right font-mono font-semibold tabular-nums text-white">
                            {formatMoney(client.totalValue ?? 0)}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditClient(client)}
                                className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:border-sky-400/40 hover:text-white"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'client',
                                    id: client.id,
                                    label: client.name,
                                  })
                                }
                                className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: PROYECTOS */}
          {tab === 'proyectos' && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['Todos', ...PROJECT_STATUSES] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setProjectStatusFilter(status)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      projectStatusFilter === status
                        ? 'bg-sky-500 text-white'
                        : 'border border-white/12 bg-[#0B1220] text-slate-300 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {filteredProjects.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-10 text-center text-sm text-slate-500">
                  No hay proyectos en esta categoría.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredProjects.map((project) => (
                    <div
                      key={project.id}
                      className="flex flex-col rounded-2xl border border-white/10 bg-[#0B1220] p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className={`text-xs font-semibold ${statusClass(project.status)}`}>
                            {project.status} · <span className="text-slate-400">{project.plan}</span>
                          </p>
                          <h3 className="mt-1 font-display text-lg font-semibold text-white">
                            {project.title}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {project.clientCompany || project.clientName || 'Sin cliente asignado'}
                            {project.dueDate ? ` · Entrega ${project.dueDate}` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProject(project)}
                            className="rounded-lg border border-white/10 p-1.5 text-slate-300 hover:border-sky-400/40 hover:text-white"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                type: 'project',
                                id: project.id,
                                label: project.title,
                              })
                            }
                            className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {project.summary && (
                        <p className="mt-3 text-xs leading-relaxed text-slate-300">
                          {project.summary}
                        </p>
                      )}

                      <div className="mt-5">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="text-slate-400">Avance</span>
                          <span className="font-mono font-semibold text-white tabular-nums">
                            {project.progress}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            style={{ width: `${project.progress}%` }}
                            className="h-full rounded-full bg-sky-500 transition-all"
                          />
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                        <span className="text-slate-400">
                          Cobrado:{' '}
                          <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                            {formatMoney(project.paidAmount)}
                          </span>
                        </span>
                        <span className="text-slate-400">
                          Presupuesto:{' '}
                          <span className="font-mono font-semibold text-white tabular-nums">
                            {formatMoney(project.budget)}
                          </span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: PAGOS */}
          {tab === 'pagos' && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['Todos', 'Pendiente', 'Pagado'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPaymentStatusFilter(st)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      paymentStatusFilter === st
                        ? 'bg-sky-500 text-white'
                        : 'border border-white/12 bg-[#0B1220] text-slate-300 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0B1220]">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-[#080E1B] text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3.5">Concepto</th>
                      <th className="px-5 py-3.5">Proyecto / Cliente</th>
                      <th className="px-5 py-3.5">Método</th>
                      <th className="px-5 py-3.5 text-right">Monto</th>
                      <th className="px-5 py-3.5">Estado</th>
                      <th className="px-5 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07]">
                    {filteredPayments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                          No hay pagos registrados con este filtro.
                        </td>
                      </tr>
                    ) : (
                      filteredPayments.map((payment) => (
                        <tr key={payment.id} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-4">
                            <p className="font-medium text-white">{payment.concept}</p>
                            {payment.paidDate && (
                              <p className="font-mono text-xs text-slate-500 tabular-nums">
                                Fecha: {payment.paidDate}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-300">
                            <p className="font-medium text-slate-200">
                              {payment.projectTitle ?? `Proyecto #${payment.projectId}`}
                            </p>
                            <p className="text-slate-500">
                              {payment.clientCompany || payment.clientName || '—'}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs text-slate-300">{payment.method}</td>
                          <td className="px-5 py-4 text-right font-mono font-semibold text-white tabular-nums">
                            {formatMoney(payment.amount)}
                          </td>
                          <td className="px-5 py-4">
                            <span className={`text-xs font-semibold ${statusClass(payment.status)}`}>
                              {payment.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleTogglePaymentStatus(payment)}
                                className="rounded-lg border border-white/12 px-2.5 py-1 text-xs font-medium text-sky-400 hover:bg-sky-500/10"
                              >
                                {payment.status === 'Pagado'
                                  ? 'Marcar pendiente'
                                  : 'Marcar pagado'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'payment',
                                    id: payment.id,
                                    label: payment.concept,
                                  })
                                }
                                className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: PORTAFOLIO & PLANES (Catálogo público editable) */}
          {(tab === 'portafolio' || tab === 'planes') && (
            <CatalogManager
              mode={tab}
              portfolioProjects={portfolioProjects}
              plans={plans}
              addons={addons}
              onCatalogUpdated={onCatalogUpdated}
              onError={setErrorBanner}
              onSuccess={showToast}
            />
          )}
        </main>
      </div>

      {/* Lead Detail Dialog */}
      <Dialog
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
        title={selectedLead ? selectedLead.name : 'Detalle de solicitud'}
        description={
          selectedLead
            ? `${selectedLead.source.toUpperCase()} · ${selectedLead.planName} · ${selectedLead.status}`
            : ''
        }
        size="md"
        footer={
          selectedLead && (
            <>
              {selectedLead.phone && (
                <a
                  href={toWaUrl(
                    selectedLead.phone,
                    `Hola ${selectedLead.name}, te contacto de Appex Studio sobre tu cotización del plan ${selectedLead.planName}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {selectedLead.status !== 'Convertida' && (
                <button
                  type="button"
                  disabled={convertingLeadId === selectedLead.id}
                  onClick={() => void handleConvertLead(selectedLead)}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  {convertingLeadId === selectedLead.id
                    ? 'Convirtiendo...'
                    : 'Convertir a Cliente y Proyecto'}
                </button>
              )}
            </>
          )
        }
      >
        {selectedLead && (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 rounded-xl border border-white/10 bg-[#080E1A] p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-400">Correo</p>
                <p className="mt-0.5 text-white">{selectedLead.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Teléfono / WhatsApp</p>
                <p className="mt-0.5 text-white">{selectedLead.phone || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Empresa / Marca</p>
                <p className="mt-0.5 text-white">{selectedLead.company || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Total estimado</p>
                <p className="mt-0.5 font-mono font-semibold text-sky-400 tabular-nums">
                  {selectedLead.estimatedTotal > 0 ? formatMoney(selectedLead.estimatedTotal) : 'Por definir'}
                </p>
              </div>
            </div>

            {selectedLead.addons && (
              <div>
                <p className="text-xs font-medium text-slate-400">Complementos</p>
                <p className="mt-1 text-slate-200">{selectedLead.addons}</p>
              </div>
            )}

            {selectedLead.timeline && (
              <div>
                <p className="text-xs font-medium text-slate-400">Entrega solicitada</p>
                <p className="mt-1 text-slate-200">{selectedLead.timeline}</p>
              </div>
            )}

            <div>
              <p className="text-xs font-medium text-slate-400">Detalles / Mensaje</p>
              <p className="mt-1 leading-relaxed text-slate-200">
                {selectedLead.details || 'Sin notas adicionales.'}
              </p>
            </div>
          </div>
        )}
      </Dialog>

      {/* Client Form Dialog */}
      <Dialog
        open={clientDialogOpen}
        onClose={() => setClientDialogOpen(false)}
        title={editingClient ? 'Editar cliente' : 'Nuevo cliente'}
        size="md"
      >
        <form onSubmit={handleSaveClient} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Nombre *</label>
              <input
                required
                value={clientForm.name}
                onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Empresa</label>
              <input
                value={clientForm.company}
                onChange={(e) => setClientForm({ ...clientForm, company: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Correo *</label>
              <input
                required
                type="email"
                value={clientForm.email}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Teléfono</label>
              <input
                value={clientForm.phone}
                onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Sector</label>
              <input
                value={clientForm.sector}
                onChange={(e) => setClientForm({ ...clientForm, sector: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Estado</label>
              <select
                value={clientForm.status}
                onChange={(e) =>
                  setClientForm({ ...clientForm, status: e.target.value as ClientStatus })
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                {CLIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Notas</label>
            <textarea
              rows={3}
              value={clientForm.notes}
              onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setClientDialogOpen(false)}
              className="rounded-lg border border-white/12 px-4 py-2 text-sm text-slate-300 hover:bg-white/[0.06]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingForm}
              className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
            >
              {savingForm ? 'Guardando...' : 'Guardar cliente'}
            </button>
          </div>
        </form>
      </Dialog>

      {/* Project Form Dialog */}
      <Dialog
        open={projectDialogOpen}
        onClose={() => setProjectDialogOpen(false)}
        title={editingProject ? 'Editar proyecto' : 'Nuevo proyecto'}
        size="md"
      >
        <form onSubmit={handleSaveProject} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Título *</label>
            <input
              required
              value={projectForm.title}
              onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
              placeholder="Ej. Stacey Cakes — Tienda Web"
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Cliente</label>
              <select
                value={projectForm.clientId}
                onChange={(e) => setProjectForm({ ...projectForm, clientId: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="">Sin asignar</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company || c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Plan</label>
              <select
                value={projectForm.plan}
                onChange={(e) => setProjectForm({ ...projectForm, plan: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="Essential">Essential</option>
                <option value="Pro Corporate">Pro Corporate</option>
                <option value="Enterprise / Cloud">Enterprise / Cloud</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Estado</label>
              <select
                value={projectForm.status}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, status: e.target.value as ProjectStatus })
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Presupuesto (USD)
              </label>
              <input
                type="number"
                min={0}
                value={projectForm.budget}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, budget: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 font-mono text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Fecha entrega
              </label>
              <input
                type="date"
                value={projectForm.dueDate}
                onChange={(e) => setProjectForm({ ...projectForm, dueDate: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Avance: <span className="font-mono text-sky-400">{projectForm.progress}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={projectForm.progress}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, progress: Number(e.target.value) })
                }
                className="mt-2 w-full accent-sky-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Resumen</label>
            <textarea
              rows={2}
              value={projectForm.summary}
              onChange={(e) => setProjectForm({ ...projectForm, summary: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setProjectDialogOpen(false)}
              className="rounded-lg border border-white/12 px-4 py-2 text-sm text-slate-300 hover:bg-white/[0.06]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingForm}
              className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
            >
              {savingForm ? 'Guardando...' : 'Guardar proyecto'}
            </button>
          </div>
        </form>
      </Dialog>

      {/* Payment Form Dialog */}
      <Dialog
        open={paymentDialogOpen}
        onClose={() => setPaymentDialogOpen(false)}
        title="Registrar pago"
        size="sm"
      >
        <form onSubmit={handleSavePayment} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Proyecto *</label>
            <select
              required
              value={paymentForm.projectId}
              onChange={(e) => setPaymentForm({ ...paymentForm, projectId: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="">Selecciona un proyecto</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Concepto *</label>
            <input
              required
              value={paymentForm.concept}
              onChange={(e) => setPaymentForm({ ...paymentForm, concept: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Monto (USD) *
              </label>
              <input
                required
                type="number"
                min={1}
                value={paymentForm.amount}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 font-mono text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Método</label>
              <select
                value={paymentForm.method}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, method: e.target.value as PaymentMethod })
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Estado</label>
              <select
                value={paymentForm.status}
                onChange={(e) =>
                  setPaymentForm({ ...paymentForm, status: e.target.value as PaymentStatus })
                }
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="Pendiente">Pendiente</option>
                <option value="Pagado">Pagado</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Fecha</label>
              <input
                type="date"
                value={paymentForm.paidDate}
                onChange={(e) => setPaymentForm({ ...paymentForm, paidDate: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#070C17] px-3.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPaymentDialogOpen(false)}
              className="rounded-lg border border-white/12 px-4 py-2 text-sm text-slate-300 hover:bg-white/[0.06]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingForm}
              className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
            >
              {savingForm ? 'Guardando...' : 'Registrar pago'}
            </button>
          </div>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Confirmar eliminación"
        description={`¿Seguro que deseas eliminar "${confirmDelete?.label ?? ''}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        destructive
        loading={deleting}
      />
    </div>
  );
}
