"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Globe,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import type {
  CandidateProfile,
  EmailVerificationResult,
  RankedFounder,
} from "@/lib/schemas";
import { cn, formatVerificationTier, getInitials } from "@/lib/utils";

interface FounderProfileDrawerProps {
  item: RankedFounder | null;
  profile: CandidateProfile | null;
  rankPosition?: number;
  totalVisible?: number;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onDraftEmail: (item: RankedFounder) => void;
}

const SCORE_METRICS: {
  key: keyof RankedFounder["breakdown"];
  label: string;
  max: number;
}[] = [
  { key: "semantic", label: "Semantic Alignment", max: 30 },
  { key: "techAndRole", label: "Stack & Role Fit", max: 25 },
  { key: "domain", label: "Domain & Thesis", max: 20 },
  { key: "network", label: "Shared Network", max: 15 },
  { key: "stageLocation", label: "Stage & Location", max: 10 },
];

export function FounderProfileDrawer({
  item,
  profile,
  rankPosition,
  totalVisible,
  onClose,
  onPrev,
  onNext,
  onDraftEmail,
}: FounderProfileDrawerProps) {
  const [liveCheck, setLiveCheck] =
    React.useState<EmailVerificationResult | null>(null);
  const [checkingDns, setCheckingDns] = React.useState(false);
  const [dnsError, setDnsError] = React.useState<string | null>(null);

  // Reset live DNS readout whenever selected founder changes
  React.useEffect(() => {
    setLiveCheck(null);
    setDnsError(null);
    setCheckingDns(false);
  }, [item?.founder.id]);

  // Escape & arrow navigation shortcuts
  React.useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [item, onClose]);

  if (!item) return null;

  const { founder, startup, totalScore, breakdown, commonalities } = item;
  const verification = formatVerificationTier(
    liveCheck?.verificationTier ?? founder.emailDiscovery.verificationTier
  );

  const candidateSkillSet = new Set(
    (profile?.skills ?? []).map((s) => s.toLowerCase())
  );
  const candidateColleges = (profile?.education ?? []).map((e) =>
    e.institution.toLowerCase()
  );
  const candidateCompanies = (profile?.pastCompanies ?? []).map((c) =>
    c.company.toLowerCase()
  );

  const runLiveDnsCheck = async () => {
    setCheckingDns(true);
    setDnsError(null);
    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: startup.domain,
          founderName: founder.name,
          teamSizeBand: startup.teamSizeBand,
          publicEmailSource: founder.emailDiscovery.publicEmailSource,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDnsError(data.error ?? "DNS check failed.");
      } else {
        setLiveCheck(data as EmailVerificationResult);
      }
    } catch {
      setDnsError("Network error contacting /api/verify-email.");
    } finally {
      setCheckingDns(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${founder.name} profile`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-surface h-full shadow-2xl border-l border-border flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sticky Header */}
        <div className="px-6 py-4 border-b border-border flex items-start justify-between gap-4 bg-surface/95 backdrop-blur">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="h-12 w-12 rounded-full bg-surface-subtle border border-border flex items-center justify-center text-[15px] font-semibold text-ink shrink-0">
              {getInitials(founder.name)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[17px] font-semibold tracking-tight text-ink truncate">
                  {founder.name}
                </h2>
                {profile && (
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[11.5px] font-mono font-semibold",
                      totalScore >= 80
                        ? "bg-verified-soft text-emerald-700"
                        : totalScore >= 65
                          ? "bg-accent-soft text-accent"
                          : "bg-surface-subtle text-ink-secondary"
                    )}
                  >
                    {totalScore}% Match
                  </span>
                )}
                {rankPosition !== undefined && totalVisible !== undefined && (
                  <span className="text-[11px] font-mono text-ink-muted">
                    #{rankPosition} of {totalVisible}
                  </span>
                )}
              </div>
              <div className="text-[13px] text-ink-secondary mt-0.5">
                {founder.role} at{" "}
                <span className="font-medium text-ink">{startup.name}</span> ·{" "}
                {startup.stage} · {startup.city}
              </div>

              {/* Quick External Links */}
              <div className="flex flex-wrap items-center gap-3 mt-2 text-[12px]">
                <a
                  href={startup.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>{startup.domain}</span>
                </a>
                {founder.links.github && (
                  <a
                    href={founder.links.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink"
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                  </a>
                )}
                {founder.links.twitter && (
                  <a
                    href={founder.links.twitter}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>X / Twitter</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle"
            aria-label="Close profile drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* 1. Commonality Evidence Matrix + Score Breakdown */}
          {profile && (
            <section className="rounded-xl border border-indigo-200/80 bg-accent-soft/25 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                  <Sparkles className="h-4 w-4 text-accent" />
                  <span>What You Have in Common ({commonalities.length})</span>
                </div>
                <span className="text-[11px] font-mono text-accent">
                  Used to ground your email
                </span>
              </div>

              <div className="space-y-2">
                {commonalities.map((edge) => (
                  <div
                    key={edge.id}
                    className="rounded-lg bg-surface border border-border p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[11px] font-medium",
                          edge.category === "alma_mater" ||
                            edge.category === "past_company"
                            ? "bg-verified-soft text-emerald-700"
                            : edge.category === "tech_stack" ||
                                edge.category === "proof_of_work"
                              ? "bg-accent-soft text-accent"
                              : "bg-surface-subtle text-ink-secondary"
                        )}
                      >
                        {edge.label}
                      </span>
                      <span className="text-[10.5px] font-mono text-ink-muted">
                        signal {edge.weight}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12px]">
                      <div className="rounded-md bg-canvas px-2.5 py-1.5 border border-border/70">
                        <div className="text-[10.5px] uppercase tracking-wider text-ink-muted">
                          Your Fact
                        </div>
                        <div className="text-ink mt-0.5">{edge.candidateFact}</div>
                      </div>
                      <div className="rounded-md bg-canvas px-2.5 py-1.5 border border-border/70">
                        <div className="text-[10.5px] uppercase tracking-wider text-ink-muted">
                          Founder / Startup
                        </div>
                        <div className="text-ink mt-0.5">{edge.founderFact}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Transparent 5-Signal Score Breakdown */}
              <div className="pt-2 border-t border-indigo-200/60 space-y-2">
                <div className="text-[11.5px] font-medium text-ink-secondary">
                  Transparent Match Score Breakdown ({totalScore}/100)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2">
                  {SCORE_METRICS.map((m) => {
                    const val = breakdown[m.key];
                    const pct = Math.round((val / m.max) * 100);
                    return (
                      <div key={m.key} className="space-y-1">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="text-ink-secondary">{m.label}</span>
                          <span className="font-mono font-medium text-ink">
                            {val}/{m.max}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white border border-indigo-100 overflow-hidden">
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
          )}

          {/* 2. Founder Background & Experience */}
          <section className="space-y-4">
            <h3 className="text-[14px] font-semibold text-ink">
              Founder Background &amp; Experience
            </h3>
            <p className="text-[13px] leading-relaxed text-ink-secondary">
              {founder.bio}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Education */}
              <div className="rounded-xl border border-border bg-canvas p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                  <GraduationCap className="h-3.5 w-3.5 text-ink-muted" />
                  <span>Education</span>
                </div>
                <div className="space-y-2">
                  {founder.education.map((edu, idx) => {
                    const isShared = candidateColleges.some(
                      (c) =>
                        c.includes(edu.institution.toLowerCase()) ||
                        edu.institution.toLowerCase().includes(c)
                    );
                    return (
                      <div key={idx} className="text-[12.5px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-ink">
                            {edu.institution}
                          </span>
                          {isShared && (
                            <span className="px-1.5 py-0.5 rounded bg-verified-soft text-emerald-700 text-[10px] font-medium">
                              Shared
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-ink-muted">
                          {[edu.degree, edu.field, edu.gradYear]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Past Companies */}
              <div className="rounded-xl border border-border bg-canvas p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                  <Building2 className="h-3.5 w-3.5 text-ink-muted" />
                  <span>Past Experience</span>
                </div>
                <div className="space-y-2">
                  {founder.pastCompanies.map((exp, idx) => {
                    const isShared = candidateCompanies.some(
                      (c) =>
                        c.length >= 3 &&
                        (c.includes(exp.company.toLowerCase()) ||
                          exp.company.toLowerCase().includes(c))
                    );
                    return (
                      <div key={idx} className="text-[12.5px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium text-ink">
                            {exp.company}
                          </span>
                          {isShared && (
                            <span className="px-1.5 py-0.5 rounded bg-verified-soft text-emerald-700 text-[10px] font-medium">
                              Shared
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-ink-muted">
                          {exp.role}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Concrete Conversation Hooks */}
            <div className="rounded-xl border border-border bg-canvas p-3.5 space-y-2">
              <div className="text-[12px] font-semibold text-ink">
                Verified Conversation Hooks (Publicly Observable)
              </div>
              <ul className="space-y-1.5 text-[12.5px] text-ink-secondary list-disc pl-4">
                {founder.notableHooks.map((hook) => (
                  <li key={hook} className="leading-relaxed">
                    {hook}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 3. Startup Deep-Dive */}
          <section className="rounded-xl border border-border bg-surface p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[14.5px] font-semibold text-ink">
                  About {startup.name}
                </h3>
                <p className="text-[12.5px] text-ink-muted mt-0.5">
                  {startup.tagline}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface-subtle border border-border text-ink-secondary shrink-0">
                Founded {startup.foundedYear} · {startup.teamSizeBand}
              </span>
            </div>

            <p className="text-[12.5px] leading-relaxed text-ink-secondary">
              {startup.description}
            </p>

            <div className="rounded-lg bg-canvas border border-border p-3 space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Why Work Here (Curated Thesis)
              </div>
              <p className="text-[12.5px] text-ink leading-relaxed">
                {startup.whyWorkHere}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11.5px] font-medium text-ink-secondary">
                Recent Milestone
              </div>
              <p className="text-[12.5px] text-ink-secondary">
                {startup.recentMilestone}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
              <div>
                <div className="text-[11px] font-medium text-ink-muted mb-1.5">
                  Tech Stack (Highlighted = Matches Yours)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {startup.techStack.map((tech) => {
                    const matched = candidateSkillSet.has(tech.toLowerCase());
                    return (
                      <span
                        key={tech}
                        className={cn(
                          "px-2 py-0.5 rounded-md border text-[11px] font-mono",
                          matched
                            ? "bg-accent-soft border-indigo-300 text-accent font-medium"
                            : "bg-canvas border-border text-ink-secondary"
                        )}
                      >
                        {tech}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium text-ink-muted mb-1.5">
                  Investors &amp; Location
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {startup.investors.map((inv) => (
                    <span
                      key={inv}
                      className="px-2 py-0.5 rounded-md bg-canvas border border-border text-[11px] text-ink-secondary"
                    >
                      {inv}
                    </span>
                  ))}
                </div>
                <div className="inline-flex items-center gap-1 text-[11.5px] text-ink-muted">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>
                    {startup.city}
                    {startup.remoteFriendly ? " · Remote-friendly" : ""}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-ink-muted">
              <span>Target roles: {startup.hiringRoles.join(", ")}</span>
              <div className="flex items-center gap-2">
                {startup.sourceUrls.map((url, idx) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-2 hover:text-ink"
                  >
                    Source {idx + 1}
                  </a>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Live Email Discovery & DNS Verification Card */}
          <section className="rounded-xl border border-border bg-canvas p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-accent" />
                <h3 className="text-[13.5px] font-semibold text-ink">
                  Email Discovery &amp; DNS Verification
                </h3>
              </div>
              <button
                type="button"
                disabled={checkingDns}
                onClick={() => void runLiveDnsCheck()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-surface text-[12px] font-medium text-ink hover:bg-surface-subtle disabled:opacity-60"
              >
                {checkingDns ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>{checkingDns ? "Checking DNS…" : "Run Live DNS Check"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface border border-border px-3.5 py-2.5">
              <div>
                <div className="font-mono text-[13px] font-medium text-ink">
                  {liveCheck?.candidatePatterns[0]?.maskedAddress ??
                    founder.emailDiscovery.maskedEmail}
                </div>
                <div className="text-[11.5px] text-ink-muted">
                  Pattern:{" "}
                  <span className="font-mono">
                    {liveCheck?.candidatePatterns[0]?.pattern ??
                      founder.emailDiscovery.inferredPattern}
                  </span>{" "}
                  · Provider:{" "}
                  <span className="font-medium text-ink">
                    {liveCheck?.mxProvider ?? founder.emailDiscovery.mxProvider}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-surface-subtle text-ink">
                  {liveCheck?.confidenceScore ??
                    founder.emailDiscovery.confidenceScore}
                  /100
                </span>
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[11px] font-medium",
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
                  {verification.label}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11.5px]">
              <div className="rounded-lg bg-surface border border-border px-2.5 py-1.5 flex items-center justify-between">
                <span>MX Valid</span>
                {(liveCheck ? liveCheck.mxValid : founder.emailDiscovery.mxValid) ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-verified" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-danger" />
                )}
              </div>
              <div className="rounded-lg bg-surface border border-border px-2.5 py-1.5 flex items-center justify-between">
                <span>SPF</span>
                {(liveCheck
                  ? Boolean(liveCheck.spfRecord)
                  : founder.emailDiscovery.spfValid) ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-verified" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-caution" />
                )}
              </div>
              <div className="rounded-lg bg-surface border border-border px-2.5 py-1.5 flex items-center justify-between">
                <span>DMARC</span>
                {(liveCheck
                  ? Boolean(liveCheck.dmarcRecord)
                  : founder.emailDiscovery.dmarcPresent) ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-verified" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 text-caution" />
                )}
              </div>
            </div>

            {dnsError && (
              <div className="text-[12px] text-danger">{dnsError}</div>
            )}

            {liveCheck && (
              <div className="space-y-1 text-[11.5px] text-ink-secondary pt-1">
                <div className="font-mono text-[11px] text-ink-muted">
                  Live MX:{" "}
                  {liveCheck.mxRecords
                    .slice(0, 2)
                    .map((m) => m.exchange)
                    .join(", ") || "None"}
                </div>
                {liveCheck.notes.slice(0, 2).map((n) => (
                  <div key={n}>• {n}</div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="px-6 py-3.5 border-t border-border bg-surface flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!onPrev}
              onClick={onPrev}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-[12.5px] font-medium text-ink-secondary hover:bg-surface-subtle disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={!onNext}
              onClick={onNext}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-[12.5px] font-medium text-ink-secondary hover:bg-surface-subtle disabled:opacity-40"
            >
              <span>Next</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onDraftEmail(item)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800 transition-colors"
          >
            <Mail className="h-4 w-4" />
            <span>Draft Personalized Email</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
