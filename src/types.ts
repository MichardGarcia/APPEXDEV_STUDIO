export type PageRoute =
  | 'inicio'
  | 'servicios'
  | 'planes'
  | 'cotizador'
  | 'proyectos'
  | 'proceso'
  | 'faq'
  | 'contacto'
  | 'get-started'
  | 'privacidad'
  | 'terminos'
  | 'admin';

export type PlanId = string;

export interface PlanDefinition {
  dbId?: number;
  id: PlanId;
  name: string;
  tagline: string;
  projectPrice: number;
  monthlyPrice: number;
  featured?: boolean;
  deliveryDays: string;
  supportDays: string;
  features: string[];
  idealFor: string;
  sortOrder?: number;
}

export interface AddonDefinition {
  dbId?: number;
  id: string;
  name: string;
  description: string;
  price: number;
  sortOrder?: number;
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  shortDesc: string;
  deliverables: string[];
  icon: 'globe' | 'smartphone' | 'database' | 'sparkles' | 'layers' | 'gauge';
  featured?: boolean;
}

export interface SolutionGuideItem {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  examples: string;
  recommendedPlan: PlanId;
}

export interface PortfolioProject {
  dbId?: number;
  id: string;
  title: string;
  client: string;
  category: 'E-Commerce' | 'Sitio Corporativo' | 'Landing Page' | 'Plataforma & Cloud';
  year: string;
  highlightMetric: string;
  secondaryMetric: string;
  imageUrl?: string;
  mockupType?: 'saas' | 'metrics' | 'editorial';
  summary: string;
  challenge: string;
  solution: string;
  stack: string[];
  results: string[];
  sortOrder?: number;
}

export interface ProcessStep {
  number: string;
  phase: string;
  days: string;
  title: string;
  description: string;
  deliverables: string[];
}

export interface FaqItem {
  id: string;
  category: 'General' | 'Precios & Pagos' | 'Técnico & Entrega' | 'Soporte';
  question: string;
  answer: string;
}

// CRM & Database entity types
export type LeadSource = 'cotizador' | 'get-started' | 'contacto';
export type LeadStatus = 'Nueva' | 'Contactada' | 'Convertida' | 'Archivada';
export type ClientStatus = 'Prospecto' | 'Activo' | 'En pausa' | 'Cerrado';
export type ProjectStatus =
  | 'Descubrimiento'
  | 'Diseño UI/UX'
  | 'Desarrollo'
  | 'Revisión'
  | 'Lanzado';
export type PaymentStatus = 'Pendiente' | 'Pagado';
export type PaymentMethod =
  | 'Transferencia'
  | 'PayPal'
  | 'Binance Pay'
  | 'Stripe / Tarjeta'
  | 'Zelle';

export interface LeadRecord {
  id: number;
  source: LeadSource;
  name: string;
  email: string;
  phone: string;
  company: string;
  sector: string;
  location: string;
  planName: string;
  addons: string;
  isExpress: boolean;
  estimatedTotal: number;
  timeline: string;
  details: string;
  status: LeadStatus;
  convertedClientId: number | null;
  createdAt: string;
}

export interface ClientRecord {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string;
  sector: string;
  location: string;
  status: ClientStatus;
  notes: string;
  projectCount?: number;
  totalValue?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRecord {
  id: number;
  clientId: number | null;
  clientName?: string | null;
  clientCompany?: string | null;
  title: string;
  plan: string;
  category: string;
  status: ProjectStatus;
  progress: number;
  budget: number;
  paidAmount: number;
  dueDate: string;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: number;
  projectId: number;
  projectTitle?: string | null;
  clientId: number | null;
  clientName?: string | null;
  clientCompany?: string | null;
  concept: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  paidDate: string;
  createdAt: string;
}

export interface DashboardSummary {
  kpis: {
    totalCollected: number;
    pendingBalance: number;
    totalPipeline: number;
    activeProjects: number;
    totalClients: number;
    newLeads: number;
    totalLeads: number;
  };
  revenueSeries: Array<{
    month: string;
    cobrado: number;
    pendiente: number;
  }>;
  projectsByStatus: Array<{
    name: string;
    count: number;
  }>;
  recentLeads: LeadRecord[];
  upcomingProjects: ProjectRecord[];
}
