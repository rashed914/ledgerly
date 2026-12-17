import "server-only";

import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1).default("file:./data/ledgerly.db"),
  DATABASE_AUTH_TOKEN: z.string().optional(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
  /** Extra origins allowed to call the auth API (e.g. preview deployments). */
  TRUSTED_ORIGINS: z.array(z.url()).default([]),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const https = (host: string | undefined) => (host ? `https://${host}` : undefined);

/**
 * Explicit variables always win. On Vercel we fall back to the variables the
 * platform and the Turso integration provide, so a deployment works without
 * any duplicated configuration.
 */
const parsed = schema.safeParse({
  ...process.env,
  DATABASE_URL: process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || undefined,
  DATABASE_AUTH_TOKEN: process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN || undefined,
  BETTER_AUTH_URL:
    process.env.BETTER_AUTH_URL || https(process.env.VERCEL_PROJECT_PRODUCTION_URL) || undefined,
  TRUSTED_ORIGINS: [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .map(https)
    .filter((origin): origin is string => Boolean(origin)),
});

if (!parsed.success) {
  console.error("Invalid environment variables:", z.prettifyError(parsed.error));
  throw new Error("Invalid environment variables. See .env.example.");
}

export const env = parsed.data;
