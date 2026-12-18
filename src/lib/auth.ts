import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import { createDefaultCategories } from "@/server/categories";

export const SESSION_CACHE_SECONDS = 5 * 60;

/** Only for running the load test on your own computer; ignored on Vercel. */
const rateLimitDisabledForLoadTest =
  process.env.LOAD_TEST_DISABLE_RATE_LIMIT === "1" && !process.env.VERCEL;

export const auth = betterAuth({
  appName: "Ledgerly",
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: env.TRUSTED_ORIGINS,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
    updateAge: 60 * 60 * 24, // refresh daily
    // The signed-in user is kept in a signed, http-only cookie for 5 minutes,
    // so most page views need no database lookup for the session. The proxy
    // refreshes it when it expires (see src/proxy.ts). Signing out clears it
    // at once; a session deleted elsewhere stops working within 5 minutes.
    cookieCache: { enabled: true, maxAge: SESSION_CACHE_SECONDS },
  },
  // Limits on sign-in and sign-up attempts per IP address, stored in the
  // database so they hold across every server instance.
  rateLimit: {
    enabled: process.env.NODE_ENV === "production" && !rateLimitDisabledForLoadTest,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60 * 10, max: 3 },
    },
  },
  user: {
    additionalFields: {
      currency: {
        type: "string",
        required: false,
        defaultValue: "USD",
        input: false,
      },
      nameAr: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (createdUser) => {
          await createDefaultCategories(createdUser.id);
        },
      },
    },
  },
  advanced: {
    database: { generateId: () => crypto.randomUUID() },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
