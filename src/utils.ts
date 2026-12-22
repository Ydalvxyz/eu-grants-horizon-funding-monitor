import { createHash } from "node:crypto";
import { Actor, log } from "apify";
import type { EuGrantRecord } from "./types.js";

export const DEFAULT_USER_AGENT =
  "OrbitGuardLabs-EuGrantsMonitor/0.1 (+https://orbitguard-labs.example; Apify Actor)";

export function stripHtml(input: string | undefined | null): string {
  if (!input) return "";
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeDateToIso(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  if (!cleaned) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) {
    return `${cleaned}T00:00:00.000Z`;
  }
  // Handle CORDIS "YYYY-MM-DD HH:mm:ss"
  const spaceDate = cleaned.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})$/);
  if (spaceDate) {
    return `${spaceDate[1]}T${spaceDate[2]}.000Z`;
  }
  const parsed = new Date(cleaned);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function parseNumericEur(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/[^0-9.,-]/g, "").replace(/,/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function computeRecordId(source: string, uniqueKey: string): string {
  const digest = createHash("sha256")
    .update(`${source}::${uniqueKey.trim().toLowerCase()}`)
    .digest("hex")
    .slice(0, 16);
  return `${source}-${digest}`;
}

export function computeContentHash(parts: {
  source: string;
  title: string;
  status: string;
  summary: string;
  url: string;
  deadlineOrEndDate: string | null;
  referenceId: string | null;
}): string {
  const canonical = JSON.stringify({
    source: parts.source,
    title: parts.title.trim(),
    status: parts.status.trim(),
    summary: parts.summary.trim(),
    url: parts.url.trim(),
    deadlineOrEndDate: parts.deadlineOrEndDate ?? "",
    referenceId: parts.referenceId ?? "",
  });
  return createHash("sha256").update(canonical).digest("hex");
}

export function matchesFilters(
  record: EuGrantRecord,
  options: { keywords?: string[]; sinceDate?: string }
): boolean {
  if (options.sinceDate) {
    const sinceMs = Date.parse(options.sinceDate);
    const compareDate = record.publishedAt ?? record.startDate;
    if (!Number.isNaN(sinceMs) && compareDate) {
      const recMs = Date.parse(compareDate);
      if (!Number.isNaN(recMs) && recMs < sinceMs) {
        return false;
      }
    }
  }

  const keywords = (options.keywords ?? [])
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  if (keywords.length > 0) {
    const haystack = [
      record.title,
      record.acronym ?? "",
      record.referenceId ?? "",
      record.programme ?? "",
      record.status,
      record.fundingAuthority ?? "",
      record.summary,
      ...record.keywords,
    ]
      .join(" ")
      .toLowerCase();

    if (!keywords.some((kw) => haystack.includes(kw))) {
      return false;
    }
  }

  return true;
}

export async function safeCharge(
  eventName: string,
  count = 1
): Promise<{ chargedCount: number; limitReached: boolean }> {
  if (count <= 0) return { chargedCount: 0, limitReached: false };
  try {
    const result = await Actor.charge({ eventName, count });
    return {
      chargedCount: result?.chargedCount ?? 0,
      limitReached: Boolean(result?.eventChargeLimitReached),
    };
  } catch (err) {
    log.debug(`PPE charge skipped locally for event "${eventName}": ${(err as Error).message}`);
    return { chargedCount: 0, limitReached: false };
  }
}
