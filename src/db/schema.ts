import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  fitTier: text("fit_tier").notNull(), // A | B | C
  area: text("area").notNull(), // LA | OC | Remote | Pacific NW | Bay Area | Other
  category: text("category").notNull(),
  // greenhouse | lever | smartrecruiters | workday | manual
  adapterType: text("adapter_type").notNull(),
  // greenhouse/lever/smartrecruiters: board token. workday: "tenant|wd5|site"
  adapterKey: text("adapter_key"),
  careersUrl: text("careers_url").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  lastJobCount: integer("last_job_count"),
});

export const jobs = pgTable(
  "jobs",
  {
    id: serial("id").primaryKey(),
    companyId: integer("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    externalId: text("external_id").notNull(),
    title: text("title").notNull(),
    department: text("department"),
    location: text("location"),
    remote: boolean("remote").notNull().default(false),
    url: text("url").notNull(),
    descriptionSnippet: text("description_snippet"),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    missedRuns: integer("missed_runs").notNull().default(0),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("jobs_company_external_idx").on(t.companyId, t.externalId),
    index("jobs_first_seen_idx").on(t.firstSeenAt),
  ],
);

export const jobMatches = pgTable("job_matches", {
  jobId: integer("job_id")
    .primaryKey()
    .references(() => jobs.id, { onDelete: "cascade" }),
  roleFamily: text("role_family").notNull(),
  seniority: text("seniority").notNull(),
  locationBucket: text("location_bucket").notNull(),
  score: integer("score").notNull(),
  aiFit: integer("ai_fit"),
  aiReason: text("ai_reason"),
  matchedAt: timestamp("matched_at", { withTimezone: true }).notNull().defaultNow(),
});

export const jobActions = pgTable("job_actions", {
  jobId: integer("job_id")
    .primaryKey()
    .references(() => jobs.id, { onDelete: "cascade" }),
  // saved | applied | interviewing | not_a_fit | hidden
  status: text("status").notNull(),
  note: text("note"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const runs = pgTable(
  "runs",
  {
    id: serial("id").primaryKey(),
    companyId: integer("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    status: text("status").notNull(), // ok | suspect | error
    jobsFound: integer("jobs_found").notNull().default(0),
    newJobs: integer("new_jobs").notNull().default(0),
    newMatches: integer("new_matches").notNull().default(0),
    error: text("error"),
  },
  (t) => [index("runs_company_started_idx").on(t.companyId, t.startedAt)],
);

export type Company = typeof companies.$inferSelect;
export type Job = typeof jobs.$inferSelect;
