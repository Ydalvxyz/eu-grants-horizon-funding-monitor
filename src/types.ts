export type SourceId = "eu-sedia-open-calls" | "eu-cordis-horizon-projects";

export const ALL_SOURCES: SourceId[] = [
  "eu-sedia-open-calls",
  "eu-cordis-horizon-projects",
];

export interface ActorInput {
  sources?: SourceId[];
  maxItems?: number;
  maxItemsPerSource?: number;
  keywords?: string[];
  sinceDate?: string;
}

export interface EuGrantRecord {
  recordId: string;
  source: SourceId;
  sourceName: string;
  recordType: "grant-call" | "funded-project";
  referenceId: string | null;
  acronym: string | null;
  title: string;
  status: string;
  programme: string | null;
  fundingAuthority: string | null;
  startDate: string | null;
  deadlineOrEndDate: string | null;
  publishedAt: string | null;
  budgetOrContributionEur: number | null;
  totalCostEur: number | null;
  keywords: string[];
  summary: string;
  url: string;
  contentHash: string;
  scrapedAt: string;
  metadata: Record<string, unknown>;
}
