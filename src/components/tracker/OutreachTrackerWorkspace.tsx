"use client";

import React from "react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  History,
  Loader2,
  Mail,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  Trash2,
  Check,
} from "lucide-react";
import type {
  CandidateProfile,
  OutreachRecord,
  OutreachSentSnapshot,
  OutreachStatus,
  RankedFounder,
} from "@/lib/schemas";
import { composeFollowUpBump } from "@/lib/email-composer";
import { cn, formatOutreachStatus, getInitials } from "@/lib/utils";

const STATUS_OPTIONS: { value: OutreachStatus; label: string }[] = [
  { value: "draft_ready", label: "Draft Ready" },
  { value: "sent_test", label: "Sent (Test)" },
  { value: "follow_up_due", label: "Follow-up Due" },
  { value: "replied", label: "Replied" },
  { value: "call_booked", label: "Call Booked" },
  { value: "archived", label: "Archived" },
];

interface OutreachTrackerWorkspaceProps {
  outreachMap: Record<string, OutreachRecord>;
  rankedMap: Record<string, RankedFounder>;
  profile: CandidateProfile | null;
  onUpdateRecord: (
    founderId: string,
    patch: Partial<OutreachRecord>
  ) => void;
  onAppendSentSnapshot: (
    founderId: string,
    snapshot: OutreachSentSnapshot
  ) => void;
  onDeleteRecord: (founderId: string) => void;
  onOpenProfile: (founderId: string) => void;
  onOpenComposer: (founderId: string) => void;
  onGoToDiscover: () => void;
  onSeedSamplePipeline: () => void;
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
}

function formatShortDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toDateInputValue(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function statusPillClasses(tone: ReturnType<typeof formatOutreachStatus>["tone"]) {
  switch (tone) {
    case "indigo":
      return "bg-accent-soft text-accent border-indigo-200";
    case "emerald":
      return "bg-verified-soft text-emerald-700 border-emerald-200";
    case "amber":
      return "bg-caution-soft text-amber-800 border-amber-200";
    case "violet":
      return "bg-violet-50 text-violet-700 border-violet-200";
    case "rose":
      return "bg-danger-soft text-rose-700 border-rose-200";
    default:
      return "bg-surface-subtle text-ink-secondary border-border";
  }
}

export function OutreachTrackerWorkspace({
  outreachMap,
  rankedMap,
  profile,
  onUpdateRecord,
  onAppendSentSnapshot,
  onDeleteRecord,
  onOpenProfile,
  onOpenComposer,
  onGoToDiscover,
  onSeedSamplePipeline,
}: OutreachTrackerWorkspaceProps) {
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [expandedHistoryId, setExpandedHistoryId] = React.useState<
    string | null
  >(null);

  // Follow-up bump inline composer state
  const [followUpTargetId, setFollowUpTargetId] = React.useState<string | null>(
    null
  );
  const [followUpSubject, setFollowUpSubject] = React.useState("");
  const [followUpBody, setFollowUpBody] = React.useState("");
  const [followUpSending, setFollowUpSending] = React.useState(false);
  const [followUpFeedback, setFollowUpFeedback] = React.useState<{
    ok: boolean;
    message: string;
    previewUrl?: string;
  } | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const records = React.useMemo(() => {
    return Object.values(outreachMap)
      .filter((r) => r.status !== "not_contacted")
      .sort(
        (a, b) =>
          new Date(b.lastUpdatedAt).getTime() -
          new Date(a.lastUpdatedAt).getTime()
      );
  }, [outreachMap]);

  // Funnel counts
  const counts = React.useMemo(() => {
    const c = {
      all: records.length,
      draft_ready: 0,
      sent_test: 0,
      follow_up_due: 0,
      replied: 0,
      call_booked: 0,
      archived: 0,
    };
    for (const r of records) {
      if (r.status in c) {
        c[r.status as keyof typeof c]++;
      }
    }
    return c;
  }, [records]);

  const totalSentOrFurther =
    counts.sent_test +
    counts.follow_up_due +
    counts.replied +
    counts.call_booked;
  const totalPositiveReplies = counts.replied + counts.call_booked;
  const replyRatePct =
    totalSentOrFurther > 0
      ? Math.round((totalPositiveReplies / totalSentOrFurther) * 100)
      : 0;

  const filteredRecords = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return [r.founderName, r.startupName, r.notes, r.draft?.subject ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [records, statusFilter, searchQuery]);

  const openFollowUpEditor = (record: OutreachRecord) => {
    const ranked = rankedMap[record.founderId];
    const originalSubject =
      record.sentHistory[0]?.subject ??
      record.draft?.subject ??
      `Quick note on ${record.startupName}`;

    if (profile && ranked) {
      const bump = composeFollowUpBump(profile, ranked, originalSubject);
      setFollowUpSubject(bump.subject);
      setFollowUpBody(bump.body);
    } else {
      setFollowUpSubject(
        originalSubject.toLowerCase().startsWith("re:")
          ? originalSubject
          : `Re: ${originalSubject}`
      );
      setFollowUpBody(
        `Hi ${record.founderName.split(" ")[0]},\n\nBumping this briefly in case it got buried. Happy to send a quick sample of my work relevant to ${record.startupName}.\n\nBest,\n${profile?.name?.split(" ")[0] ?? "Candidate"}`
      );
    }
    setFollowUpTargetId(record.founderId);
    setFollowUpFeedback(null);
  };

  const sendFollowUpTest = async (record: OutreachRecord) => {
    const recipient =
      profile?.email?.trim() ||
      record.sentHistory[0]?.testRecipient ||
      "test.candidate@example.com";

    setFollowUpSending(true);
    setFollowUpFeedback(null);
    try {
      const res = await fetch("/api/send-test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId: record.founderId,
          founderName: record.founderName,
          startupName: record.startupName,
          subject: followUpSubject.trim(),
          body: followUpBody.trim(),
          testRecipient: recipient,
          senderName: profile?.name || "FoundrPath Candidate",
          deliveryMode: "ethereal_sandbox",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFollowUpFeedback({
          ok: false,
          message: data.error ?? "Follow-up test send failed.",
        });
        return;
      }

      const snapshot: OutreachSentSnapshot = {
        id: `followup-${Date.now()}`,
        subject: followUpSubject.trim(),
        body: followUpBody.trim(),
        sentAt: data.sentAt ?? new Date().toISOString(),
        deliveryMode: "ethereal_sandbox",
        testRecipient: recipient,
        previewUrl: data.previewUrl,
        isFollowUp: true,
      };
      onAppendSentSnapshot(record.founderId, snapshot);
      setFollowUpFeedback({
        ok: true,
        message: "Follow-up bump test-sent via zero-key Ethereal Sandbox and logged.",
        previewUrl: data.previewUrl,
      });
    } catch {
      setFollowUpFeedback({
        ok: false,
        message: "Network error sending follow-up test.",
      });
    } finally {
      setFollowUpSending(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      "Founder",
      "Startup",
      "Status",
      "Test Sends",
      "Last Sent At",
      "Follow-Up Due",
      "Last Subject",
      "Notes",
    ];
    const rows = records.map((r) => [
      r.founderName,
      r.startupName,
      formatOutreachStatus(r.status).label,
      String(r.sentHistory.length),
      r.sentHistory[0]?.sentAt ?? "",
      r.followUpDueAt ?? "",
      r.sentHistory[0]?.subject ?? r.draft?.subject ?? "",
      r.notes,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `foundrpath-outreach-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyFollowUp = async (founderId: string) => {
    try {
      await navigator.clipboard.writeText(
        `Subject: ${followUpSubject}\n\n${followUpBody}`
      );
      setCopiedId(founderId);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  // Empty State
  if (records.length === 0) {
    return (
      <section className="rounded-2xl bg-surface border border-border p-8 sm:p-10 text-center max-w-2xl mx-auto mt-6 space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-accent-soft text-accent flex items-center justify-center mx-auto">
          <Send className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-[18px] font-semibold tracking-tight text-ink">
            Your Outreach Pipeline is Empty
          </h2>
          <p className="text-[13.5px] text-ink-muted leading-relaxed max-w-lg mx-auto">
            Save a draft or send a safe test email from{" "}
            <strong className="text-ink">Discover Founders</strong> and it will
            appear here automatically — complete with status tracking, sent
            snapshots, 4-day follow-up bumps, and CSV export.
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onGoToDiscover}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800 transition-colors"
          >
            <span>Discover &amp; Draft Emails</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onSeedSamplePipeline}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-border bg-canvas text-[13px] font-medium text-ink hover:bg-surface-subtle transition-colors"
          >
            <Sparkles className="h-4 w-4 text-accent" />
            <span>Load Sample Outreach Pipeline</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPI Funnel Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { key: "all", label: "Tracked", value: counts.all, accent: "text-ink" },
          {
            key: "draft_ready",
            label: "Draft Ready",
            value: counts.draft_ready,
            accent: "text-accent",
          },
          {
            key: "sent_test",
            label: "Sent (Test)",
            value: counts.sent_test,
            accent: "text-emerald-700",
          },
          {
            key: "follow_up_due",
            label: "Follow-up Due",
            value: counts.follow_up_due,
            accent: "text-amber-700",
          },
          {
            key: "replied",
            label: "Replied",
            value: counts.replied,
            accent: "text-violet-700",
          },
          {
            key: "call_booked",
            label: "Call Booked",
            value: counts.call_booked,
            accent: "text-emerald-700",
          },
        ].map((kpi) => {
          const active = statusFilter === kpi.key;
          return (
            <button
              key={kpi.key}
              type="button"
              onClick={() => setStatusFilter(kpi.key)}
              className={cn(
                "text-left rounded-xl border p-3.5 transition-all bg-surface",
                active
                  ? "border-accent ring-2 ring-indigo-100"
                  : "border-border hover:border-border-strong"
              )}
            >
              <div className="text-[11.5px] font-medium text-ink-muted">
                {kpi.label}
              </div>
              <div
                className={cn(
                  "text-2xl font-bold font-mono mt-0.5",
                  kpi.accent
                )}
              >
                {kpi.value}
              </div>
            </button>
          );
        })}
      </section>

      {/* Toolbar: Search + Reply Rate + Export CSV */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by founder, startup, subject, or notes…"
            className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-[13px] text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-border text-[12px]">
            <span className="text-ink-muted">Positive Reply Rate:</span>
            <span className="font-mono font-semibold text-ink">
              {replyRatePct}%
            </span>
            <span className="text-ink-muted">
              ({totalPositiveReplies}/{totalSentOrFurther} sent)
            </span>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface text-[12.5px] font-medium text-ink hover:bg-surface-subtle transition-colors"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Pipeline Rows */}
      <div className="space-y-3">
        {filteredRecords.length === 0 ? (
          <div className="rounded-xl bg-surface border border-border p-8 text-center text-[13px] text-ink-muted">
            No outreach records match this filter.{" "}
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setSearchQuery("");
              }}
              className="text-accent font-medium hover:underline"
            >
              Show all tracked founders
            </button>
          </div>
        ) : (
          filteredRecords.map((record) => {
            const ranked = rankedMap[record.founderId];
            const statusMeta = formatOutreachStatus(record.status);
            const lastSend = record.sentHistory[0];
            const isHistoryOpen = expandedHistoryId === record.founderId;
            const isFollowUpOpen = followUpTargetId === record.founderId;
            const isPastDue =
              record.followUpDueAt &&
              new Date(record.followUpDueAt).getTime() < Date.now() &&
              record.status === "sent_test";

            return (
              <article
                key={record.founderId}
                className="rounded-xl bg-surface border border-border overflow-hidden"
              >
                <div className="p-4 sm:p-5 space-y-4">
                  {/* Top Row: Identity + Status Selector + Quick Actions */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(record.founderId)}
                        className="h-10 w-10 rounded-full bg-surface-subtle border border-border flex items-center justify-center text-[12.5px] font-semibold text-ink hover:border-accent shrink-0"
                        title="Open Founder Profile"
                      >
                        {getInitials(record.founderName)}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => onOpenProfile(record.founderId)}
                            className="text-[15px] font-semibold text-ink hover:text-accent transition-colors text-left"
                          >
                            {record.founderName}
                          </button>
                          <span className="text-[12.5px] text-ink-muted">
                            @{" "}
                            <strong className="font-medium text-ink-secondary">
                              {record.startupName}
                            </strong>
                          </span>
                          {ranked && profile && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-surface-subtle text-ink-secondary">
                              {ranked.totalScore}% match
                            </span>
                          )}
                          {isPastDue && (
                            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-caution-soft text-amber-800 border border-amber-200">
                              Follow-up overdue
                            </span>
                          )}
                        </div>
                        <div className="text-[12px] text-ink-muted mt-0.5 truncate">
                          Subject:{" "}
                          <span className="text-ink-secondary font-medium">
                            {lastSend?.subject ??
                              record.draft?.subject ??
                              "(No subject yet)"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Status Picker & Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={record.status}
                        onChange={(e) =>
                          onUpdateRecord(record.founderId, {
                            status: e.target.value as OutreachStatus,
                          })
                        }
                        aria-label={`Status for ${record.founderName}`}
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5 text-[12px] font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200",
                          statusPillClasses(statusMeta.tone)
                        )}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option
                            key={opt.value}
                            value={opt.value}
                            className="bg-white text-ink"
                          >
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => onOpenComposer(record.founderId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] font-medium text-ink hover:bg-surface-subtle"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Composer</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isFollowUpOpen
                            ? setFollowUpTargetId(null)
                            : openFollowUpEditor(record)
                        }
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[12px] font-medium transition-colors",
                          isFollowUpOpen
                            ? "bg-ink text-white border-ink"
                            : "bg-accent-soft border-indigo-200 text-accent hover:bg-indigo-100"
                        )}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Follow-Up Bump</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteRecord(record.founderId)}
                        className="p-1.5 rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft/60"
                        aria-label={`Remove ${record.founderName} from tracker`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Metadata, Follow-Up Date & Inline Notes Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                    {/* Follow-up date & last activity */}
                    <div className="lg:col-span-4 flex flex-wrap items-center gap-3 text-[12px] text-ink-muted">
                      <div className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                        <span>Follow-up:</span>
                        <input
                          type="date"
                          value={toDateInputValue(record.followUpDueAt)}
                          onChange={(e) =>
                            onUpdateRecord(record.founderId, {
                              followUpDueAt: e.target.value
                                ? new Date(e.target.value).toISOString()
                                : undefined,
                            })
                          }
                          className="rounded border border-border bg-canvas px-2 py-0.5 text-[11.5px] font-mono text-ink"
                        />
                      </div>

                      {lastSend?.previewUrl && (
                        <a
                          href={lastSend.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                        >
                          <span>Ethereal Preview</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    {/* Inline Notes */}
                    <div className="lg:col-span-6">
                      <input
                        type="text"
                        value={record.notes}
                        onChange={(e) =>
                          onUpdateRecord(record.founderId, {
                            notes: e.target.value,
                          })
                        }
                        placeholder="Add outreach notes (e.g. Founder replied on X, asked for GitHub link…)"
                        className="w-full rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                    </div>

                    {/* History Toggle */}
                    <div className="lg:col-span-2 flex items-center lg:justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistoryId(
                            isHistoryOpen ? null : record.founderId
                          )
                        }
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-secondary hover:text-ink"
                      >
                        <History className="h-3.5 w-3.5" />
                        <span>
                          {record.sentHistory.length} sent
                        </span>
                        {isHistoryOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Inline 1-Click 4-Day Follow-Up Bump Panel */}
                {isFollowUpOpen && (
                  <div className="border-t border-border bg-accent-soft/25 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[13px] font-semibold text-ink">
                        4-Day Follow-Up Bump (Concise, Zero Guilt-Tripping)
                      </div>
                      <button
                        type="button"
                        onClick={() => setFollowUpTargetId(null)}
                        className="text-[12px] text-ink-muted hover:text-ink"
                      >
                        Close
                      </button>
                    </div>
                    <input
                      type="text"
                      value={followUpSubject}
                      onChange={(e) => setFollowUpSubject(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-[13px] font-medium text-ink"
                    />
                    <textarea
                      rows={4}
                      value={followUpBody}
                      onChange={(e) => setFollowUpBody(e.target.value)}
                      className="w-full rounded-lg border border-border bg-surface p-3 text-[13px] leading-relaxed text-ink"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11.5px] font-mono text-ink-muted">
                        {followUpBody.trim().split(/\s+/).filter(Boolean).length}{" "}
                        words · Safe Ethereal Test Mode
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyFollowUp(record.founderId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface text-[12px] font-medium text-ink hover:bg-surface-subtle"
                        >
                          {copiedId === record.founderId ? (
                            <Check className="h-3.5 w-3.5 text-verified" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedId === record.founderId ? "Copied" : "Copy"}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={followUpSending}
                          onClick={() => void sendFollowUpTest(record)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ink text-white text-[12px] font-medium hover:bg-zinc-800 disabled:opacity-60"
                        >
                          {followUpSending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {followUpSending
                              ? "Sending Test…"
                              : "Send Follow-Up Test"}
                          </span>
                        </button>
                      </div>
                    </div>

                    {followUpFeedback && (
                      <div
                        className={cn(
                          "rounded-lg border px-3 py-2 text-[12px] flex flex-wrap items-center justify-between gap-2",
                          followUpFeedback.ok
                            ? "bg-verified-soft border-emerald-200 text-emerald-900"
                            : "bg-danger-soft border-rose-200 text-rose-800"
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {followUpFeedback.ok && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                          {followUpFeedback.message}
                        </span>
                        {followUpFeedback.previewUrl && (
                          <a
                            href={followUpFeedback.previewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold underline text-emerald-800"
                          >
                            <span>Open Preview</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Expandable Sent Snapshot Archive */}
                {isHistoryOpen && (
                  <div className="border-t border-border bg-canvas px-4 sm:px-5 py-4 space-y-3">
                    <div className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-muted">
                      Sent Email Snapshots ({record.sentHistory.length})
                    </div>
                    {record.sentHistory.length === 0 ? (
                      <p className="text-[12.5px] text-ink-muted">
                        Saved as draft only — no test emails sent yet. Click{" "}
                        <strong>Composer</strong> to review and send a safe
                        test email.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {record.sentHistory.map((snap) => (
                          <div
                            key={snap.id}
                            className="rounded-lg bg-surface border border-border p-3.5 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-ink">
                                  {snap.subject}
                                </span>
                                {snap.isFollowUp && (
                                  <span className="px-1.5 py-0.5 rounded bg-accent-soft text-accent text-[10px] font-medium">
                                    Follow-up
                                  </span>
                                )}
                                <span className="font-mono text-ink-muted">
                                  via {snap.deliveryMode} → {snap.testRecipient}
                                </span>
                              </div>
                              <div className="flex items-center gap-2.5 text-ink-muted">
                                <span>{formatShortDate(snap.sentAt)}</span>
                                {snap.previewUrl && (
                                  <a
                                    href={snap.previewUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                                  >
                                    <span>Preview</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                            <pre className="text-[12px] font-sans text-ink-secondary whitespace-pre-wrap leading-relaxed bg-canvas rounded-md p-2.5 border border-border/70">
                              {snap.body}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
