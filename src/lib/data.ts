import startupsJson from "@data/startups.json";
import foundersJson from "@data/founders.json";
import auditReportJson from "@data/email-audit-report.json";
import type { Founder, Startup } from "./schemas";

export interface DomainAuditEntry {
  startupId: string;
  startupName: string;
  domain: string;
  mxValid: boolean;
  mxProvider: string;
  mxHostCount: number;
  spfValid: boolean;
  dmarcPresent: boolean;
  catchAllLikelihood: string;
  topPattern: string;
  confidenceScore: number;
  verificationTier: string;
  latencyMs: number;
}

export interface EmailAuditReport {
  auditedAt: string;
  summary: {
    totalStartups: number;
    totalFounders: number;
    mxValidCount: number;
    mxValidPct: number;
    spfValidCount: number;
    spfValidPct: number;
    dmarcPresentCount: number;
    dmarcPresentPct: number;
    avgConfidenceScore: number;
    avgDnsLatencyMs: number;
    providerBreakdown: Record<string, number>;
    founderVerificationTierBreakdown: Record<string, number>;
  };
  domains: DomainAuditEntry[];
}

export interface FounderWithStartup {
  founder: Founder;
  startup: Startup;
}

export const CURATED_STARTUPS: Startup[] = startupsJson as Startup[];
export const CURATED_FOUNDERS: Founder[] = foundersJson as Founder[];
export const EMAIL_AUDIT_REPORT: EmailAuditReport =
  auditReportJson as EmailAuditReport;

export const STARTUP_BY_ID: Record<string, Startup> = Object.fromEntries(
  CURATED_STARTUPS.map((s) => [s.id, s])
);

export const FOUNDERS_WITH_STARTUPS: FounderWithStartup[] = CURATED_FOUNDERS.map(
  (founder) => ({
    founder,
    startup: STARTUP_BY_ID[founder.startupId],
  })
).filter((item): item is FounderWithStartup => Boolean(item.startup));

export const ALL_SECTORS = Array.from(
  new Set(CURATED_STARTUPS.map((s) => s.sector))
);

export const ALL_STAGES = Array.from(
  new Set(CURATED_STARTUPS.map((s) => s.stage))
);

export const ALL_CITIES = Array.from(
  new Set(CURATED_STARTUPS.map((s) => s.city))
).sort();
