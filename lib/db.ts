import { Pool } from "pg";

declare global {
  var __skAlephPgPool: Pool | undefined;
  var __skAlephSchemaReady: Promise<void> | undefined;
}

export function getPool(): Pool {
  if (!globalThis.__skAlephPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is required.");
    }
    globalThis.__skAlephPgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10000,
    });
  }
  return globalThis.__skAlephPgPool;
}

export async function ensurePasskeySchema(): Promise<void> {
  if (!globalThis.__skAlephSchemaReady) {
    globalThis.__skAlephSchemaReady = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS webauthn_users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          display_name TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS webauthn_credentials (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES webauthn_users(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          public_key BYTEA NOT NULL,
          counter BIGINT NOT NULL DEFAULT 0,
          device_type TEXT NOT NULL DEFAULT 'singleDevice',
          backed_up BOOLEAN NOT NULL DEFAULT FALSE,
          transports TEXT[] NOT NULL DEFAULT '{}',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_used_at TIMESTAMPTZ
        );

        CREATE INDEX IF NOT EXISTS idx_webauthn_credentials_user_id
          ON webauthn_credentials(user_id);

        CREATE TABLE IF NOT EXISTS webauthn_challenges (
          id TEXT PRIMARY KEY,
          challenge TEXT UNIQUE NOT NULL,
          type TEXT NOT NULL,
          user_id TEXT,
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_challenge
          ON webauthn_challenges(challenge);

        CREATE TABLE IF NOT EXISTS webauthn_sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES webauthn_users(id) ON DELETE CASCADE,
          credential_id TEXT,
          expires_at TIMESTAMPTZ NOT NULL,
          revoked_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_webauthn_sessions_user_id
          ON webauthn_sessions(user_id);

        CREATE TABLE IF NOT EXISTS private_notes (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES webauthn_users(id) ON DELETE CASCADE,
          category TEXT NOT NULL,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_private_notes_user_id
          ON private_notes(user_id);
      `);
    })().catch((err) => {
      globalThis.__skAlephSchemaReady = undefined;
      throw err;
    });
  }
  return globalThis.__skAlephSchemaReady;
}

export function getRpConfig(headers: Headers): {
  rpName: string;
  rpID: string;
  origin: string;
} {
  const host = (headers.get("x-forwarded-host") || headers.get("host") || "sk-aleph.vercel.app")
    .split(",")[0]
    .trim();
  const hostname = host.split(":")[0].toLowerCase();
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  const proto = headers.get("x-forwarded-proto") || (isLocal ? "http" : "https");

  return {
    rpName: "권기일 자기소개 페이지 (SK_Aleph)",
    rpID: process.env.WEBAUTHN_RP_ID || hostname,
    origin: process.env.WEBAUTHN_ORIGIN || `${proto}://${host}`,
  };
}
