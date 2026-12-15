import { auth } from "../lib/auth.js";
import {
  hasUnsafeObjectKeys,
  isSameSiteRequest,
  isXmlPayload,
} from "../lib/security.js";

function jsonError(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

async function handle(request: Request): Promise<Response> {
  if (!isSameSiteRequest(request.headers, request.method)) {
    return jsonError(403, "Cross-site request blocked");
  }

  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD") {
    return auth.handler(request);
  }

  const contentType = request.headers.get("content-type");
  if (isXmlPayload(contentType)) {
    return jsonError(415, "XML payloads are not supported");
  }

  const rawBody = await request.text();
  if (isXmlPayload(contentType, rawBody)) {
    return jsonError(415, "XML payloads are not supported");
  }

  if (rawBody.trim().length > 0 && (contentType ?? "").toLowerCase().includes("json")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return jsonError(400, "Invalid JSON payload");
    }
    if (hasUnsafeObjectKeys(parsed)) {
      return jsonError(400, "Unsafe operator keys are not allowed");
    }
  }

  const forwarded = new Request(request.url, {
    method: request.method,
    headers: request.headers,
    body: rawBody,
  });
  return auth.handler(forwarded);
}

export async function GET(request: Request): Promise<Response> {
  return handle(request);
}

export async function POST(request: Request): Promise<Response> {
  return handle(request);
}
