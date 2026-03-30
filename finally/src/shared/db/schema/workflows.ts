import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import crypto from "crypto";

export const workflows = pgTable(
  "workflows",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // 'dispute' | 'credit_card' | 'mortgage'
    status: text("status").default("in_progress").notNull(), // 'in_progress' | 'completed' | 'abandoned'
    currentStepIndex: integer("current_step_index").default(0).notNull(),
    stepData: jsonb("step_data").default({}).notNull(),
    metadata: jsonb("metadata").default({}).notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow(),
    completedAt: timestamp("completed_at", { mode: "date" }),
  },
  (table) => [
    index("workflows_user_idx").on(table.userId),
    index("workflows_type_idx").on(table.type),
    index("workflows_status_idx").on(table.status),
  ]
);
