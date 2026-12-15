export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_POLICY_ERROR =
  "비밀번호는 영문, 숫자, 특수문자를 각각 1개 이상 포함해 10자 이상이어야 합니다.";

export function validatePasswordPolicy(password: string): string | null {
  if (
    typeof password !== "string" ||
    password.length < PASSWORD_MIN_LENGTH ||
    password.length > PASSWORD_MAX_LENGTH
  ) {
    return PASSWORD_POLICY_ERROR;
  }
  const hasLetter = /[A-Za-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9\s]/.test(password);
  if (!hasLetter || !hasDigit || !hasSpecial) {
    return PASSWORD_POLICY_ERROR;
  }
  return null;
}

/**
 * Reject cross-site scripted requests (CSRF / sibling-site defense).
 */
export function isSameSiteRequest(headers: Headers, method: string): boolean {
  const site = headers.get("sec-fetch-site");
  if (!site || site === "same-origin" || site === "none") return true;
  const dest = headers.get("sec-fetch-dest");
  if (
    headers.get("sec-fetch-mode") === "navigate" &&
    method.toUpperCase() === "GET" &&
    dest !== "object" &&
    dest !== "embed"
  ) {
    return true;
  }
  return false;
}

/**
 * XXE defense: reject XML Content-Types and XML DOCTYPE/ENTITY payloads.
 */
export function isXmlPayload(contentType: string | null, rawBody?: string): boolean {
  const ct = (contentType ?? "").toLowerCase();
  if (ct.includes("xml") || ct.includes("xhtml")) return true;
  if (rawBody && /<!(?:doctype|entity)\b/i.test(rawBody)) return true;
  return false;
}

/**
 * NoSQL injection defense: recursively reject Mongo/NoSQL operator keys (`$...`)
 * and prototype-pollution keys (`__proto__`, `constructor`, `prototype`).
 */
export function hasUnsafeObjectKeys(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeObjectKeys(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (
      k.startsWith("$") ||
      k === "__proto__" ||
      k === "constructor" ||
      k === "prototype"
    ) {
      return true;
    }
    if (hasUnsafeObjectKeys(v, depth + 1)) return true;
  }
  return false;
}
