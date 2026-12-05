import { sql } from 'drizzle-orm';
import { date, jsonb, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// SQL migrations are authoritative for checks, foreign keys, grants, and policies.
const owner = () => uuid('user_id').notNull().default(sql`auth.uid()`);
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const candidateProfiles = pgTable('candidate_profiles', {
  userId: owner().primaryKey(),
  details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
});

export const savedJobs = pgTable('saved_jobs', {
  userId: owner(),
  source: text('source').notNull(),
  sourceId: text('source_id').notNull(),
  createdAt: createdAt(),
}, (table) => [primaryKey({ columns: [table.userId, table.source, table.sourceId] })]);

export const jobApplications = pgTable('job_applications', {
  userId: owner(),
  id: uuid('id').notNull().defaultRandom(),
  role: text('role').notNull(),
  employer: text('employer').notNull(),
  status: text('status', { enum: ['Saved', 'Applied', 'Interviewing', 'Offer', 'Closed'] }).notNull().default('Saved'),
  location: text('location'),
  listingUrl: text('listing_url'),
  nextAction: text('next_action'),
  followUpDate: date('follow_up_date'),
  createdAt: createdAt(),
}, (table) => [primaryKey({ columns: [table.userId, table.id] })]);
