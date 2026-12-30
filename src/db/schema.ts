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
