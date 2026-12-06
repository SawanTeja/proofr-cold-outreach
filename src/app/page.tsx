"use client";

import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  FileText,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AppShell, type WorkspaceTab } from "@/components/layout/AppShell";

const PHASES = [
  {
    phase: "Phase 0",
    title: "Architecture, Schemas & Workspace Shell",
    detail:
      "Next.js App Router, Tailwind v4 design system, Zod domain contracts, and Mapped-inspired shell.",
    status: "complete" as const,
  },
  {
    phase: "Phase 1",
    title: "Curated Indian Startup DB & Live DNS Verifier",
    detail:
      "35–40 real Indian startups (50+ founders), provenance URLs, and live MX/SPF/DMARC pattern verification.",
    status: "next" as const,
  },
  {
    phase: "Phase 2",
    title: "CV Upload (PDF/DOCX/TXT) & Fact Extractor",
    detail:
      "Transparent extraction of colleges, past companies, stack, projects & editable fact chips.",
    status: "upcoming" as const,
  },
  {
    phase: "Phase 3",
    title: "Hybrid Semantic Ranking & Profile Drawer",
    detail:
      "Open-source MiniLM embeddings + commonality graph explaining exactly why each founder matches.",
    status: "upcoming" as const,
  },
  {
    phase: "Phase 4",
    title: "Grounded Cold-Email Composer & Safe Test-Send",
    detail:
      "<120-word fact-grounded emails, anti-slop linter, Ollama/WebLLM adapters, and Ethereal/self-SMTP test send.",
    status: "upcoming" as const,
  },
  {
    phase: "Phase 5",
    title: "Outreach Tracker CRM & Per-1,000 Economics Lab",
    detail:
      "Status pipeline, sent archive, 1-click follow-up bump, CSV export, and interactive cost calculator.",
    status: "upcoming" as const,
  },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>("discover");

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveTab("background")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800 transition-colors"
        >
          <span>Add Background</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      }
    >
      <div className="space-y-6">
        {/* Hero Status Banner */}
        <section className="rounded-xl bg-surface border border-border p-6 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-accent-soft text-accent">
                <Sparkles className="h-3 w-3" />
                Phase 0 Complete · Ready for Curated Data &amp; Engines
              </div>
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                Evidence-grounded cold outreach to India&apos;s best startup
                founders
              </h2>
              <p className="text-[14px] leading-relaxed text-ink-secondary">
                FoundrPath extracts structured facts from your CV, maps real
                commonalities with founders at curated Indian startups, verifies
                email patterns via live DNS MX/SPF checks, and drafts concise,
                hallucination-free outreach — with zero API keys required.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 shrink-0">
              <div className="rounded-lg border border-border bg-canvas px-3.5 py-2.5">
                <div className="text-[11px] text-ink-muted">API Keys Needed</div>
                <div className="text-lg font-semibold font-mono text-ink">0</div>
              </div>
              <div className="rounded-lg border border-border bg-canvas px-3.5 py-2.5">
                <div className="text-[11px] text-ink-muted">Run Cost</div>
                <div className="text-lg font-semibold font-mono text-verified">
                  $0/mo
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Workflow Pillars */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              tab: "background" as WorkspaceTab,
              icon: FileText,
              title: "1. Add Background",
              body: "Upload PDF/DOCX CV or guided profile. Review editable education, companies, stack & proof-of-work.",
            },
            {
              tab: "discover" as WorkspaceTab,
              icon: Database,
              title: "2. Ranked Founders",
              body: "Curated Indian startups scored via open-source semantic similarity + verified commonality graph.",
            },
            {
              tab: "email-lab" as WorkspaceTab,
              icon: ShieldCheck,
              title: "3. Email Discovery",
              body: "Live DNS MX, SPF & DMARC verification, pattern inference, and per-1,000 founder cost modeling.",
            },
            {
              tab: "tracker" as WorkspaceTab,
              icon: Mail,
              title: "4. Draft & Track",
              body: "<120-word grounded cold emails, safe test-send to yourself, and full outreach CRM tracker.",
            },
          ].map((card) => {
            const Icon = card.icon;
            const isSelected = activeTab === card.tab;
            return (
              <button
                key={card.title}
                type="button"
                onClick={() => setActiveTab(card.tab)}
                className={`text-left rounded-xl p-4 border transition-all bg-surface ${
                  isSelected
                    ? "border-accent ring-2 ring-indigo-100"
                    : "border-border hover:border-border-strong"
                }`}
              >
                <div className="h-8 w-8 rounded-lg bg-surface-subtle border border-border flex items-center justify-center mb-3">
                  <Icon className="h-4 w-4 text-ink" />
                </div>
                <div className="text-[14px] font-semibold text-ink mb-1">
                  {card.title}
                </div>
                <p className="text-[12.5px] leading-relaxed text-ink-muted">
                  {card.body}
                </p>
              </button>
            );
          })}
        </section>

        {/* Build Roadmap Tracker */}
        <section className="rounded-xl bg-surface border border-border overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-semibold text-ink">
                Implementation Progress
              </h3>
              <p className="text-[12px] text-ink-muted">
                Active tab:{" "}
                <span className="font-mono text-ink-secondary">{activeTab}</span>{" "}
                — module mounts here as each phase ships.
              </p>
            </div>
            <span className="text-[11.5px] font-mono text-ink-muted">
              docs/PLAN.md
            </span>
          </div>
          <div className="divide-y divide-border">
            {PHASES.map((item) => (
              <div
                key={item.phase}
                className="px-5 py-3.5 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  {item.status === "complete" ? (
                    <CheckCircle2 className="h-4 w-4 text-verified mt-0.5 shrink-0" />
                  ) : (
                    <Clock
                      className={`h-4 w-4 mt-0.5 shrink-0 ${
                        item.status === "next"
                          ? "text-accent"
                          : "text-ink-muted"
                      }`}
                    />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11.5px] font-mono font-medium text-ink-muted">
                        {item.phase}
                      </span>
                      <span className="text-[13.5px] font-medium text-ink">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-ink-muted mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                    item.status === "complete"
                      ? "bg-verified-soft text-emerald-700"
                      : item.status === "next"
                        ? "bg-accent-soft text-accent"
                        : "bg-surface-subtle text-ink-muted"
                  }`}
                >
                  {item.status === "complete"
                    ? "Done"
                    : item.status === "next"
                      ? "Up Next"
                      : "Planned"}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
