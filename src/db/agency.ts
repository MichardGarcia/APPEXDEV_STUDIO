import { and, asc, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  agencyAddons,
  agencyPlans,
  clients,
  leads,
  payments,
  portfolioItems,
  projects,
  users,
} from './schema.ts';

export class AgencyDbError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'AgencyDbError';
  }
}

export interface PublicLeadInput {
  source: 'cotizador' | 'get-started' | 'contacto';
  name: string;
  email: string;
  phone?: string;
  company?: string;
  sector?: string;
  location?: string;
  planName?: string;
  addons?: string;
  isExpress?: boolean;
  estimatedTotal?: number;
  timeline?: string;
  details?: string;
}

export interface ClientInput {
  name: string;
  company?: string;
  email: string;
  phone?: string;
  sector?: string;
  location?: string;
  status?: string;
  notes?: string;
}

export interface ProjectInput {
  clientId?: number | null;
  title: string;
  plan?: string;
  category?: string;
  status?: string;
  progress?: number;
  budget?: number;
  paidAmount?: number;
  dueDate?: string;
  summary?: string;
}

export interface PaymentInput {
  projectId: number;
  clientId?: number | null;
  concept: string;
  amount: number;
  method?: string;
  status?: string;
  paidDate?: string;
}

export async function upsertUser(uid: string, email: string, displayName = '') {
  try {
    const [row] = await db
      .insert(users)
      .values({ uid, email, displayName, role: 'owner' })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName },
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database error in upsertUser:', error);
    throw new AgencyDbError('No se pudo sincronizar tu perfil de usuario.', { cause: error });
  }
}

export async function createPublicLead(input: PublicLeadInput) {
  try {
    const [row] = await db
      .insert(leads)
      .values({
        source: input.source,
        name: input.name.trim(),
        email: input.email.trim(),
        phone: (input.phone ?? '').trim(),
        company: (input.company ?? '').trim(),
        sector: (input.sector ?? '').trim(),
        location: (input.location ?? '').trim(),
        planName: (input.planName ?? 'Por definir').trim(),
        addons: (input.addons ?? '').trim(),
        isExpress: Boolean(input.isExpress),
        estimatedTotal: Number.isFinite(input.estimatedTotal)
          ? Math.max(0, Math.round(input.estimatedTotal ?? 0))
          : 0,
        timeline: (input.timeline ?? '').trim(),
        details: (input.details ?? '').trim(),
        status: 'Nueva',
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database error in createPublicLead:', error);
    throw new AgencyDbError('No se pudo registrar tu solicitud. Intenta de nuevo.', {
      cause: error,
    });
  }
}

async function recalculateProjectPaidAmount(ownerUid: string, projectId: number) {
  const projectPayments = await db
    .select({ amount: payments.amount, status: payments.status })
    .from(payments)
    .where(and(eq(payments.ownerUid, ownerUid), eq(payments.projectId, projectId)));

  const totalPaid = projectPayments
    .filter((p) => p.status === 'Pagado')
    .reduce((acc, p) => acc + p.amount, 0);

  await db
    .update(projects)
    .set({ paidAmount: totalPaid, updatedAt: new Date() })
    .where(and(eq(projects.ownerUid, ownerUid), eq(projects.id, projectId)));
}

export async function listLeads(search = '', status = '') {
  try {
    const conditions = [];
    if (status && status !== 'Todas') {
      conditions.push(eq(leads.status, status));
    }
    const trimmed = search.trim();
    if (trimmed) {
      const pattern = `%${trimmed}%`;
      conditions.push(
        or(
          ilike(leads.name, pattern),
          ilike(leads.email, pattern),
          ilike(leads.company, pattern),
          ilike(leads.planName, pattern),
        ),
      );
    }

    return await db
      .select()
      .from(leads)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(leads.createdAt));
  } catch (error) {
    console.error('Database error in listLeads:', error);
    throw new AgencyDbError('No se pudieron cargar las cotizaciones y leads.', { cause: error });
  }
}

export async function updateLeadStatus(id: number, status: string) {
  try {
    const [row] = await db
      .update(leads)
      .set({ status })
      .where(eq(leads.id, id))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('Database error in updateLeadStatus:', error);
    throw new AgencyDbError('No se pudo actualizar el estado del lead.', { cause: error });
  }
}

export async function deleteLead(id: number) {
  try {
    const [deleted] = await db.delete(leads).where(eq(leads.id, id)).returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteLead:', error);
    throw new AgencyDbError('No se pudo eliminar el lead.', { cause: error });
  }
}

export async function convertLeadToClientAndProject(ownerUid: string, leadId: number) {
  try {
    return await db.transaction(async (tx) => {
      const [lead] = await tx.select().from(leads).where(eq(leads.id, leadId));
      if (!lead) {
        return null;
      }

      if (lead.convertedClientId) {
        const [existingClient] = await tx
          .select()
          .from(clients)
          .where(and(eq(clients.id, lead.convertedClientId), eq(clients.ownerUid, ownerUid)));
        if (existingClient) {
          return { client: existingClient, project: null, alreadyConverted: true };
        }
      }

      const [client] = await tx
        .insert(clients)
        .values({
          ownerUid,
          name: lead.name,
          company: lead.company || lead.name,
          email: lead.email,
          phone: lead.phone,
          sector: lead.sector,
          location: lead.location,
          status: 'Activo',
          notes: lead.details
            ? `Convertido desde ${lead.source}. Notas: ${lead.details}`
            : `Convertido desde ${lead.source}.`,
        })
        .returning();

      const budget = lead.estimatedTotal > 0 ? lead.estimatedTotal : 90;
      const targetDue = new Date();
      targetDue.setDate(targetDue.getDate() + (lead.isExpress ? 7 : 14));
      const dueDate = targetDue.toISOString().slice(0, 10);

      const [project] = await tx
        .insert(projects)
        .values({
          ownerUid,
          clientId: client.id,
          title: lead.company ? `${lead.company} — ${lead.planName}` : `Web ${lead.name}`,
          plan: lead.planName || 'Pro Corporate',
          category: lead.planName.includes('Enterprise')
            ? 'Plataforma & Cloud'
            : lead.planName.includes('Essential')
              ? 'Landing Page'
              : 'Sitio Corporativo',
          status: 'Descubrimiento',
          progress: 10,
          budget,
          paidAmount: 0,
          dueDate,
          summary: [
            lead.addons ? `Extras: ${lead.addons}` : '',
            lead.isExpress ? 'Entrega Express (+25%)' : 'Entrega Estándar',
            lead.details,
          ]
            .filter(Boolean)
            .join(' · '),
        })
        .returning();

      const anticipo = Math.round(budget / 2);
      const entrega = budget - anticipo;
      await tx.insert(payments).values([
        {
          ownerUid,
          projectId: project.id,
          clientId: client.id,
          concept: 'Anticipo inicial (50%)',
          amount: anticipo,
          method: 'Transferencia',
          status: 'Pendiente',
          paidDate: '',
        },
        {
          ownerUid,
          projectId: project.id,
          clientId: client.id,
          concept: 'Saldo contra entrega (50%)',
          amount: entrega,
          method: 'Transferencia',
          status: 'Pendiente',
          paidDate: '',
        },
      ]);

      await tx
        .update(leads)
        .set({ status: 'Convertida', convertedClientId: client.id })
        .where(eq(leads.id, leadId));

      return { client, project, alreadyConverted: false };
    });
  } catch (error) {
    console.error('Database error in convertLeadToClientAndProject:', error);
    throw new AgencyDbError('No se pudo convertir el lead en cliente y proyecto.', {
      cause: error,
    });
  }
}

export async function listClients(ownerUid: string, search = '', status = '') {
  try {
    const conditions = [eq(clients.ownerUid, ownerUid)];
    if (status && status !== 'Todos') {
      conditions.push(eq(clients.status, status));
    }
    const trimmed = search.trim();
    if (trimmed) {
      const pattern = `%${trimmed}%`;
      conditions.push(
        or(
          ilike(clients.name, pattern),
          ilike(clients.company, pattern),
          ilike(clients.email, pattern),
          ilike(clients.sector, pattern),
        )!,
      );
    }

    const clientRows = await db
      .select()
      .from(clients)
      .where(and(...conditions))
      .orderBy(desc(clients.updatedAt));

    const projectRows = await db
      .select({ clientId: projects.clientId, budget: projects.budget, status: projects.status })
      .from(projects)
      .where(eq(projects.ownerUid, ownerUid));

    return clientRows.map((client) => {
      const linked = projectRows.filter((p) => p.clientId === client.id);
      return {
        ...client,
        projectCount: linked.length,
        totalValue: linked.reduce((sum, p) => sum + p.budget, 0),
      };
    });
  } catch (error) {
    console.error('Database error in listClients:', error);
    throw new AgencyDbError('No se pudieron cargar los clientes.', { cause: error });
  }
}

export async function createClient(ownerUid: string, input: ClientInput) {
  try {
    const [row] = await db
      .insert(clients)
      .values({
        ownerUid,
        name: input.name.trim(),
        company: (input.company ?? '').trim(),
        email: input.email.trim(),
        phone: (input.phone ?? '').trim(),
        sector: (input.sector ?? '').trim(),
        location: (input.location ?? '').trim(),
        status: input.status ?? 'Activo',
        notes: (input.notes ?? '').trim(),
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database error in createClient:', error);
    throw new AgencyDbError('No se pudo crear el cliente.', { cause: error });
  }
}

export async function updateClient(ownerUid: string, id: number, input: Partial<ClientInput>) {
  try {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.name !== undefined) updates['name'] = input.name.trim();
    if (input.company !== undefined) updates['company'] = input.company.trim();
    if (input.email !== undefined) updates['email'] = input.email.trim();
    if (input.phone !== undefined) updates['phone'] = input.phone.trim();
    if (input.sector !== undefined) updates['sector'] = input.sector.trim();
    if (input.location !== undefined) updates['location'] = input.location.trim();
    if (input.status !== undefined) updates['status'] = input.status;
    if (input.notes !== undefined) updates['notes'] = input.notes.trim();

    const [row] = await db
      .update(clients)
      .set(updates)
      .where(and(eq(clients.id, id), eq(clients.ownerUid, ownerUid)))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('Database error in updateClient:', error);
    throw new AgencyDbError('No se pudo actualizar el cliente.', { cause: error });
  }
}

export async function deleteClient(ownerUid: string, id: number) {
  try {
    const [deleted] = await db
      .delete(clients)
      .where(and(eq(clients.id, id), eq(clients.ownerUid, ownerUid)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteClient:', error);
    throw new AgencyDbError('No se pudo eliminar el cliente.', { cause: error });
  }
}

export async function listProjects(ownerUid: string, status = '') {
  try {
    const conditions = [eq(projects.ownerUid, ownerUid)];
    if (status && status !== 'Todos') {
      conditions.push(eq(projects.status, status));
    }

    const rows = await db
      .select({
        id: projects.id,
        ownerUid: projects.ownerUid,
        clientId: projects.clientId,
        clientName: clients.name,
        clientCompany: clients.company,
        title: projects.title,
        plan: projects.plan,
        category: projects.category,
        status: projects.status,
        progress: projects.progress,
        budget: projects.budget,
        paidAmount: projects.paidAmount,
        dueDate: projects.dueDate,
        summary: projects.summary,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
      })
      .from(projects)
      .leftJoin(clients, eq(projects.clientId, clients.id))
      .where(and(...conditions))
      .orderBy(desc(projects.updatedAt));

    return rows;
  } catch (error) {
    console.error('Database error in listProjects:', error);
    throw new AgencyDbError('No se pudieron cargar los proyectos.', { cause: error });
  }
}

export async function createProject(ownerUid: string, input: ProjectInput) {
  try {
    const [row] = await db
      .insert(projects)
      .values({
        ownerUid,
        clientId: input.clientId ?? null,
        title: input.title.trim(),
        plan: (input.plan ?? 'Pro Corporate').trim(),
        category: (input.category ?? 'Sitio Corporativo').trim(),
        status: input.status ?? 'Descubrimiento',
        progress: Math.min(100, Math.max(0, Math.round(input.progress ?? 10))),
        budget: Math.max(0, Math.round(input.budget ?? 90)),
        paidAmount: Math.max(0, Math.round(input.paidAmount ?? 0)),
        dueDate: (input.dueDate ?? '').trim(),
        summary: (input.summary ?? '').trim(),
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database error in createProject:', error);
    throw new AgencyDbError('No se pudo crear el proyecto.', { cause: error });
  }
}

export async function updateProject(ownerUid: string, id: number, input: Partial<ProjectInput>) {
  try {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.clientId !== undefined) updates['clientId'] = input.clientId;
    if (input.title !== undefined) updates['title'] = input.title.trim();
    if (input.plan !== undefined) updates['plan'] = input.plan.trim();
    if (input.category !== undefined) updates['category'] = input.category.trim();
    if (input.status !== undefined) updates['status'] = input.status;
    if (input.progress !== undefined)
      updates['progress'] = Math.min(100, Math.max(0, Math.round(input.progress)));
    if (input.budget !== undefined) updates['budget'] = Math.max(0, Math.round(input.budget));
    if (input.paidAmount !== undefined)
      updates['paidAmount'] = Math.max(0, Math.round(input.paidAmount));
    if (input.dueDate !== undefined) updates['dueDate'] = input.dueDate.trim();
    if (input.summary !== undefined) updates['summary'] = input.summary.trim();

    const [row] = await db
      .update(projects)
      .set(updates)
      .where(and(eq(projects.id, id), eq(projects.ownerUid, ownerUid)))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('Database error in updateProject:', error);
    throw new AgencyDbError('No se pudo actualizar el proyecto.', { cause: error });
  }
}

export async function deleteProject(ownerUid: string, id: number) {
  try {
    const [deleted] = await db
      .delete(projects)
      .where(and(eq(projects.id, id), eq(projects.ownerUid, ownerUid)))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteProject:', error);
    throw new AgencyDbError('No se pudo eliminar el proyecto.', { cause: error });
  }
}

export async function listPayments(ownerUid: string, status = '') {
  try {
    const conditions = [eq(payments.ownerUid, ownerUid)];
    if (status && status !== 'Todos') {
      conditions.push(eq(payments.status, status));
    }

    return await db
      .select({
        id: payments.id,
        ownerUid: payments.ownerUid,
        projectId: payments.projectId,
        projectTitle: projects.title,
        clientId: payments.clientId,
        clientName: clients.name,
        clientCompany: clients.company,
        concept: payments.concept,
        amount: payments.amount,
        method: payments.method,
        status: payments.status,
        paidDate: payments.paidDate,
        createdAt: payments.createdAt,
      })
      .from(payments)
      .leftJoin(projects, eq(payments.projectId, projects.id))
      .leftJoin(clients, eq(payments.clientId, clients.id))
      .where(and(...conditions))
      .orderBy(desc(payments.createdAt));
  } catch (error) {
    console.error('Database error in listPayments:', error);
    throw new AgencyDbError('No se pudieron cargar los pagos.', { cause: error });
  }
}

export async function createPayment(ownerUid: string, input: PaymentInput) {
  try {
    const [proj] = await db
      .select({ id: projects.id, clientId: projects.clientId })
      .from(projects)
      .where(and(eq(projects.id, input.projectId), eq(projects.ownerUid, ownerUid)));
    if (!proj) {
      throw new AgencyDbError('El proyecto seleccionado no existe.');
    }

    const status = input.status ?? 'Pendiente';
    const paidDate =
      status === 'Pagado'
        ? input.paidDate?.trim() || new Date().toISOString().slice(0, 10)
        : (input.paidDate ?? '').trim();

    const [row] = await db
      .insert(payments)
      .values({
        ownerUid,
        projectId: input.projectId,
        clientId: input.clientId ?? proj.clientId ?? null,
        concept: input.concept.trim(),
        amount: Math.max(1, Math.round(input.amount)),
        method: input.method ?? 'Transferencia',
        status,
        paidDate,
      })
      .returning();

    await recalculateProjectPaidAmount(ownerUid, input.projectId);
    return row;
  } catch (error) {
    if (error instanceof AgencyDbError) throw error;
    console.error('Database error in createPayment:', error);
    throw new AgencyDbError('No se pudo registrar el pago.', { cause: error });
  }
}

export async function updatePayment(
  ownerUid: string,
  id: number,
  input: Partial<PaymentInput>,
) {
  try {
    const [existing] = await db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), eq(payments.ownerUid, ownerUid)));
    if (!existing) return null;

    const nextStatus = input.status ?? existing.status;
    const updates: Record<string, unknown> = {};
    if (input.concept !== undefined) updates['concept'] = input.concept.trim();
    if (input.amount !== undefined) updates['amount'] = Math.max(1, Math.round(input.amount));
    if (input.method !== undefined) updates['method'] = input.method;
    if (input.status !== undefined) updates['status'] = nextStatus;
    if (input.paidDate !== undefined) {
      updates['paidDate'] = input.paidDate.trim();
    } else if (nextStatus === 'Pagado' && !existing.paidDate) {
      updates['paidDate'] = new Date().toISOString().slice(0, 10);
    } else if (nextStatus !== 'Pagado') {
      updates['paidDate'] = '';
    }

    const [row] = await db
      .update(payments)
      .set(updates)
      .where(and(eq(payments.id, id), eq(payments.ownerUid, ownerUid)))
      .returning();

    await recalculateProjectPaidAmount(ownerUid, existing.projectId);
    return row ?? null;
  } catch (error) {
    console.error('Database error in updatePayment:', error);
    throw new AgencyDbError('No se pudo actualizar el pago.', { cause: error });
  }
}

export async function deletePayment(ownerUid: string, id: number) {
  try {
    const [deleted] = await db
      .delete(payments)
      .where(and(eq(payments.id, id), eq(payments.ownerUid, ownerUid)))
      .returning();
    if (deleted) {
      await recalculateProjectPaidAmount(ownerUid, deleted.projectId);
    }
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deletePayment:', error);
    throw new AgencyDbError('No se pudo eliminar el pago.', { cause: error });
  }
}

export async function getDashboardSummary(ownerUid: string) {
  try {
    const [clientRows, projectRows, paymentRows, leadRows] = await Promise.all([
      db.select().from(clients).where(eq(clients.ownerUid, ownerUid)),
      db.select().from(projects).where(eq(projects.ownerUid, ownerUid)),
      db.select().from(payments).where(eq(payments.ownerUid, ownerUid)),
      db.select().from(leads).orderBy(desc(leads.createdAt)),
    ]);

    const totalCollected = paymentRows
      .filter((p) => p.status === 'Pagado')
      .reduce((sum, p) => sum + p.amount, 0);

    const pendingBalance = paymentRows
      .filter((p) => p.status !== 'Pagado')
      .reduce((sum, p) => sum + p.amount, 0);

    const totalPipeline = projectRows.reduce((sum, p) => sum + p.budget, 0);
    const activeProjects = projectRows.filter((p) => p.status !== 'Lanzado').length;
    const newLeads = leadRows.filter((l) => l.status === 'Nueva').length;

    const statusBuckets = ['Descubrimiento', 'Diseño UI/UX', 'Desarrollo', 'Revisión', 'Lanzado'];
    const projectsByStatus = statusBuckets.map((status) => ({
      name: status,
      count: projectRows.filter((p) => p.status === status).length,
    }));

    const monthNames = ['Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const currentMonthIdx = new Date().getMonth();
    const collectedByMonth = new Map<string, { collected: number; pending: number }>();

    for (let i = 5; i >= 0; i--) {
      const idx = (currentMonthIdx - i + 12) % 12;
      const labels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      collectedByMonth.set(labels[idx] ?? monthNames[5 - i] ?? 'Mes', {
        collected: 0,
        pending: 0,
      });
    }

    const keys = Array.from(collectedByMonth.keys());
    const lastKey = keys[keys.length - 1] ?? 'Dic';

    for (const p of paymentRows) {
      let label = lastKey;
      if (p.paidDate && /^\d{4}-\d{2}/.test(p.paidDate)) {
        const m = Number(p.paidDate.slice(5, 7)) - 1;
        const labels = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
        const candidate = labels[m];
        if (candidate && collectedByMonth.has(candidate)) {
          label = candidate;
        }
      }
      const bucket = collectedByMonth.get(label);
      if (bucket) {
        if (p.status === 'Pagado') {
          bucket.collected += p.amount;
        } else {
          bucket.pending += p.amount;
        }
      }
    }

    const revenueSeries = keys.map((month) => ({
      month,
      cobrado: collectedByMonth.get(month)?.collected ?? 0,
      pendiente: collectedByMonth.get(month)?.pending ?? 0,
    }));

    return {
      kpis: {
        totalCollected,
        pendingBalance,
        totalPipeline,
        activeProjects,
        totalClients: clientRows.length,
        newLeads,
        totalLeads: leadRows.length,
      },
      revenueSeries,
      projectsByStatus,
      recentLeads: leadRows.slice(0, 5),
      upcomingProjects: projectRows
        .filter((p) => p.status !== 'Lanzado')
        .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
        .slice(0, 5),
    };
  } catch (error) {
    console.error('Database error in getDashboardSummary:', error);
    throw new AgencyDbError('No se pudieron calcular las métricas del panel.', { cause: error });
  }
}

export async function seedSampleAgencyData(ownerUid: string) {
  try {
    return await db.transaction(async (tx) => {
      const existingClients = await tx
        .select({ id: clients.id })
        .from(clients)
        .where(eq(clients.ownerUid, ownerUid));

      if (existingClients.length > 0) {
        return { seeded: false, message: 'Tu panel ya tiene clientes registrados.' };
      }

      const insertedClients = await tx
        .insert(clients)
        .values([
          {
            ownerUid,
            name: 'Valentina Morales',
            company: 'Stacey Cakes',
            email: 'hola@staceycakes.com',
            phone: '+58 412 555 0142',
            sector: 'Pastelería & E-commerce',
            location: 'Caracas, Venezuela',
            status: 'Activo',
            notes: 'Renovación de catálogo y pedidos directos por WhatsApp.',
          },
          {
            ownerUid,
            name: 'Carlos Mendoza',
            company: 'Nexus Global Systems',
            email: 'cmendoza@nexusglobal.io',
            phone: '+57 310 555 0189',
            sector: 'Consultoría B2B',
            location: 'Bogotá, Colombia',
            status: 'Activo',
            notes: 'Requiere SEO técnico avanzado y versión inglés/español.',
          },
          {
            ownerUid,
            name: 'Sofía Ramírez',
            company: 'Aura Software',
            email: 'sofia@aurasoftware.app',
            phone: '+52 55 4123 0910',
            sector: 'SaaS & Productividad',
            location: 'CDMX, México',
            status: 'Activo',
            notes: 'Landing de alta conversión para campaña Q1.',
          },
          {
            ownerUid,
            name: 'Mateo Herrera',
            company: 'Vanguard Infra',
            email: 'mherrera@vanguardinfra.com',
            phone: '+34 612 345 678',
            sector: 'Ingeniería Cloud',
            location: 'Madrid, España',
            status: 'En pausa',
            notes: 'Pendiente de aprobación de contenidos corporativos.',
          },
        ])
        .returning();

      const [c1, c2, c3, c4] = insertedClients;
      const insertedProjects = await tx
        .insert(projects)
        .values([
          {
            ownerUid,
            clientId: c1.id,
            title: 'Stacey Cakes — Catálogo & Pedidos',
            plan: 'Pro Corporate',
            category: 'E-Commerce',
            status: 'Lanzado',
            progress: 100,
            budget: 145,
            paidAmount: 145,
            dueDate: '2026-10-18',
            summary: 'Catálogo interactivo con galería de productos y checkout por WhatsApp.',
          },
          {
            ownerUid,
            clientId: c2.id,
            title: 'Nexus Global — Portal Corporativo',
            plan: 'Enterprise / Cloud',
            category: 'Sitio Corporativo',
            status: 'Desarrollo',
            progress: 72,
            budget: 195,
            paidAmount: 98,
            dueDate: '2026-12-30',
            summary: 'Sitio bilingüe con arquitectura optimizada y panel de casos de éxito.',
          },
          {
            ownerUid,
            clientId: c3.id,
            title: 'Aura Software — Landing SaaS',
            plan: 'Essential',
            category: 'Landing Page',
            status: 'Revisión',
            progress: 88,
            budget: 95,
            paidAmount: 48,
            dueDate: '2026-12-22',
            summary: 'Página enfocada en captura de demos con animaciones fluidas.',
          },
          {
            ownerUid,
            clientId: c4.id,
            title: 'Vanguard Infra — Dashboard Interno',
            plan: 'Enterprise / Cloud',
            category: 'Plataforma & Cloud',
            status: 'Diseño UI/UX',
            progress: 35,
            budget: 210,
            paidAmount: 105,
            dueDate: '2027-01-15',
            summary: 'Interfaz administrativa para métricas y gestión de nodos.',
          },
        ])
        .returning();

      const [p1, p2, p3, p4] = insertedProjects;
      await tx.insert(payments).values([
        {
          ownerUid,
          projectId: p1.id,
          clientId: c1.id,
          concept: 'Anticipo inicial (50%)',
          amount: 73,
          method: 'PayPal',
          status: 'Pagado',
          paidDate: '2026-09-25',
        },
        {
          ownerUid,
          projectId: p1.id,
          clientId: c1.id,
          concept: 'Saldo contra entrega (50%)',
          amount: 72,
          method: 'PayPal',
          status: 'Pagado',
          paidDate: '2026-10-18',
        },
        {
          ownerUid,
          projectId: p2.id,
          clientId: c2.id,
          concept: 'Anticipo inicial (50%)',
          amount: 98,
          method: 'Binance Pay',
          status: 'Pagado',
          paidDate: '2026-11-12',
        },
        {
          ownerUid,
          projectId: p2.id,
          clientId: c2.id,
          concept: 'Saldo contra entrega (50%)',
          amount: 97,
          method: 'Binance Pay',
          status: 'Pendiente',
          paidDate: '',
        },
        {
          ownerUid,
          projectId: p3.id,
          clientId: c3.id,
          concept: 'Anticipo inicial (50%)',
          amount: 48,
          method: 'Transferencia',
          status: 'Pagado',
          paidDate: '2026-12-03',
        },
        {
          ownerUid,
          projectId: p3.id,
          clientId: c3.id,
          concept: 'Saldo contra entrega (50%)',
          amount: 47,
          method: 'Transferencia',
          status: 'Pendiente',
          paidDate: '',
        },
        {
          ownerUid,
          projectId: p4.id,
          clientId: c4.id,
          concept: 'Anticipo inicial (50%)',
          amount: 105,
          method: 'Stripe / Tarjeta',
          status: 'Pagado',
          paidDate: '2026-12-10',
        },
      ]);

      const existingLeads = await tx.select({ id: leads.id }).from(leads);
      if (existingLeads.length === 0) {
        await tx.insert(leads).values([
          {
            source: 'cotizador',
            name: 'Camila Duarte',
            email: 'camila@novaclinica.com',
            phone: '+57 300 444 9821',
            company: 'Nova Clínica Dental',
            sector: 'Salud & Estética',
            location: 'Medellín, Colombia',
            planName: 'Pro Corporate',
            addons: 'SEO Técnico Avanzado, Página Extra Adicional',
            isExpress: false,
            estimatedTotal: 125,
            timeline: 'Estándar (10–15 días)',
            details: 'Web institucional con agenda de citas conectada a WhatsApp.',
            status: 'Nueva',
          },
          {
            source: 'get-started',
            name: 'Diego Paredes',
            email: 'diego@kinetixgym.mx',
            phone: '+52 81 2003 1190',
            company: 'Kinetix Studio',
            sector: 'Fitness & Bienestar',
            location: 'Monterrey, México',
            planName: 'Enterprise / Cloud',
            addons: 'Pasarela de Pagos (Stripe/PayPal)',
            isExpress: true,
            estimatedTotal: 231,
            timeline: 'Express (5–7 días)',
            details: 'Sistema de membresías con panel para entrenadores y cobros recurrentes.',
            status: 'Contactada',
          },
          {
            source: 'contacto',
            name: 'Lucía Benítez',
            email: 'lucia@atelierverde.es',
            phone: '+34 654 221 098',
            company: 'Atelier Verde',
            sector: 'Arquitectura',
            location: 'Valencia, España',
            planName: 'Por definir',
            addons: '',
            isExpress: false,
            estimatedTotal: 0,
            timeline: 'Por coordinar',
            details: 'Buscamos rediseñar nuestro portafolio con imágenes en pantalla completa.',
            status: 'Nueva',
          },
        ]);
      }

      return { seeded: true, message: 'Datos de ejemplo cargados correctamente.' };
    });
  } catch (error) {
    console.error('Database error in seedSampleAgencyData:', error);
    throw new AgencyDbError('No se pudieron cargar los datos de ejemplo.', { cause: error });
  }
}

// ---------- Public & Editable Catalog (Portfolio Projects, Plans, Add-ons) ----------

export interface PortfolioItemInput {
  title: string;
  client?: string;
  category?: string;
  year?: string;
  highlightMetric?: string;
  secondaryMetric?: string;
  imageUrl?: string;
  mockupType?: string;
  summary?: string;
  challenge?: string;
  solution?: string;
  stack?: string[];
  results?: string[];
  sortOrder?: number;
}

export interface AgencyPlanInput {
  name: string;
  tagline?: string;
  projectPrice: number;
  monthlyPrice: number;
  featured?: boolean;
  deliveryDays?: string;
  supportDays?: string;
  idealFor?: string;
  features?: string[];
  sortOrder?: number;
}

export interface AgencyAddonInput {
  name: string;
  description?: string;
  price: number;
  sortOrder?: number;
}

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'item'}-${Date.now().toString(36)}`;
}

function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function mapPortfolioRow(row: typeof portfolioItems.$inferSelect) {
  return {
    dbId: row.id,
    id: row.slug,
    title: row.title,
    client: row.client,
    category: row.category as
      | 'E-Commerce'
      | 'Sitio Corporativo'
      | 'Landing Page'
      | 'Plataforma & Cloud',
    year: row.year,
    highlightMetric: row.highlightMetric,
    secondaryMetric: row.secondaryMetric,
    imageUrl: row.imageUrl || undefined,
    mockupType: (row.mockupType || undefined) as 'saas' | 'metrics' | 'editorial' | undefined,
    summary: row.summary,
    challenge: row.challenge,
    solution: row.solution,
    stack: splitLines(row.stack),
    results: splitLines(row.results),
    sortOrder: row.sortOrder,
  };
}

function mapPlanRow(row: typeof agencyPlans.$inferSelect) {
  return {
    dbId: row.id,
    id: row.planKey,
    name: row.name,
    tagline: row.tagline,
    projectPrice: row.projectPrice,
    monthlyPrice: row.monthlyPrice,
    featured: row.featured,
    deliveryDays: row.deliveryDays,
    supportDays: row.supportDays,
    idealFor: row.idealFor,
    features: splitLines(row.features),
    sortOrder: row.sortOrder,
  };
}

function mapAddonRow(row: typeof agencyAddons.$inferSelect) {
  return {
    dbId: row.id,
    id: row.addonKey,
    name: row.name,
    description: row.description,
    price: row.price,
    sortOrder: row.sortOrder,
  };
}

export async function getPublicCatalog() {
  try {
    const [pRows, planRows, addonRows] = await Promise.all([
      db
        .select()
        .from(portfolioItems)
        .orderBy(asc(portfolioItems.sortOrder), desc(portfolioItems.createdAt)),
      db
        .select()
        .from(agencyPlans)
        .orderBy(asc(agencyPlans.sortOrder), asc(agencyPlans.id)),
      db
        .select()
        .from(agencyAddons)
        .orderBy(asc(agencyAddons.sortOrder), asc(agencyAddons.id)),
    ]);

    return {
      projects: pRows.map(mapPortfolioRow),
      plans: planRows.map(mapPlanRow),
      addons: addonRows.map(mapAddonRow),
    };
  } catch (error) {
    console.error('Database error in getPublicCatalog:', error);
    throw new AgencyDbError('No se pudo cargar el catálogo público.', { cause: error });
  }
}

export async function createPortfolioItem(input: PortfolioItemInput) {
  try {
    const [row] = await db
      .insert(portfolioItems)
      .values({
        slug: slugify(input.title),
        title: input.title.trim(),
        client: (input.client ?? '').trim(),
        category: input.category ?? 'Sitio Corporativo',
        year: (input.year ?? String(new Date().getFullYear())).trim(),
        highlightMetric: (input.highlightMetric ?? '').trim(),
        secondaryMetric: (input.secondaryMetric ?? '').trim(),
        imageUrl: (input.imageUrl ?? '').trim(),
        mockupType: (input.mockupType ?? '').trim(),
        summary: (input.summary ?? '').trim(),
        challenge: (input.challenge ?? '').trim(),
        solution: (input.solution ?? '').trim(),
        stack: (input.stack ?? []).map((s) => s.trim()).filter(Boolean).join('\n'),
        results: (input.results ?? []).map((s) => s.trim()).filter(Boolean).join('\n'),
        sortOrder: Number.isFinite(input.sortOrder) ? Math.round(input.sortOrder ?? 0) : 10,
      })
      .returning();
    return mapPortfolioRow(row);
  } catch (error) {
    console.error('Database error in createPortfolioItem:', error);
    throw new AgencyDbError('No se pudo crear el proyecto del portafolio.', { cause: error });
  }
}

export async function updatePortfolioItem(id: number, input: Partial<PortfolioItemInput>) {
  try {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.title !== undefined) updates['title'] = input.title.trim();
    if (input.client !== undefined) updates['client'] = input.client.trim();
    if (input.category !== undefined) updates['category'] = input.category;
    if (input.year !== undefined) updates['year'] = input.year.trim();
    if (input.highlightMetric !== undefined) updates['highlightMetric'] = input.highlightMetric.trim();
    if (input.secondaryMetric !== undefined) updates['secondaryMetric'] = input.secondaryMetric.trim();
    if (input.imageUrl !== undefined) updates['imageUrl'] = input.imageUrl.trim();
    if (input.mockupType !== undefined) updates['mockupType'] = input.mockupType.trim();
    if (input.summary !== undefined) updates['summary'] = input.summary.trim();
    if (input.challenge !== undefined) updates['challenge'] = input.challenge.trim();
    if (input.solution !== undefined) updates['solution'] = input.solution.trim();
    if (input.stack !== undefined)
      updates['stack'] = input.stack.map((s) => s.trim()).filter(Boolean).join('\n');
    if (input.results !== undefined)
      updates['results'] = input.results.map((s) => s.trim()).filter(Boolean).join('\n');
    if (input.sortOrder !== undefined) updates['sortOrder'] = Math.round(input.sortOrder);

    const [row] = await db
      .update(portfolioItems)
      .set(updates)
      .where(eq(portfolioItems.id, id))
      .returning();
    return row ? mapPortfolioRow(row) : null;
  } catch (error) {
    console.error('Database error in updatePortfolioItem:', error);
    throw new AgencyDbError('No se pudo actualizar el proyecto del portafolio.', { cause: error });
  }
}

export async function deletePortfolioItem(id: number) {
  try {
    const [deleted] = await db
      .delete(portfolioItems)
      .where(eq(portfolioItems.id, id))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deletePortfolioItem:', error);
    throw new AgencyDbError('No se pudo eliminar el proyecto del portafolio.', { cause: error });
  }
}

export async function createAgencyPlan(input: AgencyPlanInput) {
  try {
    const [row] = await db
      .insert(agencyPlans)
      .values({
        planKey: slugify(input.name),
        name: input.name.trim(),
        tagline: (input.tagline ?? '').trim(),
        projectPrice: Math.max(0, Math.round(input.projectPrice)),
        monthlyPrice: Math.max(0, Math.round(input.monthlyPrice)),
        featured: Boolean(input.featured),
        deliveryDays: (input.deliveryDays ?? '10 – 15 días').trim(),
        supportDays: (input.supportDays ?? '15 días de soporte incluido').trim(),
        idealFor: (input.idealFor ?? '').trim(),
        features: (input.features ?? []).map((f) => f.trim()).filter(Boolean).join('\n'),
        sortOrder: Number.isFinite(input.sortOrder) ? Math.round(input.sortOrder ?? 10) : 10,
      })
      .returning();
    return mapPlanRow(row);
  } catch (error) {
    console.error('Database error in createAgencyPlan:', error);
    throw new AgencyDbError('No se pudo crear el plan.', { cause: error });
  }
}

export async function updateAgencyPlan(id: number, input: Partial<AgencyPlanInput>) {
  try {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.name !== undefined) updates['name'] = input.name.trim();
    if (input.tagline !== undefined) updates['tagline'] = input.tagline.trim();
    if (input.projectPrice !== undefined)
      updates['projectPrice'] = Math.max(0, Math.round(input.projectPrice));
    if (input.monthlyPrice !== undefined)
      updates['monthlyPrice'] = Math.max(0, Math.round(input.monthlyPrice));
    if (input.featured !== undefined) updates['featured'] = Boolean(input.featured);
    if (input.deliveryDays !== undefined) updates['deliveryDays'] = input.deliveryDays.trim();
    if (input.supportDays !== undefined) updates['supportDays'] = input.supportDays.trim();
    if (input.idealFor !== undefined) updates['idealFor'] = input.idealFor.trim();
    if (input.features !== undefined)
      updates['features'] = input.features.map((f) => f.trim()).filter(Boolean).join('\n');
    if (input.sortOrder !== undefined) updates['sortOrder'] = Math.round(input.sortOrder);

    const [row] = await db
      .update(agencyPlans)
      .set(updates)
      .where(eq(agencyPlans.id, id))
      .returning();
    return row ? mapPlanRow(row) : null;
  } catch (error) {
    console.error('Database error in updateAgencyPlan:', error);
    throw new AgencyDbError('No se pudo actualizar el plan.', { cause: error });
  }
}

export async function deleteAgencyPlan(id: number) {
  try {
    const [deleted] = await db.delete(agencyPlans).where(eq(agencyPlans.id, id)).returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteAgencyPlan:', error);
    throw new AgencyDbError('No se pudo eliminar el plan.', { cause: error });
  }
}

export async function createAgencyAddon(input: AgencyAddonInput) {
  try {
    const [row] = await db
      .insert(agencyAddons)
      .values({
        addonKey: slugify(input.name),
        name: input.name.trim(),
        description: (input.description ?? '').trim(),
        price: Math.max(0, Math.round(input.price)),
        sortOrder: Number.isFinite(input.sortOrder) ? Math.round(input.sortOrder ?? 10) : 10,
      })
      .returning();
    return mapAddonRow(row);
  } catch (error) {
    console.error('Database error in createAgencyAddon:', error);
    throw new AgencyDbError('No se pudo crear el complemento.', { cause: error });
  }
}

export async function updateAgencyAddon(id: number, input: Partial<AgencyAddonInput>) {
  try {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (input.name !== undefined) updates['name'] = input.name.trim();
    if (input.description !== undefined) updates['description'] = input.description.trim();
    if (input.price !== undefined) updates['price'] = Math.max(0, Math.round(input.price));
    if (input.sortOrder !== undefined) updates['sortOrder'] = Math.round(input.sortOrder);

    const [row] = await db
      .update(agencyAddons)
      .set(updates)
      .where(eq(agencyAddons.id, id))
      .returning();
    return row ? mapAddonRow(row) : null;
  } catch (error) {
    console.error('Database error in updateAgencyAddon:', error);
    throw new AgencyDbError('No se pudo actualizar el complemento.', { cause: error });
  }
}

export async function deleteAgencyAddon(id: number) {
  try {
    const [deleted] = await db.delete(agencyAddons).where(eq(agencyAddons.id, id)).returning();
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteAgencyAddon:', error);
    throw new AgencyDbError('No se pudo eliminar el complemento.', { cause: error });
  }
}
