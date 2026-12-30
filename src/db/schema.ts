import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('owner'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const clients = pgTable('clients', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  name: text('name').notNull(),
  company: text('company').notNull().default(''),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  sector: text('sector').notNull().default(''),
  location: text('location').notNull().default(''),
  status: text('status').notNull().default('Prospecto'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  clientId: integer('client_id')
    .references(() => clients.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  plan: text('plan').notNull().default('Pro Corporate'),
  category: text('category').notNull().default('Sitio Corporativo'),
  status: text('status').notNull().default('Descubrimiento'),
  progress: integer('progress').notNull().default(10),
  budget: integer('budget').notNull().default(90),
  paidAmount: integer('paid_amount').notNull().default(0),
  dueDate: text('due_date').notNull().default(''),
  summary: text('summary').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const leads = pgTable('leads', {
  id: serial('id').primaryKey(),
  source: text('source').notNull().default('contacto'),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  company: text('company').notNull().default(''),
  sector: text('sector').notNull().default(''),
  location: text('location').notNull().default(''),
  planName: text('plan_name').notNull().default('Por definir'),
  addons: text('addons').notNull().default(''),
  isExpress: boolean('is_express').notNull().default(false),
  estimatedTotal: integer('estimated_total').notNull().default(0),
  timeline: text('timeline').notNull().default(''),
  details: text('details').notNull().default(''),
  status: text('status').notNull().default('Nueva'),
  convertedClientId: integer('converted_client_id')
    .references(() => clients.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  clientId: integer('client_id')
    .references(() => clients.id, { onDelete: 'set null' }),
  concept: text('concept').notNull(),
  amount: integer('amount').notNull(),
  method: text('method').notNull().default('Transferencia'),
  status: text('status').notNull().default('Pendiente'),
  paidDate: text('paid_date').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const clientsRelations = relations(clients, ({ many }) => ({
  projects: many(projects),
  payments: many(payments),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  client: one(clients, {
    fields: [projects.clientId],
    references: [clients.id],
  }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  project: one(projects, {
    fields: [payments.projectId],
    references: [projects.id],
  }),
  client: one(clients, {
    fields: [payments.clientId],
    references: [clients.id],
  }),
}));

export const portfolioItems = pgTable('portfolio_items', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  client: text('client').notNull().default(''),
  category: text('category').notNull().default('Sitio Corporativo'),
  year: text('year').notNull().default('2026'),
  highlightMetric: text('highlight_metric').notNull().default(''),
  secondaryMetric: text('secondary_metric').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  mockupType: text('mockup_type').notNull().default(''),
  summary: text('summary').notNull().default(''),
  challenge: text('challenge').notNull().default(''),
  solution: text('solution').notNull().default(''),
  stack: text('stack').notNull().default(''),
  results: text('results').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const agencyPlans = pgTable('agency_plans', {
  id: serial('id').primaryKey(),
  planKey: text('plan_key').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline').notNull().default(''),
  projectPrice: integer('project_price').notNull().default(60),
  monthlyPrice: integer('monthly_price').notNull().default(12),
  featured: boolean('featured').notNull().default(false),
  deliveryDays: text('delivery_days').notNull().default('10 – 15 días'),
  supportDays: text('support_days').notNull().default('15 días de soporte incluido'),
  idealFor: text('ideal_for').notNull().default(''),
  features: text('features').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const agencyAddons = pgTable('agency_addons', {
  id: serial('id').primaryKey(),
  addonKey: text('addon_key').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  price: integer('price').notNull().default(15),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
