import crypto from "node:crypto";
import { ensurePasskeySchema, getPool } from "./db.js";

export const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export function getSessionCookieName(headers: Headers): string {
  const host = (headers.get("x-forwarded-host") || headers.get("host") || "").toLowerCase();
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  return isLocal ? "sk_aleph_session" : "__Host-sk_aleph_session";
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function buildSessionCookie(
  headers: Headers,
  token: string,
  maxAgeSeconds = SESSION_TTL_SECONDS,
): string {
  const name = getSessionCookieName(headers);
  const host = (headers.get("x-forwarded-host") || headers.get("host") || "").toLowerCase();
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (!isLocal) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearSessionCookie(headers: Headers): string {
  return buildSessionCookie(headers, "", 0);
}

export interface AuthenticatedSession {
  sessionId: string;
  userId: string;
  username: string;
  displayName: string;
  credentialId: string | null;
}

export async function createSession(
  userId: string,
  credentialId: string | null,
): Promise<string> {
  await ensurePasskeySchema();
  const pool = getPool();
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  await pool.query(
    `INSERT INTO webauthn_sessions (id, user_id, credential_id, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [token, userId, credentialId, expiresAt],
  );
  return token;
}

export async function getAuthenticatedSession(
  headers: Headers,
): Promise<AuthenticatedSession | null> {
  await ensurePasskeySchema();
  const cookies = parseCookies(headers.get("cookie"));
  const cookieName = getSessionCookieName(headers);
  const token = cookies[cookieName] || cookies["__Host-sk_aleph_session"] || cookies["sk_aleph_session"];
  if (!token) return null;

  const pool = getPool();
  const res = await pool.query<{
    session_id: string;
    user_id: string;
    username: string;
    display_name: string;
    credential_id: string | null;
  }>(
    `SELECT s.id AS session_id, u.id AS user_id, u.username, u.display_name, s.credential_id
     FROM webauthn_sessions s
     JOIN webauthn_users u ON u.id = s.user_id
     WHERE s.id = $1
       AND s.revoked_at IS NULL
       AND s.expires_at > NOW()`,
    [token],
  );
  if (res.rows.length === 0) return null;

  const row = res.rows[0];
  return {
    sessionId: row.session_id,
    userId: row.user_id,
    username: row.username,
    displayName: row.display_name,
    credentialId: row.credential_id,
  };
}

export async function revokeSession(sessionId: string): Promise<void> {
  await ensurePasskeySchema();
  const pool = getPool();
  await pool.query(
    `UPDATE webauthn_sessions SET revoked_at = NOW() WHERE id = $1 AND revoked_at IS NULL`,
    [sessionId],
  );
}
