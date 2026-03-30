CREATE TABLE "accounts" (
	"userId" text NOT NULL,
	"type" text NOT NULL,
	"provider" text NOT NULL,
	"providerAccountId" text NOT NULL,
	"refresh_token" text,
	"access_token" text,
	"expires_at" integer,
	"token_type" text,
	"scope" text,
	"id_token" text,
	"session_state" text,
	CONSTRAINT "accounts_provider_providerAccountId_pk" PRIMARY KEY("provider","providerAccountId")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"sessionToken" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"expires" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text,
	"email" text NOT NULL,
	"emailVerified" timestamp,
	"image" text,
	"mfa_secret" text,
	"mfa_enabled" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "ask_cfpb_articles" (
	"id" text PRIMARY KEY NOT NULL,
	"question" text NOT NULL,
	"url" text NOT NULL,
	"full_text" text NOT NULL,
	"preview" text,
	"category" text,
	"last_ingested" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "company_stats" (
	"id" text PRIMARY KEY NOT NULL,
	"company_name" text NOT NULL,
	"total_complaints" integer NOT NULL,
	"timely_response_rate" real,
	"dispute_rate" real,
	"top_products" jsonb,
	"top_issues" jsonb,
	"response_breakdown" jsonb,
	"last_updated" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "credit_card_agreements" (
	"id" text PRIMARY KEY NOT NULL,
	"issuer" text NOT NULL,
	"card_name" text,
	"agreement_url" text,
	"terms" jsonb,
	"last_ingested" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "hmda_data" (
	"id" text PRIMARY KEY NOT NULL,
	"year" integer NOT NULL,
	"state" text,
	"msamd" text,
	"loan_purpose" text,
	"loan_type" text,
	"aggregation_data" jsonb,
	"last_ingested" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "nonbank_registry" (
	"id" text PRIMARY KEY NOT NULL,
	"entity_name" text NOT NULL,
	"order_type" text,
	"action_date" timestamp,
	"description" text,
	"document_url" text,
	"last_ingested" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "well_being_survey" (
	"id" text PRIMARY KEY NOT NULL,
	"age_group" text,
	"income_level" text,
	"education_level" text,
	"score_mean" real,
	"score_median" real,
	"score_distribution" jsonb,
	"sample_size" integer
);
--> statement-breakpoint
CREATE TABLE "chat_conversations" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"checkup_result_id" text,
	"title" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"conversation_id" text NOT NULL,
	"role" text NOT NULL,
	"content" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "checkup_results" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"responses" jsonb NOT NULL,
	"raw_score" integer NOT NULL,
	"irt_score" integer NOT NULL,
	"age_group" text NOT NULL,
	"insights" jsonb,
	"source" text DEFAULT 'assessment',
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"issue_id" text,
	"company_name" text NOT NULL,
	"product" text NOT NULL,
	"sub_product" text,
	"issue_category" text,
	"narrative" text DEFAULT '' NOT NULL,
	"evidence" jsonb,
	"regulation" text,
	"estimated_impact" real,
	"suggested_resolution" text,
	"status" text DEFAULT 'drafting' NOT NULL,
	"status_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"submitted_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "detected_issues" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"severity" text NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"evidence" jsonb,
	"estimated_impact" real,
	"regulation" text,
	"institution_name" text,
	"fingerprint" text NOT NULL,
	"detected_at" timestamp DEFAULT now(),
	"viewed_at" timestamp,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ask_cfpb_embeddings" (
	"id" text PRIMARY KEY NOT NULL,
	"article_id" text NOT NULL,
	"chunk_index" integer NOT NULL,
	"chunk_text" text NOT NULL,
	"embedding" vector(1536) NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "plaid_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"plaid_item_id" text NOT NULL,
	"plaid_account_id" text NOT NULL,
	"name" text NOT NULL,
	"official_name" text,
	"type" text NOT NULL,
	"subtype" text,
	"mask" text,
	"current_balance" real,
	"available_balance" real,
	"credit_limit" real,
	"iso_currency_code" text DEFAULT 'USD',
	"last_updated_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "plaid_accounts_plaid_account_id_unique" UNIQUE("plaid_account_id")
);
--> statement-breakpoint
CREATE TABLE "plaid_items" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plaid_item_id" text NOT NULL,
	"access_token" text NOT NULL,
	"institution_id" text,
	"institution_name" text,
	"status" text DEFAULT 'active' NOT NULL,
	"sync_cursor" text,
	"last_synced_at" timestamp,
	"consent_expires_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "plaid_items_plaid_item_id_unique" UNIQUE("plaid_item_id")
);
--> statement-breakpoint
CREATE TABLE "plaid_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"plaid_account_id" text NOT NULL,
	"plaid_transaction_id" text NOT NULL,
	"amount" real NOT NULL,
	"date" text NOT NULL,
	"name" text,
	"merchant_name" text,
	"category_primary" text,
	"category_detailed" text,
	"pending" integer DEFAULT 0,
	"payment_channel" text,
	"authorized_date" text,
	"logo_url" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "plaid_transactions_plaid_transaction_id_unique" UNIQUE("plaid_transaction_id")
);
--> statement-breakpoint
CREATE TABLE "workflows" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"current_step_index" integer DEFAULT 0 NOT NULL,
	"step_data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"completed_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_conversations" ADD CONSTRAINT "chat_conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_conversations" ADD CONSTRAINT "chat_conversations_checkup_result_id_checkup_results_id_fk" FOREIGN KEY ("checkup_result_id") REFERENCES "public"."checkup_results"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_conversation_id_chat_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."chat_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkup_results" ADD CONSTRAINT "checkup_results_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_issue_id_detected_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."detected_issues"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "detected_issues" ADD CONSTRAINT "detected_issues_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plaid_accounts" ADD CONSTRAINT "plaid_accounts_plaid_item_id_plaid_items_id_fk" FOREIGN KEY ("plaid_item_id") REFERENCES "public"."plaid_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plaid_items" ADD CONSTRAINT "plaid_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plaid_transactions" ADD CONSTRAINT "plaid_transactions_plaid_account_id_plaid_accounts_id_fk" FOREIGN KEY ("plaid_account_id") REFERENCES "public"."plaid_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workflows" ADD CONSTRAINT "workflows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "company_name_idx" ON "company_stats" USING btree ("company_name");--> statement-breakpoint
CREATE INDEX "complaints_user_idx" ON "complaints" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "complaints_status_idx" ON "complaints" USING btree ("status");--> statement-breakpoint
CREATE INDEX "complaints_issue_idx" ON "complaints" USING btree ("issue_id");--> statement-breakpoint
CREATE INDEX "detected_issues_user_idx" ON "detected_issues" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "detected_issues_status_idx" ON "detected_issues" USING btree ("status");--> statement-breakpoint
CREATE INDEX "detected_issues_severity_idx" ON "detected_issues" USING btree ("severity");--> statement-breakpoint
CREATE INDEX "detected_issues_type_idx" ON "detected_issues" USING btree ("type");--> statement-breakpoint
CREATE UNIQUE INDEX "detected_issues_fingerprint_idx" ON "detected_issues" USING btree ("fingerprint");--> statement-breakpoint
CREATE INDEX "article_id_idx" ON "ask_cfpb_embeddings" USING btree ("article_id");--> statement-breakpoint
CREATE INDEX "plaid_transactions_account_idx" ON "plaid_transactions" USING btree ("plaid_account_id");--> statement-breakpoint
CREATE INDEX "plaid_transactions_date_idx" ON "plaid_transactions" USING btree ("date");--> statement-breakpoint
CREATE INDEX "plaid_transactions_category_idx" ON "plaid_transactions" USING btree ("category_primary");--> statement-breakpoint
CREATE INDEX "plaid_transactions_merchant_idx" ON "plaid_transactions" USING btree ("merchant_name");--> statement-breakpoint
CREATE INDEX "workflows_user_idx" ON "workflows" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "workflows_type_idx" ON "workflows" USING btree ("type");--> statement-breakpoint
CREATE INDEX "workflows_status_idx" ON "workflows" USING btree ("status");