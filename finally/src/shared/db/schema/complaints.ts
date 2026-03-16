import {
  pgTable,
  text,
  timestamp,
  real,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { detectedIssues } from "./detection";
import crypto from "crypto";

export const complaints = pgTable(
  "complaints",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    issueId: text("issue_id").references(() => detectedIssues.id, {
      onDelete: "set null",
    }),
    companyName: text("company_name").notNull(),
    product: text("product").notNull(), // CFPB product category
    subProduct: text("sub_product"),
    issueCategory: text("issue_category"),
    narrative: text("narrative").default("").notNull(),
    evidence: jsonb("evidence"), // TransactionEvidence[]
    regulation: text("regulation"),
    estimatedImpact: real("estimated_impact"),
    suggestedResolution: text("suggested_resolution"),
    status: text("status").default("drafting").notNull(), // ComplaintStatus
    statusHistory: jsonb("status_history").default([]).notNull(), // StatusHistoryEntry[]
    submittedAt: timestamp("submitted_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow(),
  },
  (table) => [
    index("complaints_user_idx").on(table.userId),
    index("complaints_status_idx").on(table.status),
    index("complaints_issue_idx").on(table.issueId),
  ]
);
