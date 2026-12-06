"use client";

import React from "react";
import { ArrowRight, FileText, Sparkles } from "lucide-react";
import { AppShell, type WorkspaceTab } from "@/components/layout/AppShell";
import { EmailDiscoveryLab } from "@/components/email-lab/EmailDiscoveryLab";
import { BackgroundWorkspace } from "@/components/onboarding/BackgroundWorkspace";
import { FounderDiscoveryFeed } from "@/components/discovery/FounderDiscoveryFeed";
import { FounderProfileDrawer } from "@/components/profile/FounderProfileDrawer";
import { FOUNDERS_WITH_STARTUPS } from "@/lib/data";
import { DEMO_CANDIDATE_PRESETS } from "@/lib/demo-candidates";
import { rankFoundersForCandidate } from "@/lib/matcher";
import {
  clearCandidateProfile,
  loadCandidateProfile,
  loadOutreachRecords,
  saveCandidateProfile,
} from "@/lib/storage";
import type {
  CandidateProfile,
  OutreachRecord,
  RankedFounder,
} from "@/lib/schemas";

export default function HomePage() {
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>("discover");
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [outreachMap, setOutreachMap] = React.useState<
    Record<string, OutreachRecord>
  >({});
  const [selectedFounderId, setSelectedFounderId] = React.useState<
    string | null
  >(null);
  const [composerNotice, setComposerNotice] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    const savedProfile = loadCandidateProfile();
    if (savedProfile) setProfile(savedProfile);
    setOutreachMap(loadOutreachRecords());
  }, []);

  const handleProfileChange = (next: CandidateProfile) => {
    setProfile(next);
    saveCandidateProfile(next);
  };

  const handleResetProfile = () => {
    clearCandidateProfile();
    setProfile(null);
  };

  const handleLoadDemoPreset = (presetId: string) => {
    const preset = DEMO_CANDIDATE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    handleProfileChange({
      ...preset.profile,
      updatedAt: new Date().toISOString(),
    });
  };

  const rankedFounders: RankedFounder[] = React.useMemo(() => {
    if (profile) {
      return rankFoundersForCandidate(profile, FOUNDERS_WITH_STARTUPS);
    }
    return FOUNDERS_WITH_STARTUPS.map(({ founder, startup }) => ({
      founder,
      startup,
      totalScore: 0,
      breakdown: {
        semantic: 0,
        techAndRole: 0,
        domain: 0,
        network: 0,
        stageLocation: 0,
      },
      commonalities: [],
      relevanceSummary: startup.tagline,
    }));
  }, [profile]);

  const selectedIndex = React.useMemo(() => {
    if (!selectedFounderId) return -1;
    return rankedFounders.findIndex((r) => r.founder.id === selectedFounderId);
  }, [rankedFounders, selectedFounderId]);

  const selectedFounder =
    selectedIndex >= 0 ? rankedFounders[selectedIndex] : null;

  const handleDraftEmail = (item: RankedFounder) => {
    if (!profile) {
      setSelectedFounderId(null);
      setActiveTab("background");
      return;
    }
    setComposerNotice(
      `Ready to draft a grounded email to ${item.founder.name} (${item.startup.name}, ${item.totalScore}% match) using ${item.commonalities.length} verified commonalities — Email Composer mounts in Phase 4.`
    );
    setTimeout(() => setComposerNotice(null), 5000);
  };

  const trackedCount = Object.values(outreachMap).filter(
    (r) => r.status !== "not_contacted"
  ).length;

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      candidateName={profile?.name || undefined}
      founderCount={rankedFounders.length}
      trackedCount={trackedCount}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveTab("background")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800 transition-colors"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>{profile ? "Edit Background" : "Upload CV"}</span>
        </button>
      }
    >
      {composerNotice && (
        <div className="mb-4 rounded-xl border border-indigo-200 bg-accent-soft px-4 py-3 text-[13px] text-indigo-950 flex items-center justify-between gap-3">
          <span>{composerNotice}</span>
          <button
            type="button"
            onClick={() => setComposerNotice(null)}
            className="text-[12px] font-medium text-accent hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeTab === "background" && (
        <BackgroundWorkspace
          profile={profile}
          onProfileChange={handleProfileChange}
          onResetProfile={handleResetProfile}
          onContinueToDiscover={() => setActiveTab("discover")}
        />
      )}

      {activeTab === "discover" && (
        <FounderDiscoveryFeed
          rankedFounders={rankedFounders}
          profile={profile}
          outreachMap={outreachMap}
          onLoadDemoPreset={handleLoadDemoPreset}
          onGoToBackground={() => setActiveTab("background")}
          onSelectFounder={(item) => setSelectedFounderId(item.founder.id)}
          onDraftEmail={handleDraftEmail}
        />
      )}

      {activeTab === "email-lab" && <EmailDiscoveryLab />}

      {activeTab === "tracker" && (
        <section className="rounded-xl bg-surface border border-border p-8 text-center space-y-3 max-w-xl mx-auto mt-8">
          <div className="h-10 w-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="text-[16px] font-semibold text-ink">
            Outreach Pipeline CRM — Ships in Phase 5
          </h2>
          <p className="text-[13px] text-ink-muted leading-relaxed">
            Track every founder from Draft Ready → Sent (Test) → Follow-up Due →
            Replied → Call Booked, with sent snapshots, 4-day follow-up drafts,
            and CSV export.
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("discover")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800"
            >
              <span>Inspect Ranked Founders</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Slide-Over Founder & Startup Profile Drawer */}
      <FounderProfileDrawer
        item={selectedFounder}
        profile={profile}
        rankPosition={selectedIndex >= 0 ? selectedIndex + 1 : undefined}
        totalVisible={rankedFounders.length}
        onClose={() => setSelectedFounderId(null)}
        onPrev={
          selectedIndex > 0
            ? () =>
                setSelectedFounderId(
                  rankedFounders[selectedIndex - 1].founder.id
                )
            : undefined
        }
        onNext={
          selectedIndex >= 0 && selectedIndex < rankedFounders.length - 1
            ? () =>
                setSelectedFounderId(
                  rankedFounders[selectedIndex + 1].founder.id
                )
            : undefined
        }
        onDraftEmail={handleDraftEmail}
      />
    </AppShell>
  );
}
