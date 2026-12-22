# EU Grants & Horizon Europe Funding Monitor

**Built by OrbitGuard Labs**

Structured European Union non-dilutive grant calls and funded R&D project intelligence directly from **official European Commission APIs**:

- **EC SEDIA Funding & Tenders Portal** (`eu-sedia-open-calls`): Live open and forthcoming EU grant calls across Horizon Europe, Digital Europe, LIFE, Innovation Fund, CEF, EU4Health, and EIC.
- **EU CORDIS Horizon Europe Projects** (`eu-cordis-horizon-projects`): Official European Commission database of funded Horizon Europe R&D grants with EU contribution amounts, total budgets, project timelines, and research abstracts.

## Ideal B2B Use Cases

- **Grant Consultancies & Non-Dilutive Funding Advisors**: Automated weekly alerts for new Horizon Europe, Digital Europe, and Innovation Fund open calls.
- **Deep-Tech, Climate-Tech & Biotech Startups**: Discover open EU grant deadlines and benchmark previously funded Horizon Europe consortia and grant sizes.
- **University Tech-Transfer & Corporate R&D Teams**: Track EU research priorities, funded competitors, and consortium opportunities via API or MCP.

## Pricing (Pay-Per-Event)

| Event | Price | Description |
| --- | --- | --- |
| `run-start` | `$0.01` | Charged once per Actor run |
| `eu-grant-record-extracted` | `$0.005` | Charged per normalized grant call or funded project pushed to the dataset |

## Sample Output

```json
{
  "recordId": "eu-cordis-horizon-projects-9f8e7d6c5b4a3210",
  "source": "eu-cordis-horizon-projects",
  "sourceName": "EU CORDIS (Horizon Europe)",
  "recordType": "funded-project",
  "referenceId": "101069359",
  "acronym": "SolDAC",
  "title": "Full spectrum SOLar Direct Air Capture & conversion",
  "status": "SIGNED",
  "programme": "Horizon Europe (HORIZON)",
  "fundingAuthority": "European Commission (CORDIS)",
  "startDate": "2022-09-01T00:00:00.000Z",
  "deadlineOrEndDate": "2025-08-31T00:00:00.000Z",
  "publishedAt": "2026-10-28T12:44:21.000Z",
  "budgetOrContributionEur": 2073781.25,
  "totalCostEur": 2073781.25,
  "keywords": ["solar", "carbon capture"],
  "summary": "Breakthrough technology for solar direct air capture...",
  "url": "https://cordis.europa.eu/project/id/101069359",
  "contentHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "scrapedAt": "2026-12-22T20:00:00.000Z",
  "metadata": {
    "rcn": "237915",
    "grantAgreementId": "101069359"
  }
}
```

## Zero-Config Default Run

Click **Start** with default settings to fetch **60 live EU grant records** (30 open/forthcoming EC SEDIA calls + 30 funded CORDIS Horizon Europe projects) plus a `RUN_SUMMARY` report in the Key-Value Store.
