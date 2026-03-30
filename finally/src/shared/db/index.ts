import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as authSchema from "./schema/auth";
import * as cfpbSchema from "./schema/cfpb";
import * as checkupSchema from "./schema/checkup";
import * as embeddingsSchema from "./schema/embeddings";
import * as plaidSchema from "./schema/plaid";
import * as detectionSchema from "./schema/detection";
import * as complaintsSchema from "./schema/complaints";
import * as workflowsSchema from "./schema/workflows";

const sql = neon(process.env.DATABASE_URL!);

export const db = drizzle(sql, {
  schema: {
    ...authSchema,
    ...cfpbSchema,
    ...checkupSchema,
    ...embeddingsSchema,
    ...plaidSchema,
    ...detectionSchema,
    ...complaintsSchema,
    ...workflowsSchema,
  },
});
