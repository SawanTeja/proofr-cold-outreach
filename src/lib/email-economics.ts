import { maskEmail, normalizeDomain } from "./utils";

export interface EmailPatternCandidate {
  pattern: string;
  maskedAddress: string;
  likelihood: number;
  rationale: string;
}

export interface CostTierBreakdown {
  id: "diy_opensource" | "hybrid_production" | "commercial_saas";
  name: string;
  tagline: string;
  costPer1000Usd: number;
  expectedDeliverablePct: string;
  bounceRisk: string;
  recommended?: boolean;
  steps: {
    stage: string;
    tool: string;
    costPer1000Usd: number;
    coverageNote: string;
  }[];
  tradeoffs: string;
}

/**
 * Splits a founder's name into normalized ASCII tokens for pattern inference.
 */
export function parseFounderNameParts(fullName: string): {
  first: string;
  last: string;
  firstInitial: string;
} {
  const cleaned = fullName
    .trim()
    .replace(/\b(dr|mr|ms|mrs|prof)\.?\s+/gi, "")
    .replace(/[^a-zA-Z\s-]/g, " ")
    .toLowerCase();

  const parts = cleaned.split(/[\s-]+/).filter(Boolean);
  const first = parts[0] ?? "founder";
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  return {
    first,
    last,
    firstInitial: first[0] ?? "f",
  };
}

/**
 * Generates startup email pattern hypotheses ranked by team-size priors.
 * Real addresses are masked before returning to the UI so unverified/real
 * founder emails are never leaked in plain text.
 */
export function generateEmailPatterns(
  founderName: string,
  rawDomain: string,
  teamSizeBand = "11-50"
): EmailPatternCandidate[] {
  const domain = normalizeDomain(rawDomain);
  const { first, last, firstInitial } = parseFounderNameParts(founderName);

  const isSmallTeam =
    /^(1-10|2-10|11-50|10-50|1-25|1-50)$/i.test(teamSizeBand.trim()) ||
    /\b([1-4]?\d)\b/.test(teamSizeBand.split("-")[0] ?? "");

  if (!last) {
    return [
      {
        pattern: `{first}@${domain}`,
        maskedAddress: maskEmail(`${first}@${domain}`),
        likelihood: 85,
        rationale: "Single-token founder name; first-name local part dominates.",
      },
      {
        pattern: `founders@${domain}`,
        maskedAddress: maskEmail(`founders@${domain}`),
        likelihood: 15,
        rationale: "Fallback shared founding-team inbox.",
      },
    ];
  }

  if (isSmallTeam) {
    return [
      {
        pattern: `{first}@${domain}`,
        maskedAddress: maskEmail(`${first}@${domain}`),
        likelihood: 64,
        rationale:
          "Dominant convention (~60–70%) at Seed/Series A Indian startups (<50 team) on Google Workspace.",
      },
      {
        pattern: `{first}.{last}@${domain}`,
        maskedAddress: maskEmail(`${first}.${last}@${domain}`),
        likelihood: 20,
        rationale:
          "Second most common; adopted early by repeat founders planning for scale.",
      },
      {
        pattern: `{f}{last}@${domain}`,
        maskedAddress: maskEmail(`${firstInitial}${last}@${domain}`),
        likelihood: 8,
        rationale: "Compact initial+surname format used by technical teams.",
      },
      {
        pattern: `{first}{last}@${domain}`,
        maskedAddress: maskEmail(`${first}${last}@${domain}`),
        likelihood: 5,
        rationale: "Concatenated full name without separator.",
      },
      {
        pattern: `{first}_{last}@${domain}`,
        maskedAddress: maskEmail(`${first}_${last}@${domain}`),
        likelihood: 3,
        rationale: "Underscore-delimited format (uncommon in modern SaaS).",
      },
    ];
  }

  return [
    {
      pattern: `{first}.{last}@${domain}`,
      maskedAddress: maskEmail(`${first}.${last}@${domain}`),
      likelihood: 52,
      rationale:
        "Standard collision-safe convention once startups scale past ~50 employees.",
    },
    {
      pattern: `{first}@${domain}`,
      maskedAddress: maskEmail(`${first}@${domain}`),
      likelihood: 28,
      rationale:
        "Founders often retain their original first-name alias even after scaling.",
    },
    {
      pattern: `{f}{last}@${domain}`,
      maskedAddress: maskEmail(`${firstInitial}${last}@${domain}`),
      likelihood: 10,
      rationale: "Common secondary pattern on Microsoft 365 & enterprise setups.",
    },
    {
      pattern: `{first}{last}@${domain}`,
      maskedAddress: maskEmail(`${first}${last}@${domain}`),
      likelihood: 6,
      rationale: "Concatenated full name without dots.",
    },
    {
      pattern: `{first}_{last}@${domain}`,
      maskedAddress: maskEmail(`${first}_${last}@${domain}`),
      likelihood: 4,
      rationale: "Legacy underscore format.",
    },
  ];
}

/**
 * Auditable per-1,000 founder email finding & verification unit economics.
 * Used identically in the Email Discovery Lab UI and docs/METHODOLOGY.md.
 */
export const EMAIL_COST_MODELS: CostTierBreakdown[] = [
  {
    id: "diy_opensource",
    name: "Tier A · Frugal Open-Source Waterfall",
    tagline: "Zero paid APIs — pure OSINT, DNS, and self-hosted SMTP checks",
    costPer1000Usd: 1.25,
    expectedDeliverablePct: "62% – 72%",
    bounceRisk: "Moderate (4–7% on catch-all domains)",
    steps: [
      {
        stage: "1. Public OSINT & GitHub Metadata",
        tool: "Public company pages + GitHub public commit API (free)",
        costPer1000Usd: 0,
        coverageNote: "Confirms ~15–22% of technical founders directly at $0.",
      },
      {
        stage: "2. Pattern Inference + Live DNS MX/SPF/DMARC",
        tool: "Node dns/promises (run right inside FoundrPath)",
        costPer1000Usd: 0,
        coverageNote:
          "Eliminates dead/parked domains and identifies Google/M365/Zoho mail servers.",
      },
      {
        stage: "3. Rate-Limited SMTP RCPT Probe (No DATA)",
        tool: "Self-hosted Reacher / custom verifier on $5/mo clean VPS (rDNS + port 25)",
        costPer1000Usd: 1.25,
        coverageNote:
          "Amortized across 4k checks/mo; accurately flags invalid mailboxes on non-catch-all MX.",
      },
    ],
    tradeoffs:
      "Cheapest possible pipeline (~$1.25/1k), but residential/serverless IPs block port 25, and Google Workspace/Cloudflare catch-all domains (~35–45% of Indian startups) cannot be conclusively verified via raw SMTP alone.",
  },
  {
    id: "hybrid_production",
    name: "Tier B · Hybrid Production Waterfall",
    tagline: "Free DIY filtering first + low-cost selective verification only on misses",
    costPer1000Usd: 6.4,
    expectedDeliverablePct: "88% – 93%",
    bounceRisk: "Low (<1.8% bounce rate)",
    recommended: true,
    steps: [
      {
        stage: "1. Free Public OSINT + DNS MX/SPF/DMARC",
        tool: "FoundrPath open-source pipeline",
        costPer1000Usd: 0,
        coverageNote:
          "Directly resolves ~20% via public sources and filters ~5% dead domains before spending $0.01.",
      },
      {
        stage: "2. Bulk Verification on Ranked Patterns (~750 founders × 2 top patterns)",
        tool: "MillionVerifier / Reoon bulk credits (~$0.0006–$0.001/check)",
        costPer1000Usd: 1.5,
        coverageNote:
          "Verifies non-catch-all mailboxes cleanly at scale without burning VPS IP reputation.",
      },
      {
        stage: "3. Catch-All & Miss Fallback (~200 high-priority founders)",
        tool: "BounceBan catch-all check + selective Prospeo/Hunter credits (~$0.025/hit)",
        costPer1000Usd: 4.9,
        coverageNote:
          "Only triggered for high-match founders where DNS/bulk returned catch-all or unknown.",
      },
    ],
    tradeoffs:
      "Best real-world ROI (~91% cheaper than commercial SaaS): keeps sender domain reputation safe (<2% bounce) while staying under $7 per 1,000 founders.",
  },
  {
    id: "commercial_saas",
    name: "Tier C · All-Commercial SaaS Baseline",
    tagline: "Standard outbound sales stack (Apollo / Hunter + ZeroBounce)",
    costPer1000Usd: 78.0,
    expectedDeliverablePct: "90% – 94%",
    bounceRisk: "Low (<1.5% bounce rate)",
    steps: [
      {
        stage: "1. Contact Database & Finder Credits",
        tool: "Apollo.io / Hunter.io / Clay waterfall (~$0.05–$0.07/email)",
        costPer1000Usd: 68.0,
        coverageNote:
          "Fast turnkey lookup, though Indian Pre-Seed/Seed coverage still lags US startups.",
      },
      {
        stage: "2. Third-Party Verification",
        tool: "ZeroBounce / NeverBounce (~$0.008–$0.01/check)",
        costPer1000Usd: 10.0,
        coverageNote: "High accuracy, redundant on already-known patterns.",
      },
    ],
    tradeoffs:
      "Simple to wire up, but 12× more expensive than our Hybrid Waterfall and often misses freshly-launched YC/Pre-seed Indian startups.",
  },
];

export function scaleCostForFounders(
  costPer1000Usd: number,
  founderCount: number
): number {
  return Number(((costPer1000Usd * founderCount) / 1000).toFixed(2));
}
