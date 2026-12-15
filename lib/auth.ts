import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { randomBytes } from "node:crypto";
import { Pool } from "pg";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validatePasswordPolicy,
} from "./security.js";

const env = (key: string): string | undefined => {
  const v = process.env[key]?.trim();
  return v ? v : undefined;
};

const globalAuthRef = globalThis as typeof globalThis & {
  __skAlephPool__?: Pool;
  __skAlephSecret__?: string;
};

function getPool(): Pool {
  const databaseUrl = env("DATABASE_URL");
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }
  globalAuthRef.__skAlephPool__ ??= new Pool({
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    statement_timeout: 10_000,
    query_timeout: 10_000,
  });
  return globalAuthRef.__skAlephPool__;
}

function getSecret(): string {
  const explicit = env("BETTER_AUTH_SECRET");
  if (explicit) return explicit;
  globalAuthRef.__skAlephSecret__ ??= randomBytes(32).toString("hex");
  return globalAuthRef.__skAlephSecret__;
}

const vercelHosts = [
  env("VERCEL_URL"),
  env("VERCEL_BRANCH_URL"),
  env("VERCEL_PROJECT_PRODUCTION_URL"),
].filter((h): h is string => Boolean(h));

const explicitBaseURL = env("BETTER_AUTH_URL");

const baseURL = explicitBaseURL ?? {
  allowedHosts: [...vercelHosts, "localhost", "127.0.0.1"],
  protocol: "auto" as const,
  fallback: vercelHosts[0] ? `https://${vercelHosts[0]}` : "http://localhost:3000",
};

const trustedOrigins = explicitBaseURL
  ? [explicitBaseURL, "http://localhost:3000", "http://127.0.0.1:3000"]
  : [
      ...vercelHosts.map((h) => `https://${h}`),
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ];

export const auth = betterAuth({
  baseURL,
  secret: getSecret(),
  database: getPool(),
  trustedOrigins,

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: false },
  },

  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/change-password": { window: 60, max: 5 },
    },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
  },

  advanced: {
    useSecureCookies: false,
    defaultCookieAttributes: {
      secure: true,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    },
    cookies: {
      session_token: { name: "__Host-sk-aleph.session_token" },
      session_data: { name: "__Host-sk-aleph.session_data" },
      account_data: { name: "__Host-sk-aleph.account_data" },
      dont_remember: { name: "__Host-sk-aleph.dont_remember" },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const body = ctx.body as { password?: unknown } | undefined;
        const pw = typeof body?.password === "string" ? body.password : "";
        const policyError = validatePasswordPolicy(pw);
        if (policyError) {
          throw new APIError("BAD_REQUEST", { message: policyError });
        }
      } else if (ctx.path === "/change-password") {
        const body = ctx.body as { newPassword?: unknown } | undefined;
        const pw = typeof body?.newPassword === "string" ? body.newPassword : "";
        const policyError = validatePasswordPolicy(pw);
        if (policyError) {
          throw new APIError("BAD_REQUEST", { message: policyError });
        }
      }
    }),
  },
});
