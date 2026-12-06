"use client";

import React from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  Filter,
  GraduationCap,
  Mail,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type {
  CandidateProfile,
  OutreachRecord,
  RankedFounder,
  StartupStage,
} from "@/lib/schemas";
import {
  ALL_CITIES,
  ALL_SECTORS,
  ALL_STAGES,
  CURATED_STARTUPS,
  EMAIL_AUDIT_REPORT,
} from "@/lib/data";
import { DEMO_CANDIDATE_PRESETS } from "@/lib/demo-candidates";
import {
  cn,
  formatOutreachStatus,
  formatVerificationTier,
  getInitials,
} from "@/lib/utils";

type SortOption = "match" | "confidence" | "stage";

const STAGE_ORDER: Record<StartupStage, number> = {
  "Pre-Seed": 1,
  Seed: 2,
  Bootstrapped: 3,
  "Series A": 4,
  "Series B": 5,
  Growth: 6,
};

interface FounderDiscoveryFeedProps {
  rankedFounders: RankedFounder[];
  profile: CandidateProfile | null;
  outreachMap: Record<string, OutreachRecord>;
  onLoadDemoPreset: (presetId: string) => void;
  onGoToBackground: () => void;
  onSelectFounder: (item: RankedFounder) => void;
  onDraftEmail: (item: RankedFounder) => void;
}

export function FounderDiscoveryFeed({
  rankedFounders,
  profile,
  outreachMap,
  onLoadDemoPreset,
  onGoToBackground,
  onSelectFounder,
  onDraftEmail,
}: FounderDiscoveryFeedProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedSector, setSelectedSector] = React.useState<string>("All");
  const [selectedStage, setSelectedStage] = React.useState<string>("All");
  const [selectedCity, setSelectedCity] = React.useState<string>("All");
  const [technicalOnly, setTechnicalOnly] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<SortOption>("match");

  const searchRef = React.useRef<HTMLInputElement>(null);

  // Press "/" to focus search bar quickly
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = rankedFounders.filter((item) => {
      const { founder, startup } = item;
      if (selectedSector !== "All" && startup.sector !== selectedSector) {
        return false;
      }
      if (selectedStage !== "All" && startup.stage !== selectedStage) {
        return false;
      }
      if (selectedCity !== "All" && startup.city !== selectedCity) {
        return false;
      }
      if (technicalOnly && !founder.isTechnical) {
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
        ...startup.investors,
        ...founder.education.map((e) => e.institution),
        ...founder.pastCompanies.map((c) => c.company),
        ...item.commonalities.map((c) => c.label),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortBy === "confidence") {
      return [...list].sort(
        (a, b) =>
          b.founder.emailDiscovery.confidenceScore -
          a.founder.emailDiscovery.confidenceScore
      );
    }
    if (sortBy === "stage") {
      return [...list].sort(
        (a, b) =>
          (STAGE_ORDER[a.startup.stage] ?? 99) -
          (STAGE_ORDER[b.startup.stage] ?? 99)
      );
    }
    return list;
  }, [
    rankedFounders,
    searchQuery,
    selectedSector,
    selectedStage,
    selectedCity,
    technicalOnly,
    sortBy,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedSector !== "All" ||
    selectedStage !== "All" ||
    selectedCity !== "All" ||
    technicalOnly;

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedSector("All");
    setSelectedStage("All");
    setSelectedCity("All");
    setTechnicalOnly(false);
  };

  return (
    <div className="space-y-5">
      {/* Top Personalization Banner + Instant Demo Contrast Switcher */}
      {profile ? (
        <section className="rounded-xl bg-surface border border-indigo-200/80 p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-accent">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Ranked via Hybrid Semantic + Commonality Graph ·{" "}
              {rankedFounders.length} Founders Scored
            </div>
            <h2 className="text-[16px] font-semibold text-ink">
              Matches for {profile.name}{" "}
              <span className="font-normal text-ink-secondary">
                · {profile.targetRole}
              </span>
            </h2>
            <p className="text-[12.5px] text-ink-muted">
              {profile.education[0]?.institution && (
                <span>{profile.education[0].institution} · </span>
              )}
              {profile.skills.length} skills · {profile.projects.length} projects
              · Click any founder to inspect shared evidence or draft a grounded
              cold email.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[11.5px] text-ink-muted hidden sm:inline">
              Compare preset:
            </span>
            {DEMO_CANDIDATE_PRESETS.map((preset) => {
              const active = profile.name === preset.profile.name;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onLoadDemoPreset(preset.id)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors",
                    active
                      ? "bg-accent-soft text-accent border-indigo-300"
                      : "bg-canvas text-ink-secondary border-border hover:border-border-strong"
                  )}
                >
                  {preset.id === "fullstack-ai-builder"
                    ? "Aarav (AI)"
                    : "Meera (Systems)"}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onGoToBackground}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface text-[12px] font-medium text-ink hover:bg-surface-subtle"
            >
              <span>Edit CV</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-xl bg-surface border border-border p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-accent-soft text-accent">
              <Sparkles className="h-3 w-3" />
              {CURATED_STARTUPS.length} Curated Indian Startups ·{" "}
              {rankedFounders.length} Founders ·{" "}
              {EMAIL_AUDIT_REPORT.summary.mxValidPct}% Verified MX
            </div>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">
              Add your CV or load a 1-click profile to rank founders by what you
              have in common
            </h2>
            <p className="text-[13px] text-ink-secondary leading-relaxed">
              See exact alumni ties, shared tech stack, past company overlap,
              and best-matching project hooks for every founder.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoToBackground}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Upload CV</span>
            </button>
            <button
              type="button"
              onClick={() => onLoadDemoPreset("fullstack-ai-builder")}
              className="px-3 py-2 rounded-lg border border-border bg-canvas text-[12.5px] font-medium text-ink hover:bg-surface-subtle"
            >
              Demo: Full-Stack AI
            </button>
            <button
              type="button"
              onClick={() => onLoadDemoPreset("backend-fintech-systems")}
              className="px-3 py-2 rounded-lg border border-border bg-canvas text-[12.5px] font-medium text-ink hover:bg-surface-subtle"
            >
              Demo: Systems &amp; Fintech
            </button>
          </div>
        </section>
      )}

      {/* Search + Sector Bar */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search founder, startup, IIT/NIT, investor (YC, Lightspeed), or stack… (press "/")'
              className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-[13.5px] text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value)}
              aria-label="Filter by stage"
              className="rounded-lg border border-border bg-surface px-2.5 py-2 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="All">All Stages</option>
              {ALL_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="Filter by city"
              className="rounded-lg border border-border bg-surface px-2.5 py-2 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="All">All Cities</option>
              {ALL_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setTechnicalOnly((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-[12.5px] font-medium transition-colors",
                technicalOnly
                  ? "bg-accent-soft border-indigo-300 text-accent"
                  : "bg-surface border-border text-ink-secondary hover:border-border-strong"
              )}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Technical</span>
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-2 text-[12.5px]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-ink-muted" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort founders"
                className="bg-transparent text-ink font-medium focus:outline-none"
              >
                <option value="match">
                  {profile ? "Sort: Best Match" : "Sort: Curated Order"}
                </option>
                <option value="confidence">Sort: Email Confidence</option>
                <option value="stage">Sort: Earliest Stage</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sector Pills */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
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

          <div className="flex items-center gap-2 text-[12px] text-ink-muted">
            <span>
              Showing{" "}
              <strong className="font-mono text-ink">{filtered.length}</strong>{" "}
              of {rankedFounders.length}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-accent hover:underline font-medium"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Ranked Founder List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-surface border border-border p-10 text-center space-y-2">
          <div className="text-[14.5px] font-semibold text-ink">
            No founders match your current filters
          </div>
          <p className="text-[12.5px] text-ink-muted">
            Try clearing a city/stage filter or broadening your search term.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 px-3.5 py-1.5 rounded-lg bg-ink text-white text-[12.5px] font-medium"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item, idx) => {
            const { founder, startup, totalScore, commonalities } = item;
            const verification = formatVerificationTier(
              founder.emailDiscovery.verificationTier
            );
            const outreach = outreachMap[founder.id];
            const outreachMeta = outreach
              ? formatOutreachStatus(outreach.status)
              : null;

            return (
              <article
                key={founder.id}
                onClick={() => onSelectFounder(item)}
                className="group cursor-pointer rounded-xl bg-surface border border-border p-4 hover:border-indigo-300 hover:shadow-xs transition-all flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-3">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="relative h-10 w-10 rounded-full bg-surface-subtle border border-border flex items-center justify-center text-[13px] font-semibold text-ink shrink-0">
                        {getInitials(founder.name)}
                        {profile && idx < 3 && sortBy === "match" && (
                          <span className="absolute -top-1 -left-1 h-4 w-4 rounded-full bg-ink text-white text-[9.5px] font-mono flex items-center justify-center">
                            {idx + 1}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[14.5px] font-semibold text-ink group-hover:text-accent transition-colors truncate">
                            {founder.name}
                          </h3>
                          {outreachMeta &&
                            outreach?.status !== "not_contacted" && (
                              <span
                                className={cn(
                                  "px-1.5 py-0.5 rounded-full text-[10px] font-medium",
                                  outreachMeta.tone === "indigo" &&
                                    "bg-accent-soft text-accent",
                                  outreachMeta.tone === "emerald" &&
                                    "bg-verified-soft text-emerald-700",
                                  outreachMeta.tone === "amber" &&
                                    "bg-caution-soft text-amber-800",
                                  outreachMeta.tone === "violet" &&
                                    "bg-violet-50 text-violet-700",
                                  outreachMeta.tone === "zinc" &&
                                    "bg-surface-subtle text-ink-muted"
                                )}
                              >
                                {outreachMeta.label}
                              </span>
                            )}
                        </div>
                        <div className="text-[12.5px] text-ink-secondary truncate">
                          {founder.role} at{" "}
                          <span className="font-medium text-ink">
                            {startup.name}
                          </span>{" "}
                          <span className="text-ink-muted">
                            · {startup.stage}
                          </span>
                        </div>
                      </div>
                    </div>

                    {profile ? (
                      <div className="text-right shrink-0">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-1 rounded-full text-[12px] font-mono font-semibold",
                            totalScore >= 80
                              ? "bg-verified-soft text-emerald-700 border border-emerald-200/80"
                              : totalScore >= 65
                                ? "bg-accent-soft text-accent border border-indigo-200/80"
                                : "bg-surface-subtle text-ink-secondary border border-border"
                          )}
                        >
                          {totalScore}% match
                        </span>
                      </div>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface-subtle text-ink-secondary shrink-0">
                        {startup.sector}
                      </span>
                    )}
                  </div>

                  {/* Why Relevant / Commonality Chips */}
                  {profile ? (
                    <div className="space-y-2">
                      <p className="text-[12.5px] leading-relaxed text-ink">
                        {item.relevanceSummary}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {commonalities.slice(0, 3).map((edge) => (
                          <span
                            key={edge.id}
                            className={cn(
                              "px-2 py-0.5 rounded-md text-[11px] font-medium border",
                              edge.category === "alma_mater" ||
                                edge.category === "past_company"
                                ? "bg-verified-soft/80 border-emerald-200 text-emerald-800"
                                : edge.category === "tech_stack" ||
                                    edge.category === "proof_of_work"
                                  ? "bg-accent-soft/80 border-indigo-200 text-accent"
                                  : "bg-canvas border-border text-ink-secondary"
                            )}
                          >
                            {edge.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[12.5px] leading-relaxed text-ink-secondary">
                      {startup.tagline}
                    </p>
                  )}

                  {/* Quick Background Signals */}
                  <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[11.5px] text-ink-muted">
                    {founder.education[0] && (
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                        {founder.education[0].institution}
                      </span>
                    )}
                    {founder.pastCompanies[0] && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        Ex-{founder.pastCompanies[0].company}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {startup.city}
                    </span>
                  </div>
                </div>

                {/* Footer Action Row */}
                <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 text-[11px]">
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
                      {founder.emailDiscovery.confidenceScore}% MX
                    </span>
                    <span className="font-mono text-ink-muted truncate hidden sm:inline">
                      {founder.emailDiscovery.maskedEmail}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectFounder(item);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-canvas text-[12px] font-medium text-ink-secondary hover:text-ink hover:bg-surface-subtle"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDraftEmail(item);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ink text-white text-[12px] font-medium hover:bg-zinc-800"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Draft</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
