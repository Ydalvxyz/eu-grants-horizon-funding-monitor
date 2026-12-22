import type { EuGrantRecord } from "../types.js";
import {
  computeContentHash,
  computeRecordId,
  DEFAULT_USER_AGENT,
  normalizeDateToIso,
  parseNumericEur,
  stripHtml,
} from "../utils.js";

interface CordisProjectSource {
  id?: string;
  rcn?: string;
  acronym?: string;
  title?: string;
  teaser?: string;
  objective?: string;
  keywords?: string | string[];
  totalCost?: string | number;
  ecMaxContribution?: string | number;
  startDate?: string;
  endDate?: string;
  status?: string;
  lastUpdateDate?: string;
  contentUpdateDate?: string;
}

interface CordisResponse {
  content?: {
    hits?: Array<{ source?: CordisProjectSource }>;
  };
}

export function normalizeCordisProject(src: CordisProjectSource, scrapedAt: string): EuGrantRecord | null {
  const title = stripHtml(src.title ?? "");
  if (!title) return null;

  const referenceId = src.id ? String(src.id) : src.rcn ? String(src.rcn) : null;
  const acronym = src.acronym?.trim() || null;
  const status = src.status?.trim() || "FUNDED";
  const startDate = normalizeDateToIso(src.startDate);
  const deadlineOrEndDate = normalizeDateToIso(src.endDate);
  const publishedAt = normalizeDateToIso(src.lastUpdateDate ?? src.contentUpdateDate ?? src.startDate);
  const budgetOrContributionEur = parseNumericEur(src.ecMaxContribution);
  const totalCostEur = parseNumericEur(src.totalCost);

  let keywords: string[] = [];
  if (Array.isArray(src.keywords)) {
    keywords = src.keywords.map((k) => k.trim()).filter(Boolean);
  } else if (typeof src.keywords === "string") {
    keywords = src.keywords
      .split(/[,;]/)
      .map((k) => k.trim())
      .filter(Boolean);
  }
  keywords = keywords.slice(0, 15);

  const summary = stripHtml(src.teaser ?? src.objective ?? title).slice(0, 1200);
  const url = src.id
    ? `https://cordis.europa.eu/project/id/${encodeURIComponent(src.id)}`
    : "https://cordis.europa.eu/projects/en";

  const recordId = computeRecordId("eu-cordis-horizon-projects", referenceId ?? title);
  const contentHash = computeContentHash({
    source: "eu-cordis-horizon-projects",
    title,
    status,
    summary,
    url,
    deadlineOrEndDate,
    referenceId,
  });

  return {
    recordId,
    source: "eu-cordis-horizon-projects",
    sourceName: "EU CORDIS (Horizon Europe)",
    recordType: "funded-project",
    referenceId,
    acronym,
    title,
    status,
    programme: "Horizon Europe (HORIZON)",
    fundingAuthority: "European Commission (CORDIS)",
    startDate,
    deadlineOrEndDate,
    publishedAt,
    budgetOrContributionEur,
    totalCostEur,
    keywords,
    summary,
    url,
    contentHash,
    scrapedAt,
    metadata: {
      rcn: src.rcn ?? null,
      grantAgreementId: src.id ?? null,
    },
  };
}

export async function fetchCordisHorizonProjects(limit: number, scrapedAt: string): Promise<EuGrantRecord[]> {
  const fetchSize = Math.min(50, Math.max(20, limit));
  const url =
    "https://cordis.europa.eu/search/en" +
    `?q=contenttype%3D%27project%27%20AND%20frameworkProgramme%3D%27HORIZON%27&p=1&num=${fetchSize}&format=json`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": DEFAULT_USER_AGENT, Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText} from EU CORDIS API`);
    }
    const data = (await res.json()) as CordisResponse;
    const hits = data.content?.hits ?? [];
    const records: EuGrantRecord[] = [];
    for (const hit of hits) {
      if (!hit.source) continue;
      const rec = normalizeCordisProject(hit.source, scrapedAt);
      if (rec) records.push(rec);
    }
    return records;
  } finally {
    clearTimeout(timer);
  }
}
