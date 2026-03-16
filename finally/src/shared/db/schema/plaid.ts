import {
  pgTable,
  text,
  timestamp,
  real,
  integer,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { users } from "./auth";
import crypto from "crypto";

export const plaidItems = pgTable("plaid_items", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  plaidItemId: text("plaid_item_id").unique().notNull(),
  accessToken: text("access_token").notNull(), // encrypted with AES-256-GCM
  institutionId: text("institution_id"),
  institutionName: text("institution_name"),
  status: text("status").default("active").notNull(),
  syncCursor: text("sync_cursor"),
  lastSyncedAt: timestamp("last_synced_at", { mode: "date" }),
  consentExpiresAt: timestamp("consent_expires_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow(),
});

export const plaidAccounts = pgTable("plaid_accounts", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  plaidItemId: text("plaid_item_id")
    .notNull()
    .references(() => plaidItems.id, { onDelete: "cascade" }),
  plaidAccountId: text("plaid_account_id").unique().notNull(),
  name: text("name").notNull(),
  officialName: text("official_name"),
  type: text("type").notNull(),
  subtype: text("subtype"),
  mask: text("mask"),
  currentBalance: real("current_balance"),
  availableBalance: real("available_balance"),
  creditLimit: real("credit_limit"),
  isoCurrencyCode: text("iso_currency_code").default("USD"),
  lastUpdatedAt: timestamp("last_updated_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
});

export const plaidTransactions = pgTable(
  "plaid_transactions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    plaidAccountId: text("plaid_account_id")
      .notNull()
      .references(() => plaidAccounts.id, { onDelete: "cascade" }),
    plaidTransactionId: text("plaid_transaction_id").unique().notNull(),
    amount: real("amount").notNull(),
    date: text("date").notNull(),
    name: text("name"),
    merchantName: text("merchant_name"),
    categoryPrimary: text("category_primary"),
    categoryDetailed: text("category_detailed"),
    pending: integer("pending").default(0),
    paymentChannel: text("payment_channel"),
    authorizedDate: text("authorized_date"),
    logoUrl: text("logo_url"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
  },
  (table) => [
    index("plaid_transactions_account_idx").on(table.plaidAccountId),
    index("plaid_transactions_date_idx").on(table.date),
    index("plaid_transactions_category_idx").on(table.categoryPrimary),
    index("plaid_transactions_merchant_idx").on(table.merchantName),
  ]
);

// Relations for query API
export const plaidItemsRelations = relations(plaidItems, ({ many }) => ({
  accounts: many(plaidAccounts),
}));

export const plaidAccountsRelations = relations(
  plaidAccounts,
  ({ one, many }) => ({
    item: one(plaidItems, {
      fields: [plaidAccounts.plaidItemId],
      references: [plaidItems.id],
    }),
    transactions: many(plaidTransactions),
  })
);

export const plaidTransactionsRelations = relations(
  plaidTransactions,
  ({ one }) => ({
    account: one(plaidAccounts, {
      fields: [plaidTransactions.plaidAccountId],
      references: [plaidAccounts.id],
    }),
  })
);
