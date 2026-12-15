import crypto from "node:crypto";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import type {
  AuthenticationResponseJSON,
  AuthenticatorTransport,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { ensurePasskeySchema, getPool, getRpConfig } from "../lib/db.js";
import {
  hasUnsafeObjectKeys,
  isSameSiteRequest,
  isXmlPayload,
} from "../lib/security.js";
import {
  buildClearSessionCookie,
  buildSessionCookie,
  createSession,
  getAuthenticatedSession,
  revokeSession,
} from "../lib/session.js";

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

async function parseJsonBody(req: Request): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; response: Response }
> {
  const ct = req.headers.get("content-type");
  const raw = await req.text();
  if (isXmlPayload(ct, raw)) {
    return {
      ok: false,
      response: json({ error: "XML 요청은 허용되지 않습니다." }, 415),
    };
  }
  if (!raw.trim()) {
    return { ok: true, data: {} };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, response: json({ error: "올바른 JSON 형식이 아닙니다." }, 400) };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, response: json({ error: "JSON 객체가 필요합니다." }, 400) };
  }
  if (hasUnsafeObjectKeys(parsed)) {
    return {
      ok: false,
      response: json({ error: "허용되지 않는 키가 포함되어 있습니다." }, 400),
    };
  }
  return { ok: true, data: parsed as Record<string, unknown> };
}

function getSubPath(req: Request): string {
  const url = new URL(req.url);
  return url.pathname.replace(/^\/api\/passkey\/?/, "");
}

async function seedFictionalPrivateNotes(userId: string, username: string): Promise<void> {
  const pool = getPool();
  const samples = [
    {
      id: `note_${crypto.randomUUID()}`,
      category: "준비 중인 프로젝트 메모",
      title: `[가상 샘플] ${username}의 차기 QA 자동화 사이드 프로젝트`,
      content:
        "Playwright 기반 결제 회귀 테스트와 WebAuthn 패스키 E2E 검증 시나리오를 결합한 데모 저장소 기획 메모입니다. (과제 8 기준에 따라 실제 개인정보 없이 작성된 가상 데이터입니다.)",
    },
    {
      id: `note_${crypto.randomUUID()}`,
      category: "지원하려는 곳 목록",
      title: "[가상 샘플] 2027 상반기 관심 포지션 메모",
      content:
        "1순위: 핀테크 플랫폼 QA 엔지니어 (가상 목표 A사) · 2순위: 보안/인증 서비스 QA 리드 (가상 목표 B사). 실제 지원 이력이 아닌 테스트용 가상 목록입니다.",
    },
    {
      id: `note_${crypto.randomUUID()}`,
      category: "개인 회고",
      title: "[가상 샘플] 비밀번호 없는 인증(WebAuthn) 구현 회고",
      content:
        "일회용 챌린지 재사용 차단, 공개키 기반 서명 검증, 다중 패스키 등록으로 분실에 대비하는 흐름을 직접 검증한 가상 회고록입니다.",
    },
  ];

  for (const s of samples) {
    await pool.query(
      `INSERT INTO private_notes (id, user_id, category, title, content)
       VALUES ($1, $2, $3, $4, $5)`,
      [s.id, userId, s.category, s.title, s.content],
    );
  }
}

export async function GET(req: Request): Promise<Response> {
  if (!isSameSiteRequest(req.headers, "GET")) {
    return json({ error: "허용되지 않은 교차 출처 요청입니다." }, 403);
  }
  await ensurePasskeySchema();
  const sub = getSubPath(req);

  if (sub === "session") {
    const session = await getAuthenticatedSession(req.headers);
    if (!session) {
      return json({ authenticated: false, user: null });
    }
    return json({
      authenticated: true,
      user: {
        id: session.userId,
        username: session.username,
        displayName: session.displayName,
      },
    });
  }

  if (sub === "list") {
    const session = await getAuthenticatedSession(req.headers);
    if (!session) {
      return json({ error: "로그인이 필요합니다." }, 401);
    }
    const pool = getPool();
    const res = await pool.query<{
      id: string;
      name: string;
      device_type: string;
      backed_up: boolean;
      created_at: Date;
      last_used_at: Date | null;
    }>(
      `SELECT id, name, device_type, backed_up, created_at, last_used_at
       FROM webauthn_credentials
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [session.userId],
    );
    return json({
      passkeys: res.rows.map((r) => ({
        id: r.id,
        name: r.name,
        deviceType: r.device_type,
        backedUp: r.backed_up,
        createdAt: r.created_at,
        lastUsedAt: r.last_used_at,
      })),
    });
  }

  return json({ error: "지원하지 않는 경로입니다." }, 404);
}

export async function POST(req: Request): Promise<Response> {
  if (!isSameSiteRequest(req.headers, "POST")) {
    return json({ error: "허용되지 않은 교차 출처 요청입니다." }, 403);
  }
  await ensurePasskeySchema();
  const sub = getSubPath(req);

  if (sub === "logout") {
    const session = await getAuthenticatedSession(req.headers);
    if (session) {
      await revokeSession(session.sessionId);
    }
    return json(
      { ok: true },
      200,
      { "Set-Cookie": buildClearSessionCookie(req.headers) },
    );
  }

  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const pool = getPool();
  const { rpName, rpID, origin } = getRpConfig(req.headers);

  if (sub === "register/options") {
    const session = await getAuthenticatedSession(req.headers);
    let targetUserId: string;
    let username: string;
    let displayName: string;
    let excludeCredentials: { id: string; transports?: AuthenticatorTransport[] }[] = [];

    if (session) {
      targetUserId = session.userId;
      username = session.username;
      displayName = session.displayName;
      const existing = await pool.query<{ id: string; transports: string[] }>(
        `SELECT id, transports FROM webauthn_credentials WHERE user_id = $1`,
        [targetUserId],
      );
      excludeCredentials = existing.rows.map((r) => ({
        id: r.id,
        transports: (r.transports || []) as AuthenticatorTransport[],
      }));
    } else {
      const rawUsername = typeof body.username === "string" ? body.username.trim() : "";
      const rawDisplayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
      if (!rawUsername || rawUsername.length < 2 || rawUsername.length > 50) {
        return json({ error: "사용자 ID는 2~50자여야 합니다." }, 400);
      }
      username = rawUsername.toLowerCase();
      displayName = rawDisplayName || rawUsername;

      const existingUser = await pool.query<{ id: string }>(
        `SELECT id FROM webauthn_users WHERE username = $1`,
        [username],
      );
      if (existingUser.rows.length > 0) {
        const credCount = await pool.query<{ count: string }>(
          `SELECT COUNT(*)::text AS count FROM webauthn_credentials WHERE user_id = $1`,
          [existingUser.rows[0].id],
        );
        if (Number(credCount.rows[0]?.count || "0") > 0) {
          return json(
            { error: "이미 패스키가 등록된 사용자 ID입니다. 패스키로 로그인한 뒤 추가 등록해 주세요." },
            409,
          );
        }
        targetUserId = existingUser.rows[0].id;
      } else {
        targetUserId = `usr_${crypto.randomUUID()}`;
      }
    }

    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userName: username,
      userDisplayName: displayName,
      attestationType: "none",
      excludeCredentials,
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
    });

    await pool.query(
      `INSERT INTO webauthn_challenges (id, challenge, type, user_id, expires_at)
       VALUES ($1, $2, 'registration', $3, NOW() + INTERVAL '5 minutes')`,
      [crypto.randomUUID(), options.challenge, targetUserId],
    );

    return json({
      options,
      pendingUser: {
        id: targetUserId,
        username,
        displayName,
      },
    });
  }

  if (sub === "register/verify") {
    const session = await getAuthenticatedSession(req.headers);
    const response = body.response as RegistrationResponseJSON | undefined;
    const passkeyNameRaw = typeof body.passkeyName === "string" ? body.passkeyName.trim() : "";
    const passkeyName = (passkeyNameRaw || "내 패스키").slice(0, 60);

    if (!response || !response.response || typeof response.response.clientDataJSON !== "string") {
      return json({ error: "유효한 패스키 등록 응답이 필요합니다." }, 400);
    }

    let clientChallenge: string;
    try {
      const clientData = JSON.parse(
        Buffer.from(response.response.clientDataJSON, "base64url").toString("utf8"),
      ) as { challenge?: string };
      if (!clientData.challenge) throw new Error("Missing challenge");
      clientChallenge = clientData.challenge;
    } catch {
      return json({ error: "clientDataJSON 파싱에 실패했습니다." }, 400);
    }

    const challengeRes = await pool.query<{ id: string; user_id: string | null }>(
      `UPDATE webauthn_challenges
       SET used_at = NOW()
       WHERE challenge = $1
         AND type = 'registration'
         AND used_at IS NULL
         AND expires_at > NOW()
       RETURNING id, user_id`,
      [clientChallenge],
    );
    if (challengeRes.rows.length === 0) {
      return json({ error: "유효하지 않거나 이미 사용된 등록 챌린지입니다." }, 400);
    }

    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge: clientChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return json({ error: "패스키 등록 서명 검증에 실패했습니다." }, 400);
    }

    const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
    let userId = session?.userId || challengeRes.rows[0].user_id;
    let username = session?.username || "";
    let displayName = session?.displayName || "";

    if (!session) {
      const rawUsername = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
      const rawDisplayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
      if (!rawUsername || !userId) {
        return json({ error: "사용자 정보가 누락되었습니다." }, 400);
      }
      username = rawUsername;
      displayName = rawDisplayName || rawUsername;

      const existing = await pool.query<{ id: string }>(
        `SELECT id FROM webauthn_users WHERE username = $1`,
        [username],
      );
      if (existing.rows.length === 0) {
        await pool.query(
          `INSERT INTO webauthn_users (id, username, display_name) VALUES ($1, $2, $3)`,
          [userId, username, displayName],
        );
        await seedFictionalPrivateNotes(userId, username);
      } else {
        userId = existing.rows[0].id;
      }
    }

    await pool.query(
      `INSERT INTO webauthn_credentials
        (id, user_id, name, public_key, counter, device_type, backed_up, transports)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        credential.id,
        userId,
        passkeyName,
        Buffer.from(credential.publicKey),
        credential.counter,
        credentialDeviceType,
        credentialBackedUp,
        credential.transports || [],
      ],
    );

    if (session) {
      return json({
        verified: true,
        addedPasskey: {
          id: credential.id,
          name: passkeyName,
          deviceType: credentialDeviceType,
          backedUp: credentialBackedUp,
        },
      });
    }

    const sessionToken = await createSession(userId!, credential.id);
    return json(
      {
        verified: true,
        user: { id: userId, username, displayName },
      },
      200,
      { "Set-Cookie": buildSessionCookie(req.headers, sessionToken) },
    );
  }

  if (sub === "login/options") {
    const rawUsername = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    let allowCredentials: { id: string; transports?: AuthenticatorTransport[] }[] | undefined;

    if (rawUsername) {
      const creds = await pool.query<{ id: string; transports: string[] }>(
        `SELECT c.id, c.transports
         FROM webauthn_credentials c
         JOIN webauthn_users u ON u.id = c.user_id
         WHERE u.username = $1`,
        [rawUsername],
      );
      if (creds.rows.length === 0) {
        return json({ error: "해당 사용자 ID에 등록된 패스키가 없습니다." }, 404);
      }
      allowCredentials = creds.rows.map((r) => ({
        id: r.id,
        transports: (r.transports || []) as AuthenticatorTransport[],
      }));
    }

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials,
      userVerification: "preferred",
    });

    await pool.query(
      `INSERT INTO webauthn_challenges (id, challenge, type, expires_at)
       VALUES ($1, $2, 'authentication', NOW() + INTERVAL '5 minutes')`,
      [crypto.randomUUID(), options.challenge],
    );

    return json({ options });
  }

  if (sub === "login/verify") {
    const response = body.response as AuthenticationResponseJSON | undefined;
    if (!response || !response.id || !response.response || typeof response.response.clientDataJSON !== "string") {
      return json({ error: "유효한 패스키 로그인 응답이 필요합니다." }, 400);
    }

    let clientChallenge: string;
    try {
      const clientData = JSON.parse(
        Buffer.from(response.response.clientDataJSON, "base64url").toString("utf8"),
      ) as { challenge?: string };
      if (!clientData.challenge) throw new Error("Missing challenge");
      clientChallenge = clientData.challenge;
    } catch {
      return json({ error: "clientDataJSON 파싱에 실패했습니다." }, 400);
    }

    const challengeRes = await pool.query<{ id: string }>(
      `UPDATE webauthn_challenges
       SET used_at = NOW()
       WHERE challenge = $1
         AND type = 'authentication'
         AND used_at IS NULL
         AND expires_at > NOW()
       RETURNING id`,
      [clientChallenge],
    );
    if (challengeRes.rows.length === 0) {
      return json({ error: "이미 사용되었거나 만료된 챌린지입니다." }, 401);
    }

    const credRes = await pool.query<{
      id: string;
      user_id: string;
      public_key: Buffer;
      counter: string;
      transports: string[];
      username: string;
      display_name: string;
    }>(
      `SELECT c.id, c.user_id, c.public_key, c.counter::text, c.transports,
              u.username, u.display_name
       FROM webauthn_credentials c
       JOIN webauthn_users u ON u.id = c.user_id
       WHERE c.id = $1`,
      [response.id],
    );
    if (credRes.rows.length === 0) {
      return json({ error: "등록되지 않았거나 삭제된 패스키입니다." }, 401);
    }

    const cred = credRes.rows[0];
    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response,
        expectedChallenge: clientChallenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        requireUserVerification: false,
        credential: {
          id: cred.id,
          publicKey: new Uint8Array(cred.public_key),
          counter: Number(cred.counter),
          transports: (cred.transports || []) as AuthenticatorTransport[],
        },
      });
    } catch {
      return json({ error: "패스키 서명 검증에 실패했습니다." }, 401);
    }

    if (!verification.verified) {
      return json({ error: "패스키 서명 검증에 실패했습니다." }, 401);
    }

    await pool.query(
      `UPDATE webauthn_credentials
       SET counter = $1, last_used_at = NOW()
       WHERE id = $2`,
      [verification.authenticationInfo.newCounter, cred.id],
    );

    const sessionToken = await createSession(cred.user_id, cred.id);
    return json(
      {
        verified: true,
        user: {
          id: cred.user_id,
          username: cred.username,
          displayName: cred.display_name,
        },
      },
      200,
      { "Set-Cookie": buildSessionCookie(req.headers, sessionToken) },
    );
  }

  return json({ error: "지원하지 않는 경로입니다." }, 404);
}

export async function DELETE(req: Request): Promise<Response> {
  if (!isSameSiteRequest(req.headers, "DELETE")) {
    return json({ error: "허용되지 않은 교차 출처 요청입니다." }, 403);
  }
  await ensurePasskeySchema();

  const session = await getAuthenticatedSession(req.headers);
  if (!session) {
    return json({ error: "로그인이 필요합니다." }, 401);
  }

  const credId = decodeURIComponent(getSubPath(req));
  if (!credId) {
    return json({ error: "삭제할 패스키 ID가 필요합니다." }, 400);
  }

  const pool = getPool();
  const target = await pool.query<{ user_id: string }>(
    `SELECT user_id FROM webauthn_credentials WHERE id = $1`,
    [credId],
  );
  if (target.rows.length === 0) {
    return json({ error: "패스키를 찾을 수 없습니다." }, 404);
  }
  if (target.rows[0].user_id !== session.userId) {
    return json({ error: "다른 계정의 패스키는 삭제할 수 없습니다." }, 403);
  }

  const countRes = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM webauthn_credentials WHERE user_id = $1`,
    [session.userId],
  );
  if (Number(countRes.rows[0]?.count || "0") <= 1) {
    return json(
      {
        error:
          "마지막 남은 패스키는 삭제할 수 없습니다. 새 패스키를 먼저 등록한 뒤 삭제해 주세요.",
      },
      400,
    );
  }

  await pool.query(
    `DELETE FROM webauthn_credentials WHERE id = $1 AND user_id = $2`,
    [credId, session.userId],
  );

  return json({ deleted: true, id: credId });
}
