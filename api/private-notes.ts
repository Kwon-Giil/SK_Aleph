import crypto from "node:crypto";
import { ensurePasskeySchema, getPool } from "../lib/db.js";
import {
  hasUnsafeObjectKeys,
  isSameSiteRequest,
  isXmlPayload,
} from "../lib/security.js";
import { getAuthenticatedSession } from "../lib/session.js";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function getNoteId(req: Request): string {
  const url = new URL(req.url);
  return decodeURIComponent(url.pathname.replace(/^\/api\/private-notes\/?/, ""));
}

export async function GET(req: Request): Promise<Response> {
  if (!isSameSiteRequest(req.headers, "GET")) {
    return json({ error: "허용되지 않은 교차 출처 요청입니다." }, 403);
  }
  await ensurePasskeySchema();

  const session = await getAuthenticatedSession(req.headers);
  if (!session) {
    return json({ error: "비공개 자료는 패스키 로그인 후 열람할 수 있습니다." }, 401);
  }

  const pool = getPool();
  const noteId = getNoteId(req);

  if (noteId) {
    const res = await pool.query<{
      id: string;
      user_id: string;
      category: string;
      title: string;
      content: string;
      created_at: Date;
    }>(
      `SELECT id, user_id, category, title, content, created_at
       FROM private_notes
       WHERE id = $1`,
      [noteId],
    );
    if (res.rows.length === 0) {
      return json({ error: "자료를 찾을 수 없습니다." }, 404);
    }
    const row = res.rows[0];
    if (row.user_id !== session.userId) {
      return json({ error: "다른 계정의 비공개 자료에는 접근할 수 없습니다." }, 403);
    }
    return json({
      note: {
        id: row.id,
        category: row.category,
        title: row.title,
        content: row.content,
        createdAt: row.created_at,
      },
    });
  }

  // Always scope strictly to session.userId, ignoring any ?userId= parameter
  const res = await pool.query<{
    id: string;
    category: string;
    title: string;
    content: string;
    created_at: Date;
  }>(
    `SELECT id, category, title, content, created_at
     FROM private_notes
     WHERE user_id = $1
     ORDER BY created_at ASC`,
    [session.userId],
  );

  return json({
    user: {
      id: session.userId,
      username: session.username,
      displayName: session.displayName,
    },
    notice: "과제 8 기준에 따라 실제 개인정보 없이 직접 만들어 넣은 가상(샘플) 비공개 자료입니다.",
    notes: res.rows.map((r) => ({
      id: r.id,
      category: r.category,
      title: r.title,
      content: r.content,
      createdAt: r.created_at,
    })),
  });
}

export async function POST(req: Request): Promise<Response> {
  if (!isSameSiteRequest(req.headers, "POST")) {
    return json({ error: "허용되지 않은 교차 출처 요청입니다." }, 403);
  }
  await ensurePasskeySchema();

  const session = await getAuthenticatedSession(req.headers);
  if (!session) {
    return json({ error: "비공개 자료는 패스키 로그인 후 작성할 수 있습니다." }, 401);
  }

  const raw = await req.text();
  if (isXmlPayload(req.headers.get("content-type"), raw)) {
    return json({ error: "XML 요청은 허용되지 않습니다." }, 415);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || hasUnsafeObjectKeys(parsed)) {
      return json({ error: "유효하지 않은 요청 본문입니다." }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "올바른 JSON 형식이 아닙니다." }, 400);
  }

  const category = typeof body.category === "string" ? body.category.trim().slice(0, 40) : "개인 메모";
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 100) : "";
  const content = typeof body.content === "string" ? body.content.trim().slice(0, 600) : "";
  if (!title || !content) {
    return json({ error: "제목과 내용을 모두 입력해 주세요." }, 400);
  }

  const id = `note_${crypto.randomUUID()}`;
  const pool = getPool();
  await pool.query(
    `INSERT INTO private_notes (id, user_id, category, title, content)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, session.userId, category || "개인 메모", title, content],
  );

  return json({ id, category, title, content }, 201);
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

  const noteId = getNoteId(req);
  if (!noteId) {
    return json({ error: "삭제할 자료 ID가 필요합니다." }, 400);
  }

  const pool = getPool();
  const res = await pool.query<{ user_id: string }>(
    `SELECT user_id FROM private_notes WHERE id = $1`,
    [noteId],
  );
  if (res.rows.length === 0) {
    return json({ error: "자료를 찾을 수 없습니다." }, 404);
  }
  if (res.rows[0].user_id !== session.userId) {
    return json({ error: "다른 계정의 비공개 자료는 삭제할 수 없습니다." }, 403);
  }

  await pool.query(`DELETE FROM private_notes WHERE id = $1 AND user_id = $2`, [
    noteId,
    session.userId,
  ]);
  return json({ deleted: true, id: noteId });
}
