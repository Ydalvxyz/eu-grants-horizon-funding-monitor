import type { EuGrantRecord } from "../types.js";
import {
  computeContentHash,
  computeRecordId,
  DEFAULT_USER_AGENT,
  normalizeDateToIso,
  parseNumericEur,
  stripHtml,
} from "../utils.js";

interface SediaResultItem {
  reference?: string;
  url?: string;
  summary?: string;
  content?: string;
  metadata?: Record<string, string[] | undefined>;
}

interface SediaResponse {
  totalResults?: number;
  results?: SediaResultItem[];
}

const SEDIA_STATUS_MAP: Record<string, string> = {
  "31094501": "Forthcoming",
  "31094502": "Open for submission",
  "31094503": "Closed",
};

const SEDIA_PROGRAMME_MAP: Record<string, string> = {
  "43108390": "Horizon Europe (HORIZON)",
  "43152860": "Digital Europe Programme (DIGITAL)",
  "43251567": "LIFE Programme",
  "43251814": "Innovation Fund (INNOVFUND)",
  "43252405": "Connecting Europe Facility (CEF)",
  "43353764": "Erasmus+ (ERASMUS)",
  "43298664": "Single Market Programme (SMP)",
  "43332642": "EU4Health (EU4H)",
  "44181033": "European Defence Fund (EDF)",
};

function firstMeta(meta: Record<string, string[] | undefined> | undefined, key: string): string | null {
  const arr = meta?.[key];
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const val = arr[0]?.trim();
  return val || null;
}

export function normalizeSediaItem(item: SediaResultItem, scrapedAt: string): EuGrantRecord | null {
  const meta = item.metadata ?? {};
  const title = stripHtml(firstMeta(meta, "callTitle") ?? firstMeta(meta, "title") ?? item.summary ?? "");
  if (!title) return null;

  const referenceId =
    firstMeta(meta, "identifier") ??
    firstMeta(meta, "callIdentifier") ??
    item.reference ??
    null;
  const statusCode = firstMeta(meta, "status") ?? "";
  const status = SEDIA_STATUS_MAP[statusCode] ?? (statusCode || "Open");
  const programmeCode = firstMeta(meta, "frameworkProgramme");
  const programmePeriod = firstMeta(meta, "programmePeriod");
  const programmeLabel = programmeCode ? SEDIA_PROGRAMME_MAP[programmeCode] ?? `EU Programme (${programmeCode})` : null;
  const programme = programmeLabel
    ? programmePeriod
      ? `${programmeLabel} [${programmePeriod}]`
      : programmeLabel
    : programmePeriod;

  const startDate = normalizeDateToIso(firstMeta(meta, "startDate"));
  const deadlineOrEndDate = normalizeDateToIso(firstMeta(meta, "deadlineDate") ?? firstMeta(meta, "closingDate"));
  const publishedAt = normalizeDateToIso(firstMeta(meta, "es_SortDate") ?? firstMeta(meta, "startDate"));
  const budgetOrContributionEur = parseNumericEur(firstMeta(meta, "budget"));
  const acronym = firstMeta(meta, "projectAcronym");
  const fundingAuthority = firstMeta(meta, "caName") ?? "European Commission";

  const rawKeywords = meta.keywords ?? [];
  const keywords = rawKeywords.map((k) => k.trim()).filter(Boolean).slice(0, 15);

  const summary = stripHtml(
    firstMeta(meta, "description") ??
      firstMeta(meta, "descriptionByte") ??
      item.summary ??
      item.content ??
      title
  ).slice(0, 1200);

  let url = firstMeta(meta, "url") ?? item.url ?? "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/home";
  if (url.endsWith(".json") && referenceId) {
    url = `https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/topic-details/${encodeURIComponent(referenceId)}`;
  }

  const recordId = computeRecordId("eu-sedia-open-calls", item.reference ?? referenceId ?? title);
  const contentHash = computeContentHash({
    source: "eu-sedia-open-calls",
    title,
    status,
    summary,
    url,
    deadlineOrEndDate,
    referenceId,
  });

  return {
    recordId,
    source: "eu-sedia-open-calls",
    sourceName: "EC SEDIA Funding & Tenders Portal",
    recordType: "grant-call",
    referenceId,
    acronym,
    title,
    status,
    programme,
    fundingAuthority,
    startDate,
    deadlineOrEndDate,
    publishedAt,
    budgetOrContributionEur,
    totalCostEur: null,
    keywords,
    summary,
    url,
    contentHash,
    scrapedAt,
    metadata: {
      sediaReference: item.reference ?? null,
      statusCode: statusCode || null,
      programmeCode: programmeCode ?? null,
      programmePeriod: programmePeriod ?? null,
      deadlineModel: firstMeta(meta, "deadlineModel"),
    },
  };
}

export async function fetchEuSediaOpenCalls(limit: number, scrapedAt: string): Promise<EuGrantRecord[]> {
  const pageSize = Math.min(100, Math.max(25, limit * 2));
  const endpoint = `https://api.tech.ec.europa.eu/search-api/prod/rest/search?apiKey=SEDIA&text=***&pageSize=${pageSize}&pageNumber=1`;

  const form = new FormData();
  form.append(
    "languages",
    new Blob([JSON.stringify(["en"])], { type: "application/json" })
  );
  form.append(
    "query",
    new Blob(
      [
        JSON.stringify({
          bool: {
            must: [
              { terms: { type: ["1", "2", "8"] } },
              { terms: { status: ["31094501", "31094502"] } },
            ],
          },
        }),
      ],
      { type: "application/json" }
    )
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "User-Agent": DEFAULT_USER_AGENT, Accept: "application/json" },
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText} from EC SEDIA API`);
    }
    const data = (await res.json()) as SediaResponse;
    const records: EuGrantRecord[] = [];
    for (const item of data.results ?? []) {
      const rec = normalizeSediaItem(item, scrapedAt);
      if (rec) records.push(rec);
    }
    return records;
  } finally {
    clearTimeout(timer);
  }
}
