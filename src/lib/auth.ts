import "server-only";

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import { createDefaultCategories } from "@/server/categories";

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
    // Every request is validated against the database so revoked sessions
    // stop working immediately (no signed-cookie cache).
    cookieCache: { enabled: false },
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
