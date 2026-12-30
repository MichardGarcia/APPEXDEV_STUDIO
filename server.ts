import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  AgencyDbError,
  convertLeadToClientAndProject,
  createClient,
  createPayment,
  createProject,
  createPublicLead,
  deleteClient,
  deleteLead,
  deletePayment,
  deleteProject,
  getDashboardSummary,
  listClients,
  listLeads,
  listPayments,
  listProjects,
  seedSampleAgencyData,
  updateClient,
  updateLeadStatus,
  updatePayment,
  updateProject,
  upsertUser,
} from './src/db/agency.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const app = express();
const PORT = Number(process.env['PORT'] ?? 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

app.use(express.json({ limit: '1mb' }));

const publicLeadSchema = z.object({
  source: z.enum(['cotizador', 'get-started', 'contacto']),
  name: z.string().trim().min(2, 'Ingresa tu nombre').max(120),
  email: z.string().trim().email('Ingresa un correo electrónico válido').max(180),
  phone: z.string().trim().max(60).optional().default(''),
  company: z.string().trim().max(140).optional().default(''),
  sector: z.string().trim().max(120).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  planName: z.string().trim().max(120).optional().default('Por definir'),
  addons: z.string().trim().max(500).optional().default(''),
  isExpress: z.boolean().optional().default(false),
  estimatedTotal: z.number().finite().min(0).max(500000).optional().default(0),
  timeline: z.string().trim().max(120).optional().default(''),
  details: z.string().trim().max(2500).optional().default(''),
});

const leadStatusSchema = z.object({
  status: z.enum(['Nueva', 'Contactada', 'Convertida', 'Archivada']),
});

const clientSchema = z.object({
  name: z.string().trim().min(2, 'Nombre obligatorio').max(120),
  company: z.string().trim().max(140).optional(),
  email: z.string().trim().email('Correo inválido').max(180),
  phone: z.string().trim().max(60).optional(),
  sector: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional(),
  status: z.enum(['Prospecto', 'Activo', 'En pausa', 'Cerrado']).optional(),
  notes: z.string().trim().max(2000).optional(),
});

const projectSchema = z.object({
  clientId: z.number().int().positive().nullable().optional(),
  title: z.string().trim().min(2, 'Título obligatorio').max(160),
  plan: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  status: z
    .enum(['Descubrimiento', 'Diseño UI/UX', 'Desarrollo', 'Revisión', 'Lanzado'])
    .optional(),
  progress: z.number().min(0).max(100).optional(),
  budget: z.number().min(0).max(500000).optional(),
  paidAmount: z.number().min(0).max(500000).optional(),
  dueDate: z.string().trim().max(30).optional(),
  summary: z.string().trim().max(2000).optional(),
});

const paymentSchema = z.object({
  projectId: z.number().int().positive(),
  clientId: z.number().int().positive().nullable().optional(),
  concept: z.string().trim().min(2, 'Concepto obligatorio').max(180),
  amount: z.number().min(1, 'El monto debe ser mayor a 0').max(500000),
  method: z.enum(['Transferencia', 'PayPal', 'Binance Pay', 'Stripe / Tarjeta', 'Zelle']).optional(),
  status: z.enum(['Pendiente', 'Pagado']).optional(),
  paidDate: z.string().trim().max(30).optional(),
});

function parseId(raw: string | string[] | undefined): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val || !/^\d+$/.test(val)) return null;
  const num = Number(val);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function sendError(res: Response, error: unknown, fallback = 'Error interno del servidor.') {
  if (error instanceof z.ZodError) {
    res.status(400).json({ error: error.issues[0]?.message ?? 'Datos inválidos.' });
    return;
  }
  if (error instanceof AgencyDbError) {
    res.status(500).json({ error: error.message });
    return;
  }
  console.error('Unhandled API error:', error);
  res.status(500).json({ error: fallback });
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Public endpoint: captures quotes, get-started briefs, and contact messages into Cloud SQL
app.post('/api/public/leads', async (req: Request, res: Response) => {
  try {
    const parsed = publicLeadSchema.parse(req.body);
    const lead = await createPublicLead(parsed);
    res.status(201).json({ lead });
  } catch (error) {
    sendError(res, error, 'No se pudo enviar tu solicitud.');
  }
});

// Protected admin routes (Firebase Google Auth)
app.use('/api/admin', requireAuth, async (req: AuthRequest, res: Response, next) => {
  try {
    const user = req.user;
    if (user?.uid && user?.email) {
      await upsertUser(user.uid, user.email, user.name ?? '');
    }
    next();
  } catch (error) {
    sendError(res, error);
  }
});

app.get('/api/admin/summary', async (req: AuthRequest, res: Response) => {
  try {
    const summary = await getDashboardSummary(req.user!.uid);
    res.json(summary);
  } catch (error) {
    sendError(res, error);
  }
});

app.post('/api/admin/seed', async (req: AuthRequest, res: Response) => {
  try {
    const result = await seedSampleAgencyData(req.user!.uid);
    res.json(result);
  } catch (error) {
    sendError(res, error);
  }
});

// Leads
app.get('/api/admin/leads', async (req: AuthRequest, res: Response) => {
  try {
    const search = typeof req.query['search'] === 'string' ? req.query['search'] : '';
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : '';
    const data = await listLeads(search, status);
    res.json({ leads: data });
  } catch (error) {
    sendError(res, error);
  }
});

app.patch('/api/admin/leads/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const { status } = leadStatusSchema.parse(req.body);
    const updated = await updateLeadStatus(id, status);
    if (!updated) {
      res.status(404).json({ error: 'Lead no encontrado.' });
      return;
    }
    res.json({ lead: updated });
  } catch (error) {
    sendError(res, error);
  }
});

app.delete('/api/admin/leads/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const deleted = await deleteLead(id);
    if (!deleted) {
      res.status(404).json({ error: 'Lead no encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    sendError(res, error);
  }
});

app.post('/api/admin/leads/:id/convert', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const result = await convertLeadToClientAndProject(req.user!.uid, id);
    if (!result) {
      res.status(404).json({ error: 'Lead no encontrado.' });
      return;
    }
    res.json(result);
  } catch (error) {
    sendError(res, error);
  }
});

// Clients
app.get('/api/admin/clients', async (req: AuthRequest, res: Response) => {
  try {
    const search = typeof req.query['search'] === 'string' ? req.query['search'] : '';
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : '';
    const data = await listClients(req.user!.uid, search, status);
    res.json({ clients: data });
  } catch (error) {
    sendError(res, error);
  }
});

app.post('/api/admin/clients', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = clientSchema.parse(req.body);
    const client = await createClient(req.user!.uid, parsed);
    res.status(201).json({ client });
  } catch (error) {
    sendError(res, error);
  }
});

app.patch('/api/admin/clients/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const parsed = clientSchema.partial().parse(req.body);
    const updated = await updateClient(req.user!.uid, id, parsed);
    if (!updated) {
      res.status(404).json({ error: 'Cliente no encontrado.' });
      return;
    }
    res.json({ client: updated });
  } catch (error) {
    sendError(res, error);
  }
});

app.delete('/api/admin/clients/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const deleted = await deleteClient(req.user!.uid, id);
    if (!deleted) {
      res.status(404).json({ error: 'Cliente no encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    sendError(res, error);
  }
});

// Projects
app.get('/api/admin/projects', async (req: AuthRequest, res: Response) => {
  try {
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : '';
    const data = await listProjects(req.user!.uid, status);
    res.json({ projects: data });
  } catch (error) {
    sendError(res, error);
  }
});

app.post('/api/admin/projects', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = projectSchema.parse(req.body);
    const project = await createProject(req.user!.uid, parsed);
    res.status(201).json({ project });
  } catch (error) {
    sendError(res, error);
  }
});

app.patch('/api/admin/projects/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const parsed = projectSchema.partial().parse(req.body);
    const updated = await updateProject(req.user!.uid, id, parsed);
    if (!updated) {
      res.status(404).json({ error: 'Proyecto no encontrado.' });
      return;
    }
    res.json({ project: updated });
  } catch (error) {
    sendError(res, error);
  }
});

app.delete('/api/admin/projects/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const deleted = await deleteProject(req.user!.uid, id);
    if (!deleted) {
      res.status(404).json({ error: 'Proyecto no encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    sendError(res, error);
  }
});

// Payments
app.get('/api/admin/payments', async (req: AuthRequest, res: Response) => {
  try {
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : '';
    const data = await listPayments(req.user!.uid, status);
    res.json({ payments: data });
  } catch (error) {
    sendError(res, error);
  }
});

app.post('/api/admin/payments', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = paymentSchema.parse(req.body);
    const payment = await createPayment(req.user!.uid, parsed);
    res.status(201).json({ payment });
  } catch (error) {
    sendError(res, error);
  }
});

app.patch('/api/admin/payments/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const parsed = paymentSchema.partial().parse(req.body);
    const updated = await updatePayment(req.user!.uid, id, parsed);
    if (!updated) {
      res.status(404).json({ error: 'Pago no encontrado.' });
      return;
    }
    res.json({ payment: updated });
  } catch (error) {
    sendError(res, error);
  }
});

app.delete('/api/admin/payments/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = parseId(req.params['id']);
    if (!id) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }
    const deleted = await deletePayment(req.user!.uid, id);
    if (!deleted) {
      res.status(404).json({ error: 'Pago no encontrado.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    sendError(res, error);
  }
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Ruta API no encontrada.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Appex Studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
