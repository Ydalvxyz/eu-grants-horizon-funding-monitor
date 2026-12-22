import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import { normalizeCordisProject } from "../src/sources/cordis.js";
import { normalizeSediaItem } from "../src/sources/sedia.js";
import { matchesFilters, normalizeDateToIso, parseNumericEur } from "../src/utils.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const datasetSchemaRaw = JSON.parse(
  readFileSync(resolve(__dirname, "../.actor/dataset_schema.json"), "utf8")
);
const ajv = new Ajv({ strict: false });
const validateRecord = ajv.compile(datasetSchemaRaw.fields);

test("normalizeSediaItem emits schema-valid record including null optional fields", () => {
  const rec = normalizeSediaItem(
    {
      reference: "13882COMPETITIVE_CALLen",
      url: "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/competitive-calls-cs/46786367",
      summary: "Enhancing SME Cybersecurity Capabilities",
      metadata: {
        callTitle: ["Enhancing SME Cybersecurity Capabilities"],
        identifier: ["DIGITAL-ECCC-2026-SME-CYBER"],
        status: ["31094502"],
        frameworkProgramme: ["43152860"],
        programmePeriod: ["2021 - 2027"],
        startDate: ["2026-03-24T00:00:00.000+0000"],
        deadlineDate: ["2026-09-30T22:59:00.000+0000"],
      },
    },
    "2026-12-22T20:00:00.000Z"
  );
  assert.ok(rec);
  assert.equal(rec.recordType, "grant-call");
  assert.equal(rec.status, "Open for submission");
  assert.equal(rec.acronym, null);
  assert.equal(rec.budgetOrContributionEur, null);
  assert.equal(rec.totalCostEur, null);
  assert.equal(validateRecord(rec), true, JSON.stringify(validateRecord.errors));
});

test("normalizeCordisProject parses EUR contribution and validates against dataset_schema.json", () => {
  const rec = normalizeCordisProject(
    {
      id: "101069359",
      rcn: "237915",
      acronym: "SolDAC",
      title: "Full spectrum Solar Direct Air Capture",
      status: "SIGNED",
      startDate: "2022-09-01",
      endDate: "2025-08-31",
      totalCost: "2073781.25",
      ecMaxContribution: "2073781.25",
      keywords: "solar, carbon capture, clean-tech",
      teaser: "Breakthrough solar direct air capture research.",
      lastUpdateDate: "2026-10-28 12:44:21",
    },
    "2026-12-22T20:00:00.000Z"
  );
  assert.ok(rec);
  assert.equal(rec.recordType, "funded-project");
  assert.equal(rec.budgetOrContributionEur, 2073781.25);
  assert.equal(rec.totalCostEur, 2073781.25);
  assert.equal(rec.publishedAt, "2026-10-28T12:44:21.000Z");
  assert.equal(validateRecord(rec), true, JSON.stringify(validateRecord.errors));
});

test("parseNumericEur and normalizeDateToIso handle European API formats", () => {
  assert.equal(parseNumericEur("2073781.25"), 2073781.25);
  assert.equal(parseNumericEur("EUR 5,000,000"), 5000000);
  assert.equal(parseNumericEur(undefined), null);
  assert.equal(normalizeDateToIso("2026-10-28 12:44:21"), "2026-10-28T12:44:21.000Z");
});

test("matchesFilters filters by keywords and sinceDate", () => {
  const rec = normalizeCordisProject(
    {
      id: "101099999",
      acronym: "HYDROMESH",
      title: "Green Hydrogen Electrolysis Grid",
      startDate: "2026-06-01",
      lastUpdateDate: "2026-11-15 10:00:00",
    },
    "2026-12-22T20:00:00.000Z"
  );
  assert.ok(rec);
  assert.equal(matchesFilters(rec, { keywords: ["hydrogen"], sinceDate: "2026-10-01" }), true);
  assert.equal(matchesFilters(rec, { keywords: ["quantum"] }), false);
  assert.equal(matchesFilters(rec, { sinceDate: "2026-12-01" }), false);
});
