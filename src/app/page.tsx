"use client";

import React from "react";
import { FileText } from "lucide-react";
import { AppShell, type WorkspaceTab } from "@/components/layout/AppShell";
import { EmailDiscoveryLab } from "@/components/email-lab/EmailDiscoveryLab";
import { BackgroundWorkspace } from "@/components/onboarding/BackgroundWorkspace";
import { FounderDiscoveryFeed } from "@/components/discovery/FounderDiscoveryFeed";
import { FounderProfileDrawer } from "@/components/profile/FounderProfileDrawer";
import { EmailComposerModal } from "@/components/composer/EmailComposerModal";
import { OutreachTrackerWorkspace } from "@/components/tracker/OutreachTrackerWorkspace";
import { FOUNDERS_WITH_STARTUPS } from "@/lib/data";
import { DEMO_CANDIDATE_PRESETS } from "@/lib/demo-candidates";
import { composeGroundedEmail } from "@/lib/email-composer";
import { rankFoundersForCandidate } from "@/lib/matcher";
import {
  clearCandidateProfile,
  loadCandidateProfile,
  loadOutreachRecords,
  saveCandidateProfile,
  saveOutreachRecords,
} from "@/lib/storage";
import type {
  CandidateProfile,
  EmailDraft,
  OutreachRecord,
  OutreachSentSnapshot,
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
  const [composingFounderId, setComposingFounderId] = React.useState<
    string | null
  >(null);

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

  const persistOutreach = (nextMap: Record<string, OutreachRecord>) => {
    setOutreachMap(nextMap);
    saveOutreachRecords(nextMap);
  };

  const handleSaveDraft = (item: RankedFounder, draft: EmailDraft) => {
    const existing = outreachMap[item.founder.id];
    const nextRecord: OutreachRecord = {
      founderId: item.founder.id,
      startupId: item.startup.id,
      founderName: item.founder.name,
      startupName: item.startup.name,
      status:
        existing && existing.status !== "not_contacted"
          ? existing.status
          : "draft_ready",
      draft,
      sentHistory: existing?.sentHistory ?? [],
      notes: existing?.notes ?? "",
      followUpDueAt: existing?.followUpDueAt,
      lastUpdatedAt: new Date().toISOString(),
    };
    persistOutreach({
      ...outreachMap,
      [item.founder.id]: nextRecord,
    });
  };

  const handleRecordTestSend = (
    item: RankedFounder,
    draft: EmailDraft,
    snapshot: OutreachSentSnapshot
  ) => {
    const existing = outreachMap[item.founder.id];
    const followUpDate = new Date(
      Date.now() + 4 * 24 * 60 * 60 * 1000
    ).toISOString();

    const nextRecord: OutreachRecord = {
      founderId: item.founder.id,
      startupId: item.startup.id,
      founderName: item.founder.name,
      startupName: item.startup.name,
      status: "sent_test",
      draft,
      sentHistory: [snapshot, ...(existing?.sentHistory ?? [])],
      notes: existing?.notes ?? "",
      followUpDueAt: followUpDate,
      lastUpdatedAt: new Date().toISOString(),
    };
    persistOutreach({
      ...outreachMap,
      [item.founder.id]: nextRecord,
    });
  };

  const handleUpdateOutreachRecord = (
    founderId: string,
    patch: Partial<OutreachRecord>
  ) => {
    const existing = outreachMap[founderId];
    if (!existing) return;
    persistOutreach({
      ...outreachMap,
      [founderId]: {
        ...existing,
        ...patch,
        lastUpdatedAt: new Date().toISOString(),
      },
    });
  };

  const handleAppendSentSnapshot = (
    founderId: string,
    snapshot: OutreachSentSnapshot
  ) => {
    const existing = outreachMap[founderId];
    if (!existing) return;
    const nextFollowUp = new Date(
      Date.now() + 5 * 24 * 60 * 60 * 1000
    ).toISOString();
    persistOutreach({
      ...outreachMap,
      [founderId]: {
        ...existing,
        status:
          existing.status === "follow_up_due" || existing.status === "draft_ready"
            ? "sent_test"
            : existing.status,
        sentHistory: [snapshot, ...existing.sentHistory],
        followUpDueAt: nextFollowUp,
        lastUpdatedAt: new Date().toISOString(),
      },
    });
  };

  const handleDeleteOutreachRecord = (founderId: string) => {
    const next = { ...outreachMap };
    delete next[founderId];
    persistOutreach(next);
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

  const rankedMap = React.useMemo(
    () => Object.fromEntries(rankedFounders.map((r) => [r.founder.id, r])),
    [rankedFounders]
  );

  const handleSeedSamplePipeline = () => {
    const activeProfile = profile ?? DEMO_CANDIDATE_PRESETS[0].profile;
    if (!profile) {
      handleProfileChange({
        ...activeProfile,
        updatedAt: new Date().toISOString(),
      });
    }
    const ranked = rankFoundersForCandidate(activeProfile, FOUNDERS_WITH_STARTUPS);
    // Pick 4 distinct startups from top ranked matches
    const chosen: RankedFounder[] = [];
    const seenStartups = new Set<string>();
    for (const r of ranked) {
      if (!seenStartups.has(r.startup.id)) {
        seenStartups.add(r.startup.id);
        chosen.push(r);
      }
      if (chosen.length === 4) break;
    }

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const sampleSpecs: {
      status: OutreachRecord["status"];
      daysAgo: number;
      followUpOffsetDays: number;
      notes: string;
      includeSend: boolean;
    }[] = [
      {
        status: "call_booked",
        daysAgo: 5,
        followUpOffsetDays: 2,
        notes: "Founder liked the repo walkthrough — 15-min technical chat booked for Thursday 4 PM IST.",
        includeSend: true,
      },
      {
        status: "replied",
        daysAgo: 3,
        followUpOffsetDays: 3,
        notes: "Positive reply! Asked for GitHub PR links and availability for a 6-month sprint.",
        includeSend: true,
      },
      {
        status: "follow_up_due",
        daysAgo: 4,
        followUpOffsetDays: 0,
        notes: "No reply yet after 4 days — ready to send a concise 35-word follow-up bump.",
        includeSend: true,
      },
      {
        status: "draft_ready",
        daysAgo: 0,
        followUpOffsetDays: 4,
        notes: "Draft reviewed and grounded in shared stack — queued for safe test-send.",
        includeSend: false,
      },
    ];

    const seeded: Record<string, OutreachRecord> = { ...outreachMap };
    chosen.forEach((item, idx) => {
      const spec = sampleSpecs[idx];
      const draft = composeGroundedEmail({
        profile: activeProfile,
        rankedFounder: item,
        angle: idx === 1 ? "shared_background" : idx === 2 ? "product_insight" : "proof_of_work",
      });
      const sentAt = new Date(now - spec.daysAgo * dayMs).toISOString();
      seeded[item.founder.id] = {
        founderId: item.founder.id,
        startupId: item.startup.id,
        founderName: item.founder.name,
        startupName: item.startup.name,
        status: spec.status,
        draft,
        sentHistory: spec.includeSend
          ? [
              {
                id: `sample-send-${idx}`,
                subject: draft.subject,
                body: draft.body,
                sentAt,
                deliveryMode: "ethereal_sandbox",
                testRecipient: activeProfile.email || "demo.candidate@example.com",
                isFollowUp: false,
              },
            ]
          : [],
        notes: spec.notes,
        followUpDueAt: new Date(
          now + spec.followUpOffsetDays * dayMs
        ).toISOString(),
        lastUpdatedAt: sentAt,
      };
    });

    persistOutreach(seeded);
  };

  const selectedIndex = React.useMemo(() => {
    if (!selectedFounderId) return -1;
    return rankedFounders.findIndex((r) => r.founder.id === selectedFounderId);
  }, [rankedFounders, selectedFounderId]);

  const selectedFounder =
    selectedIndex >= 0 ? rankedFounders[selectedIndex] : null;

  const composingFounder = React.useMemo(() => {
    if (!composingFounderId) return null;
    return rankedMap[composingFounderId] ?? null;
  }, [rankedMap, composingFounderId]);

  const handleDraftEmail = (item: RankedFounder) => {
    if (!profile) {
      setSelectedFounderId(null);
      setActiveTab("background");
      return;
    }
    setSelectedFounderId(null);
    setComposingFounderId(item.founder.id);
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

      {activeTab === "tracker" && (
        <OutreachTrackerWorkspace
          outreachMap={outreachMap}
          rankedMap={rankedMap}
          profile={profile}
          onUpdateRecord={handleUpdateOutreachRecord}
          onAppendSentSnapshot={handleAppendSentSnapshot}
          onDeleteRecord={handleDeleteOutreachRecord}
          onOpenProfile={(founderId) => setSelectedFounderId(founderId)}
          onOpenComposer={(founderId) => {
            const target = rankedMap[founderId];
            if (target) handleDraftEmail(target);
          }}
          onGoToDiscover={() => setActiveTab("discover")}
          onSeedSamplePipeline={handleSeedSamplePipeline}
        />
      )}

      {activeTab === "email-lab" && <EmailDiscoveryLab />}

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

      {/* Split-Pane Grounded Email Composer & Safe Test-Send Modal */}
      <EmailComposerModal
        item={composingFounder}
        profile={profile}
        existingRecord={
          composingFounder ? outreachMap[composingFounder.founder.id] : undefined
        }
        onClose={() => setComposingFounderId(null)}
        onSaveDraft={handleSaveDraft}
        onRecordTestSend={handleRecordTestSend}
        onOpenTracker={() => {
          setComposingFounderId(null);
          setActiveTab("tracker");
        }}
      />
    </AppShell>
  );
}
