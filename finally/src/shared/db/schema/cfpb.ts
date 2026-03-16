import {
  pgTable,
  text,
  timestamp,
  integer,
  real,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import crypto from "crypto";

export const askCfpbArticles = pgTable("ask_cfpb_articles", {
  id: text("id").primaryKey(),
  question: text("question").notNull(),
  url: text("url").notNull(),
  fullText: text("full_text").notNull(),
  preview: text("preview"),
  category: text("category"),
  lastIngested: timestamp("last_ingested").defaultNow(),
});

export const companyStats = pgTable(
  "company_stats",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    companyName: text("company_name").notNull(),
    totalComplaints: integer("total_complaints").notNull(),
    timelyResponseRate: real("timely_response_rate"),
    disputeRate: real("dispute_rate"),
    topProducts: jsonb("top_products"),
    topIssues: jsonb("top_issues"),
    responseBreakdown: jsonb("response_breakdown"),
    lastUpdated: timestamp("last_updated").defaultNow(),
  },
  (table) => [uniqueIndex("company_name_idx").on(table.companyName)]
);

export const hmdaData = pgTable("hmda_data", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  year: integer("year").notNull(),
  state: text("state"),
  msamd: text("msamd"),
  loanPurpose: text("loan_purpose"),
  loanType: text("loan_type"),
  aggregationData: jsonb("aggregation_data"),
  lastIngested: timestamp("last_ingested").defaultNow(),
});

export const creditCardAgreements = pgTable("credit_card_agreements", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  issuer: text("issuer").notNull(),
  cardName: text("card_name"),
  agreementUrl: text("agreement_url"),
  terms: jsonb("terms"),
  lastIngested: timestamp("last_ingested").defaultNow(),
});

export const wellBeingSurvey = pgTable("well_being_survey", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  ageGroup: text("age_group"),
  incomeLevel: text("income_level"),
  educationLevel: text("education_level"),
  scoreMean: real("score_mean"),
  scoreMedian: real("score_median"),
  scoreDistribution: jsonb("score_distribution"),
  sampleSize: integer("sample_size"),
});

export const nonbankRegistry = pgTable("nonbank_registry", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  entityName: text("entity_name").notNull(),
  orderType: text("order_type"),
  actionDate: timestamp("action_date"),
  description: text("description"),
  documentUrl: text("document_url"),
  lastIngested: timestamp("last_ingested").defaultNow(),
});
