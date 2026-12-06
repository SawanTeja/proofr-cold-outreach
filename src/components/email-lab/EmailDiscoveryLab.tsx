"use client";

import React from "react";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ShieldCheck,
  Server,
  Calculator,
  AlertTriangle,
  Sparkles,
  Search,
} from "lucide-react";
import {
  EMAIL_AUDIT_REPORT,
  FOUNDERS_WITH_STARTUPS,
} from "@/lib/data";
import {
  EMAIL_COST_MODELS,
  scaleCostForFounders,
} from "@/lib/email-economics";
import type { EmailVerificationResult } from "@/lib/schemas";
import { cn, formatVerificationTier } from "@/lib/utils";

export function EmailDiscoveryLab() {
  const [founderName, setFounderName] = React.useState("Soham Ganatra");
  const [domain, setDomain] = React.useState("composio.dev");
  const [teamSizeBand, setTeamSizeBand] = React.useState("11-50");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<EmailVerificationResult | null>(
    null
  );
  const [targetFounders, setTargetFounders] = React.useState(1000);

  const summary = EMAIL_AUDIT_REPORT.summary;
  const sortedProviders = Object.entries(summary.providerBreakdown).sort(
    (a, b) => b[1] - a[1]
  );

  const runLiveCheck = async (
    nextFounder = founderName,
    nextDomain = domain,
    nextTeamSize = teamSizeBand
  ) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderName: nextFounder,
          domain: nextDomain,
          teamSizeBand: nextTeamSize,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "DNS verification failed");
        setResult(null);
      } else {
        setResult(data as EmailVerificationResult);
      }
    } catch {
      setError("Network error contacting /api/verify-email.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLiveCheck();
  };

  const handleQuickPick = (founderId: string) => {
    const match = FOUNDERS_WITH_STARTUPS.find((x) => x.founder.id === founderId);
    if (!match) return;
    setFounderName(match.founder.name);
    setDomain(match.startup.domain);
    setTeamSizeBand(match.startup.teamSizeBand);
    void runLiveCheck(
      match.founder.name,
      match.startup.domain,
      match.startup.teamSizeBand
    );
  };

  return (
    <div className="space-y-6">
      {/* Live DNS & Pattern Verifier */}
      <section className="rounded-xl bg-surface border border-border p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-accent mb-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Live Zero-Cost Verification Engine
            </div>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              Founder Email Pattern Inference &amp; DNS MX / SPF / DMARC Inspector
            </h2>
            <p className="text-[13px] text-ink-muted mt-0.5">
              Runs real-time DNS lookups via Node{" "}
              <code className="font-mono text-[12px] bg-surface-subtle px-1 py-0.5 rounded">
                dns/promises
              </code>{" "}
              at $0 cost. Outputs masked candidates only — never dispatches mail.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <label className="text-[12px] text-ink-muted" htmlFor="quick-pick">
              Quick pick:
            </label>
            <select
              id="quick-pick"
              defaultValue=""
              onChange={(e) => handleQuickPick(e.target.value)}
              className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="" disabled>
                Choose a curated founder…
              </option>
              {FOUNDERS_WITH_STARTUPS.slice(0, 20).map(({ founder, startup }) => (
                <option key={founder.id} value={founder.id}>
                  {founder.name} · {startup.name} ({startup.domain})
                </option>
              ))}
            </select>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <div className="md:col-span-4">
            <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
              Founder Name
            </label>
            <input
              type="text"
              value={founderName}
              onChange={(e) => setFounderName(e.target.value)}
              placeholder="e.g. Soham Ganatra"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-[13.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
              required
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
              Company Domain
            </label>
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="e.g. composio.dev"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-[13.5px] font-mono text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
              Team Size
            </label>
            <select
              value={teamSizeBand}
              onChange={(e) => setTeamSizeBand(e.target.value)}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="2-10">2–10</option>
              <option value="11-50">11–50</option>
              <option value="51-150">51–150</option>
              <option value="151-300">151–300</option>
              <option value="300+">300+</option>
            </select>
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-ink text-white px-4 py-2 text-[13px] font-medium hover:bg-zinc-800 disabled:opacity-60 transition-colors"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              <span>{loading ? "Checking…" : "Verify Live"}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-lg bg-danger-soft border border-rose-200 px-4 py-3 text-[13px] text-rose-800">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-xl border border-border bg-canvas p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-ink">
                  {result.founderName} ·{" "}
                  <span className="font-mono text-accent">{result.domain}</span>
                </div>
                <div className="text-[12px] text-ink-muted">
                  Mail Provider:{" "}
                  <span className="font-medium text-ink">
                    {result.mxProvider}
                  </span>{" "}
                  · Catch-All Risk:{" "}
                  <span className="uppercase font-mono text-[11px]">
                    {result.catchAllLikelihood}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-[12px] font-mono font-semibold bg-surface border border-border text-ink">
                  Confidence {result.confidenceScore}/100
                </span>
                <span className="px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-accent-soft text-accent">
                  {formatVerificationTier(result.verificationTier).label}
                </span>
              </div>
            </div>

            {/* DNS Telemetry Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg bg-surface border border-border p-3 flex items-center justify-between">
                <span className="text-[12.5px] text-ink-secondary">
                  MX Records ({result.mxRecords.length})
                </span>
                {result.mxValid ? (
                  <CheckCircle2 className="h-4 w-4 text-verified" />
                ) : (
                  <XCircle className="h-4 w-4 text-danger" />
                )}
              </div>
              <div className="rounded-lg bg-surface border border-border p-3 flex items-center justify-between">
                <span className="text-[12.5px] text-ink-secondary">
                  SPF Policy (v=spf1)
                </span>
                {result.spfRecord ? (
                  <CheckCircle2 className="h-4 w-4 text-verified" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-caution" />
                )}
              </div>
              <div className="rounded-lg bg-surface border border-border p-3 flex items-center justify-between">
                <span className="text-[12.5px] text-ink-secondary">
                  DMARC Record
                </span>
                {result.dmarcRecord ? (
                  <CheckCircle2 className="h-4 w-4 text-verified" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-caution" />
                )}
              </div>
            </div>

            {/* Ranked Pattern Hypotheses */}
            <div className="space-y-2">
              <div className="text-[12px] font-medium text-ink-secondary">
                Ranked Pattern Hypotheses (Masked for Safety)
              </div>
              <div className="divide-y divide-border rounded-lg border border-border bg-surface overflow-hidden">
                {result.candidatePatterns.map((p, idx) => (
                  <div
                    key={p.pattern}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12.5px] font-medium text-ink">
                          {p.maskedAddress}
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted">
                          ({p.pattern})
                        </span>
                        {idx === 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-verified-soft text-emerald-700 text-[10.5px] font-medium">
                            Primary
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-ink-muted">
                        {p.rationale}
                      </p>
                    </div>
                    <span className="font-mono text-[12px] font-semibold text-ink-secondary shrink-0">
                      {p.likelihood}% prior
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Diagnostic Notes */}
            {result.notes.length > 0 && (
              <ul className="space-y-1 text-[12px] text-ink-secondary list-disc pl-5">
                {result.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Empirical Audit Results across Curated Indian Startups */}
      <section className="rounded-xl bg-surface border border-border p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-verified mb-1">
              <Server className="h-3.5 w-3.5" />
              Empirical Benchmark on Curated Database
            </div>
            <h3 className="text-[16px] font-semibold text-ink">
              Live DNS Audit Across {summary.totalStartups} Indian Startups (
              {summary.totalFounders} Founders)
            </h3>
          </div>
          <span className="text-[11.5px] font-mono text-ink-muted">
            data/email-audit-report.json
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-border bg-canvas p-3.5">
            <div className="text-[11.5px] text-ink-muted">Valid MX Domains</div>
            <div className="text-xl font-semibold font-mono text-ink mt-0.5">
              {summary.mxValidCount}/{summary.totalStartups}{" "}
              <span className="text-[13px] text-verified">
                ({summary.mxValidPct}%)
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-border bg-canvas p-3.5">
            <div className="text-[11.5px] text-ink-muted">SPF Configured</div>
            <div className="text-xl font-semibold font-mono text-ink mt-0.5">
              {summary.spfValidPct}%
            </div>
          </div>
          <div className="rounded-lg border border-border bg-canvas p-3.5">
            <div className="text-[11.5px] text-ink-muted">DMARC Active</div>
            <div className="text-xl font-semibold font-mono text-ink mt-0.5">
              {summary.dmarcPresentPct}%
            </div>
          </div>
          <div className="rounded-lg border border-border bg-canvas p-3.5">
            <div className="text-[11.5px] text-ink-muted">Avg Confidence</div>
            <div className="text-xl font-semibold font-mono text-accent mt-0.5">
              {summary.avgConfidenceScore}/100
            </div>
          </div>
        </div>

        {/* Mail Provider Breakdown */}
        <div className="space-y-2 pt-1">
          <div className="text-[12px] font-medium text-ink-secondary">
            Observed Mail Providers Across Indian Startups
          </div>
          <div className="space-y-2">
            {sortedProviders.map(([provider, count]) => {
              const pct = Math.round((count / summary.totalStartups) * 100);
              return (
                <div key={provider} className="space-y-1">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-ink font-medium">{provider}</span>
                    <span className="font-mono text-ink-muted">
                      {count} domains ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Per-1,000 Founder Verification Cost Calculator */}
      <section className="rounded-xl bg-surface border border-border p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-accent mb-1">
              <Calculator className="h-3.5 w-3.5" />
              Unit Economics Calculator
            </div>
            <h3 className="text-[16px] font-semibold text-ink">
              Email Finding &amp; Verification Cost per{" "}
              <span className="font-mono text-accent">
                {targetFounders.toLocaleString()}
              </span>{" "}
              Founders
            </h3>
          </div>

          <div className="flex items-center gap-3 bg-canvas border border-border rounded-lg px-3.5 py-2">
            <label
              htmlFor="founder-volume"
              className="text-[12px] text-ink-muted whitespace-nowrap"
            >
              Founders:
            </label>
            <input
              id="founder-volume"
              type="range"
              min={250}
              max={10000}
              step={250}
              value={targetFounders}
              onChange={(e) => setTargetFounders(Number(e.target.value))}
              className="w-28 accent-indigo-600"
            />
            <span className="font-mono text-[13px] font-semibold text-ink w-14 text-right">
              {targetFounders.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {EMAIL_COST_MODELS.map((tier) => {
            const totalCost = scaleCostForFounders(
              tier.costPer1000Usd,
              targetFounders
            );
            return (
              <div
                key={tier.id}
                className={cn(
                  "rounded-xl border p-4 flex flex-col justify-between space-y-4",
                  tier.recommended
                    ? "border-accent bg-accent-soft/30 ring-1 ring-indigo-200"
                    : "border-border bg-canvas"
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[13.5px] font-semibold text-ink">
                        {tier.name}
                      </div>
                      <p className="text-[12px] text-ink-muted mt-0.5">
                        {tier.tagline}
                      </p>
                    </div>
                    {tier.recommended && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent text-white text-[10.5px] font-medium shrink-0">
                        <Sparkles className="h-3 w-3" />
                        Best ROI
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold font-mono text-ink">
                      ${totalCost.toFixed(2)}
                    </span>
                    <span className="text-[12px] text-ink-muted">
                      (${tier.costPer1000Usd.toFixed(2)} / 1,000 founders)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                    <div className="rounded-md bg-surface border border-border px-2.5 py-1.5">
                      <div className="text-ink-muted">Deliverable</div>
                      <div className="font-mono font-semibold text-ink">
                        {tier.expectedDeliverablePct}
                      </div>
                    </div>
                    <div className="rounded-md bg-surface border border-border px-2.5 py-1.5">
                      <div className="text-ink-muted">Bounce Risk</div>
                      <div className="font-medium text-ink truncate" title={tier.bounceRisk}>
                        {tier.bounceRisk}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {tier.steps.map((step) => (
                      <div
                        key={step.stage}
                        className="rounded-lg bg-surface border border-border p-2.5 text-[11.5px]"
                      >
                        <div className="flex items-center justify-between gap-2 font-medium text-ink">
                          <span>{step.stage}</span>
                          <span className="font-mono text-ink-secondary shrink-0">
                            $
                            {scaleCostForFounders(
                              step.costPer1000Usd,
                              targetFounders
                            ).toFixed(2)}
                          </span>
                        </div>
                        <div className="text-ink-muted mt-0.5">
                          {step.coverageNote}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-[11.5px] leading-relaxed text-ink-secondary border-t border-border pt-3">
                  <strong className="text-ink">Trade-off:</strong>{" "}
                  {tier.tradeoffs}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
