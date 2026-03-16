import {
  pgTable,
  text,
  timestamp,
  real,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import crypto from "crypto";

export const detectedIssues = pgTable(
  "detected_issues",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // 'excessive_fee' | 'unfavorable_rate' | 'suspicious_pattern' | 'compliance_flag'
    severity: text("severity").notNull(), // 'high' | 'medium' | 'low'
    status: text("status").default("new").notNull(), // 'new' | 'viewed' | 'dismissed' | 'resolved'
    title: text("title").notNull(),
    description: text("description").notNull(),
    evidence: jsonb("evidence"), // TransactionEvidence[]
    estimatedImpact: real("estimated_impact"),
    regulation: text("regulation"),
    institutionName: text("institution_name"),
    fingerprint: text("fingerprint").notNull(),
    detectedAt: timestamp("detected_at", { mode: "date" }).defaultNow(),
    viewedAt: timestamp("viewed_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
  },
  (table) => [
    index("detected_issues_user_idx").on(table.userId),
    index("detected_issues_status_idx").on(table.status),
    index("detected_issues_severity_idx").on(table.severity),
    index("detected_issues_type_idx").on(table.type),
    uniqueIndex("detected_issues_fingerprint_idx").on(table.fingerprint),
  ]
);
