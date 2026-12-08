import crypto from "node:crypto";

const RATE_LIMIT_MAP = new Map<string, { count: number; resetAt: number }>();

export function sanitizeSlug(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  if (!/^[a-z0-9-]+$/.test(cleaned) || cleaned.length > 120) {
    return null;
  }
  return cleaned;
}

export function getEngagementDocId(slug: string): string {
  return `engagement-blog-${slug}`;
}

export function getDeleteSecret(): string {
  const secret =
    process.env.COMMENT_DELETE_SECRET || process.env.SANITY_API_WRITE_TOKEN;
  if (!secret) {
    throw new Error(
      "COMMENT_DELETE_SECRET or SANITY_API_WRITE_TOKEN must be configured.",
    );
  }
  return secret;
}

export function hashDeleteToken(token: string): string {
  return crypto
    .createHmac("sha256", getDeleteSecret())
    .update(token)
    .digest("hex");
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const entry = RATE_LIMIT_MAP.get(key);

  if (!entry || now > entry.resetAt) {
    RATE_LIMIT_MAP.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxRequests) {
    return false;
  }

  entry.count += 1;
  return true;
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headers.get("x-real-ip") || "unknown";
}
