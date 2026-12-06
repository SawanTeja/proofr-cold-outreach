import fs from "node:fs";
import path from "node:path";
import { verifyFounderEmailLive } from "../src/lib/email-finder";
import { generateEmailPatterns } from "../src/lib/email-economics";
import type { Founder, Startup, VerificationTier } from "../src/lib/schemas";

const DATA_DIR = path.join(process.cwd(), "data");
const STARTUPS_PATH = path.join(DATA_DIR, "startups.json");
const FOUNDERS_PATH = path.join(DATA_DIR, "founders.json");
const AUDIT_REPORT_PATH = path.join(DATA_DIR, "email-audit-report.json");

interface DomainAuditEntry {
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

async function main() {
  const startups: Startup[] = JSON.parse(
    fs.readFileSync(STARTUPS_PATH, "utf-8")
  );
  const founders: Founder[] = JSON.parse(
    fs.readFileSync(FOUNDERS_PATH, "utf-8")
  );

  const startupById = new Map(startups.map((s) => [s.id, s]));
  const domainResults = new Map<
    string,
    Awaited<ReturnType<typeof verifyFounderEmailLive>> & { latencyMs: number }
  >();

  console.log(
    `Running live DNS (MX / SPF / DMARC) audit across ${startups.length} curated Indian startup domains...`
  );

  // Concurrency-limited batching (6 domains at a time) to be polite to DNS resolvers
  const BATCH_SIZE = 6;
  const auditEntries: DomainAuditEntry[] = [];

  for (let i = 0; i < startups.length; i += BATCH_SIZE) {
    const batch = startups.slice(i, i + BATCH_SIZE);
    const settled = await Promise.all(
      batch.map(async (startup) => {
        const sampleFounder = founders.find((f) => f.startupId === startup.id);
        const founderName = sampleFounder?.name ?? "Founder Name";
        const t0 = Date.now();
        const res = await verifyFounderEmailLive({
          domain: startup.domain,
          founderName,
          teamSizeBand: startup.teamSizeBand,
          publicEmailSource: sampleFounder?.emailDiscovery.publicEmailSource,
        });
        const latencyMs = Date.now() - t0;
        domainResults.set(startup.id, { ...res, latencyMs });

        return {
          startupId: startup.id,
          startupName: startup.name,
          domain: startup.domain,
          mxValid: res.mxValid,
          mxProvider: res.mxProvider,
          mxHostCount: res.mxRecords.length,
          spfValid: Boolean(res.spfRecord),
          dmarcPresent: Boolean(res.dmarcRecord),
          catchAllLikelihood: res.catchAllLikelihood,
          topPattern: res.candidatePatterns[0]?.pattern ?? `{first}@${startup.domain}`,
          confidenceScore: res.confidenceScore,
          verificationTier: res.verificationTier,
          latencyMs,
        } satisfies DomainAuditEntry;
      })
    );
    auditEntries.push(...settled);
  }

  // Enrich every founder record using cached live domain DNS telemetry + founder-specific patterns
  const updatedFounders: Founder[] = founders.map((founder) => {
    const startup = startupById.get(founder.startupId);
    if (!startup) return founder;
    const domainTelemetry = domainResults.get(startup.id);
    if (!domainTelemetry) return founder;

    const patterns = generateEmailPatterns(
      founder.name,
      startup.domain,
      startup.teamSizeBand
    );

    // Recompute confidence score with this founder's publicEmailSource signal
    let score = 0;
    if (domainTelemetry.mxValid) score += 45;
    if (
      [
        "Google Workspace",
        "Microsoft 365",
        "Zoho Mail",
        "Fastmail",
        "Proton Mail",
        "Enterprise Security Gateway",
      ].includes(domainTelemetry.mxProvider)
    ) {
      score += 12;
    }
    if (domainTelemetry.spfRecord) score += 10;
    if (domainTelemetry.dmarcRecord) score += 8;
    const topLikelihood = patterns[0]?.likelihood ?? 0;
    if (topLikelihood >= 50) score += 10;
    else if (topLikelihood >= 30) score += 6;
    if (founder.emailDiscovery.publicEmailSource) score += 13;
    const confidenceScore = Math.min(96, Math.max(0, score));

    let verificationTier: VerificationTier = "unverified";
    if (founder.emailDiscovery.publicEmailSource && domainTelemetry.mxValid) {
      verificationTier = "public_confirmed";
    } else if (
      domainTelemetry.mxValid &&
      domainTelemetry.catchAllLikelihood === "high"
    ) {
      verificationTier = "mx_catch_all_likely";
    } else if (domainTelemetry.mxValid && confidenceScore >= 72) {
      verificationTier = "mx_pattern_high";
    } else if (domainTelemetry.mxValid) {
      verificationTier = "mx_catch_all_likely";
    }

    return {
      ...founder,
      emailDiscovery: {
        inferredPattern: patterns[0]?.pattern ?? `{first}@${startup.domain}`,
        maskedEmail:
          patterns[0]?.maskedAddress ?? founder.emailDiscovery.maskedEmail,
        candidatePatterns: patterns.map((p) => p.pattern),
        publicEmailSource: founder.emailDiscovery.publicEmailSource,
        mxProvider: domainTelemetry.mxProvider,
        mxValid: domainTelemetry.mxValid,
        spfValid: Boolean(domainTelemetry.spfRecord),
        dmarcPresent: Boolean(domainTelemetry.dmarcRecord),
        confidenceScore,
        verificationTier,
      },
    };
  });

  fs.writeFileSync(
    FOUNDERS_PATH,
    `${JSON.stringify(updatedFounders, null, 2)}\n`,
    "utf-8"
  );

  // Aggregate empirical summary for Methodology Doc & Email Lab UI
  const totalDomains = auditEntries.length;
  const mxValidCount = auditEntries.filter((e) => e.mxValid).length;
  const spfValidCount = auditEntries.filter((e) => e.spfValid).length;
  const dmarcPresentCount = auditEntries.filter((e) => e.dmarcPresent).length;
  const avgConfidence = Math.round(
    auditEntries.reduce((sum, e) => sum + e.confidenceScore, 0) / totalDomains
  );
  const avgLatencyMs = Math.round(
    auditEntries.reduce((sum, e) => sum + e.latencyMs, 0) / totalDomains
  );

  const providerBreakdown = auditEntries.reduce<Record<string, number>>(
    (acc, entry) => {
      acc[entry.mxProvider] = (acc[entry.mxProvider] ?? 0) + 1;
      return acc;
    },
    {}
  );

  const tierBreakdown = updatedFounders.reduce<Record<string, number>>(
    (acc, f) => {
      acc[f.emailDiscovery.verificationTier] =
        (acc[f.emailDiscovery.verificationTier] ?? 0) + 1;
      return acc;
    },
    {}
  );

  const report = {
    auditedAt: new Date().toISOString(),
    summary: {
      totalStartups: totalDomains,
      totalFounders: updatedFounders.length,
      mxValidCount,
      mxValidPct: Number(((mxValidCount / totalDomains) * 100).toFixed(1)),
      spfValidCount,
      spfValidPct: Number(((spfValidCount / totalDomains) * 100).toFixed(1)),
      dmarcPresentCount,
      dmarcPresentPct: Number(
        ((dmarcPresentCount / totalDomains) * 100).toFixed(1)
      ),
      avgConfidenceScore: avgConfidence,
      avgDnsLatencyMs: avgLatencyMs,
      providerBreakdown,
      founderVerificationTierBreakdown: tierBreakdown,
    },
    domains: auditEntries,
  };

  fs.writeFileSync(
    AUDIT_REPORT_PATH,
    `${JSON.stringify(report, null, 2)}\n`,
    "utf-8"
  );

  console.log(`✔ Live DNS audit complete across ${totalDomains} domains (${updatedFounders.length} founders):`);
  console.log(`  MX Valid: ${mxValidCount}/${totalDomains} (${report.summary.mxValidPct}%)`);
  console.log(`  SPF Valid: ${spfValidCount}/${totalDomains} (${report.summary.spfValidPct}%)`);
  console.log(`  DMARC Active: ${dmarcPresentCount}/${totalDomains} (${report.summary.dmarcPresentPct}%)`);
  console.log(`  Avg Confidence: ${avgConfidence}/100 | Avg DNS Latency: ${avgLatencyMs}ms`);
  console.log("  Mail Providers:", providerBreakdown);
}

main().catch((err) => {
  console.error("Audit script failed:", err);
  process.exit(1);
});
