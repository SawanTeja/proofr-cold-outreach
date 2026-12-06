"use client";

import React from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  GraduationCap,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { AppShell, type WorkspaceTab } from "@/components/layout/AppShell";
import { EmailDiscoveryLab } from "@/components/email-lab/EmailDiscoveryLab";
import {
  ALL_SECTORS,
  CURATED_STARTUPS,
  EMAIL_AUDIT_REPORT,
  FOUNDERS_WITH_STARTUPS,
} from "@/lib/data";
import { cn, formatVerificationTier, getInitials } from "@/lib/utils";

export default function HomePage() {
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>("discover");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedSector, setSelectedSector] = React.useState<string>("All");

  const filteredFounders = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FOUNDERS_WITH_STARTUPS.filter(({ founder, startup }) => {
      if (selectedSector !== "All" && startup.sector !== selectedSector) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        founder.name,
        founder.role,
        startup.name,
        startup.sector,
        startup.city,
        startup.tagline,
        ...startup.techStack,
        ...founder.education.map((e) => e.institution),
        ...founder.pastCompanies.map((c) => c.company),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [searchQuery, selectedSector]);

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      founderCount={FOUNDERS_WITH_STARTUPS.length}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveTab("email-lab")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800 transition-colors"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Live DNS Verifier</span>
        </button>
      }
    >
      {activeTab === "email-lab" && <EmailDiscoveryLab />}

      {activeTab === "discover" && (
        <div className="space-y-5">
          {/* Curated Database Banner */}
          <section className="rounded-xl bg-surface border border-border p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-verified-soft text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Phase 1 Live · {CURATED_STARTUPS.length} Curated Indian Startups ·{" "}
                {FOUNDERS_WITH_STARTUPS.length} Founders
              </div>
              <h2 className="text-[18px] font-semibold tracking-tight text-ink">
                Curated Indian Startup Founder Pool
              </h2>
              <p className="text-[13px] leading-relaxed text-ink-secondary">
                Hand-sourced, ToS-compliant pool of high-conviction Indian
                startups across AI, DevTools, Consumer AI, Career-Tech, Fintech,
                SaaS &amp; Cloud Infra — live-audited for MX/SPF/DMARC. Phase 2
                &amp; 3 will personalize ranking against your uploaded CV.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 shrink-0">
              <div className="rounded-lg border border-border bg-canvas px-3 py-2">
                <div className="text-[11px] text-ink-muted">Startups</div>
                <div className="text-[17px] font-semibold font-mono text-ink">
                  {CURATED_STARTUPS.length}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-canvas px-3 py-2">
                <div className="text-[11px] text-ink-muted">Founders</div>
                <div className="text-[17px] font-semibold font-mono text-ink">
                  {FOUNDERS_WITH_STARTUPS.length}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-canvas px-3 py-2">
                <div className="text-[11px] text-ink-muted">Valid MX</div>
                <div className="text-[17px] font-semibold font-mono text-verified">
                  {EMAIL_AUDIT_REPORT.summary.mxValidPct}%
                </div>
              </div>
            </div>
          </section>

          {/* Search & Sector Filters */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search founder, startup, IIT/NIT/BITS, past company, or stack (e.g. Next.js, Go, YC)…"
                className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-[13.5px] text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              {["All", ...ALL_SECTORS].map((sector) => (
                <button
                  key={sector}
                  type="button"
                  onClick={() => setSelectedSector(sector)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap border transition-colors",
                    selectedSector === sector
                      ? "bg-ink text-white border-ink"
                      : "bg-surface text-ink-secondary border-border hover:border-border-strong"
                  )}
                >
                  {sector}
                </button>
              ))}
            </div>
          </div>

          {/* Founder Cards */}
          <div className="text-[12px] text-ink-muted">
            Showing{" "}
            <span className="font-mono font-medium text-ink">
              {filteredFounders.length}
            </span>{" "}
            of {FOUNDERS_WITH_STARTUPS.length} curated founders
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFounders.map(({ founder, startup }) => {
              const verification = formatVerificationTier(
                founder.emailDiscovery.verificationTier
              );
              return (
                <article
                  key={founder.id}
                  className="rounded-xl bg-surface border border-border p-4 hover:border-border-strong transition-colors flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-3">
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-full bg-surface-subtle border border-border flex items-center justify-center text-[13px] font-semibold text-ink shrink-0">
                          {getInitials(founder.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-[14.5px] font-semibold text-ink truncate">
                              {founder.name}
                            </h3>
                            {founder.isTechnical && (
                              <span className="px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-[10.5px] font-medium text-ink-secondary">
                                Technical
                              </span>
                            )}
                          </div>
                          <div className="text-[12.5px] text-ink-secondary truncate">
                            {founder.role} at{" "}
                            <span className="font-medium text-ink">
                              {startup.name}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-accent-soft text-accent shrink-0">
                        {startup.stage}
                      </span>
                    </div>

                    {/* Tagline */}
                    <p className="text-[12.5px] leading-relaxed text-ink-secondary">
                      {startup.tagline}
                    </p>

                    {/* Background Signals */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-ink-muted">
                      {founder.education[0] && (
                        <span className="inline-flex items-center gap-1">
                          <GraduationCap className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                          {founder.education[0].institution}
                        </span>
                      )}
                      {founder.pastCompanies[0] && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                          Ex-{founder.pastCompanies[0].company}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                        {startup.city}
                      </span>
                    </div>

                    {/* Tech Stack Chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {startup.techStack.slice(0, 5).map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 rounded-md bg-canvas border border-border text-[11px] font-mono text-ink-secondary"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Footer Email Telemetry */}
                  <div className="pt-3 border-t border-border flex items-center justify-between gap-2 text-[11.5px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full font-medium truncate",
                          verification.tone === "emerald" &&
                            "bg-verified-soft text-emerald-700",
                          verification.tone === "indigo" &&
                            "bg-accent-soft text-accent",
                          verification.tone === "amber" &&
                            "bg-caution-soft text-amber-800",
                          verification.tone === "zinc" &&
                            "bg-surface-subtle text-ink-muted"
                        )}
                      >
                        {founder.emailDiscovery.confidenceScore}% ·{" "}
                        {founder.emailDiscovery.mxProvider}
                      </span>
                      <span className="font-mono text-ink-muted truncate hidden sm:inline">
                        {founder.emailDiscovery.maskedEmail}
                      </span>
                    </div>

                    <a
                      href={startup.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink font-medium shrink-0"
                    >
                      <span>{startup.domain}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {(activeTab === "background" || activeTab === "tracker") && (
        <section className="rounded-xl bg-surface border border-border p-8 text-center space-y-3 max-w-xl mx-auto mt-8">
          <div className="h-10 w-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="text-[16px] font-semibold text-ink">
            {activeTab === "background"
              ? "CV Upload & Structured Fact Extraction — Ships in Phase 2"
              : "Outreach Pipeline CRM — Ships in Phase 5"}
          </h2>
          <p className="text-[13px] text-ink-muted leading-relaxed">
            {activeTab === "background"
              ? "Upload a PDF/DOCX CV or fill guided questions to transparently extract your colleges, past companies, tech stack, and proof-of-work — then rank all 70 curated Indian startup founders automatically."
              : "Track every founder from Draft Ready → Sent (Test) → Follow-up Due → Replied → Call Booked, with sent snapshots, 4-day follow-up drafts, and CSV export."}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("discover")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800"
            >
              <span>Browse 70 Curated Founders</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("email-lab")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface text-ink text-[13px] font-medium hover:bg-surface-subtle"
            >
              <span>Try Live DNS Lab</span>
            </button>
          </div>
        </section>
      )}
    </AppShell>
  );
}
