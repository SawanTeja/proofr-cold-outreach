"use client";

import React from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type {
  CandidateProfile,
  EmailAngle,
  EmailDraft,
  LLMProviderMode,
  OutreachRecord,
  OutreachSentSnapshot,
  RankedFounder,
} from "@/lib/schemas";
import {
  EMAIL_ANGLE_META,
  analyzeEmailQuality,
  composeGroundedEmail,
} from "@/lib/email-composer";
import { cn, getInitials } from "@/lib/utils";

interface EmailComposerModalProps {
  item: RankedFounder | null;
  profile: CandidateProfile | null;
  existingRecord?: OutreachRecord;
  onClose: () => void;
  onSaveDraft: (item: RankedFounder, draft: EmailDraft) => void;
  onRecordTestSend: (
    item: RankedFounder,
    draft: EmailDraft,
    snapshot: OutreachSentSnapshot
  ) => void;
  onOpenTracker?: () => void;
}

export function EmailComposerModal({
  item,
  profile,
  existingRecord,
  onClose,
  onSaveDraft,
  onRecordTestSend,
  onOpenTracker,
}: EmailComposerModalProps) {
  const [angle, setAngle] = React.useState<EmailAngle>("proof_of_work");
  const [provider, setProvider] =
    React.useState<LLMProviderMode>("grounded_local");
  const [variationSeed, setVariationSeed] = React.useState(0);

  const [subject, setSubject] = React.useState("");
  const [body, setBody] = React.useState("");
  const [groundedFacts, setGroundedFacts] = React.useState<string[]>([]);

  const [ollamaInfo, setOllamaInfo] = React.useState<{
    available: boolean;
    selectedModel: string | null;
  }>({ available: false, selectedModel: null });

  const [drafting, setDrafting] = React.useState(false);
  const [draftNote, setDraftNote] = React.useState<string | null>(null);

  // Safe test-send state
  const [testRecipient, setTestRecipient] = React.useState("");
  const [deliveryMode, setDeliveryMode] = React.useState<
    "ethereal_sandbox" | "self_smtp"
  >("ethereal_sandbox");
  const [sending, setSending] = React.useState(false);
  const [sendError, setSendError] = React.useState<string | null>(null);
  const [sendReceipt, setSendReceipt] = React.useState<{
    previewUrl?: string;
    note: string;
    sentAt: string;
    deliveryMode: string;
  } | null>(null);

  const [copied, setCopied] = React.useState(false);
  const [savedToast, setSavedToast] = React.useState(false);

  // Probe local Ollama once when modal opens
  React.useEffect(() => {
    if (!item) return;
    let active = true;
    fetch("/api/draft-email")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data?.ollama) {
          setOllamaInfo({
            available: Boolean(data.ollama.available),
            selectedModel: data.ollama.selectedModel ?? null,
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [item]);

  // Initialize draft whenever selected founder changes
  React.useEffect(() => {
    if (!item || !profile) return;
    setSendError(null);
    setSendReceipt(null);
    setDraftNote(null);
    setTestRecipient(profile.email || "");

    if (existingRecord?.draft) {
      setAngle(existingRecord.draft.angle);
      setProvider(existingRecord.draft.provider);
      setSubject(existingRecord.draft.subject);
      setBody(existingRecord.draft.body);
      setGroundedFacts(existingRecord.draft.groundedFacts);
    } else {
      const initial = composeGroundedEmail({
        profile,
        rankedFounder: item,
        angle: "proof_of_work",
        variationSeed: 0,
        provider: "grounded_local",
      });
      setAngle("proof_of_work");
      setProvider("grounded_local");
      setVariationSeed(0);
      setSubject(initial.subject);
      setBody(initial.body);
      setGroundedFacts(initial.groundedFacts);
    }
  }, [item, profile, existingRecord]);

  // Escape to close
  React.useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item || !profile) return null;

  const { founder, startup, totalScore, commonalities } = item;
  const quality = analyzeEmailQuality(subject, body, groundedFacts);

  const buildCurrentDraft = (): EmailDraft => ({
    founderId: founder.id,
    subject: subject.trim(),
    body: body.trim(),
    angle,
    provider,
    groundedFacts,
    quality,
    updatedAt: new Date().toISOString(),
  });

  const regenerateDraft = async (
    nextAngle: EmailAngle,
    nextProvider: LLMProviderMode,
    nextSeed: number
  ) => {
    setAngle(nextAngle);
    setProvider(nextProvider);
    setVariationSeed(nextSeed);
    setDraftNote(null);
    setSendReceipt(null);

    if (nextProvider === "grounded_local") {
      const fresh = composeGroundedEmail({
        profile,
        rankedFounder: item,
        angle: nextAngle,
        variationSeed: nextSeed,
        provider: "grounded_local",
      });
      setSubject(fresh.subject);
      setBody(fresh.body);
      setGroundedFacts(fresh.groundedFacts);
      return;
    }

    // Call /api/draft-email for local open-source Ollama
    setDrafting(true);
    try {
      const res = await fetch("/api/draft-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          rankedFounder: item,
          angle: nextAngle,
          provider: nextProvider,
          variationSeed: nextSeed,
        }),
      });
      const data = await res.json();
      if (res.ok && data.draft) {
        const d = data.draft as EmailDraft;
        setSubject(d.subject);
        setBody(d.body);
        setGroundedFacts(d.groundedFacts);
        if (data.fallbackNote) {
          setDraftNote(data.fallbackNote);
        } else if (data.ollamaModel) {
          setDraftNote(`Refined locally using open-source Ollama (${data.ollamaModel}) — 0 API keys.`);
        }
      }
    } catch {
      const fallback = composeGroundedEmail({
        profile,
        rankedFounder: item,
        angle: nextAngle,
        variationSeed: nextSeed,
      });
      setSubject(fallback.subject);
      setBody(fallback.body);
      setGroundedFacts(fallback.groundedFacts);
      setDraftNote("Used Zero-Key Grounded Engine.");
    } finally {
      setDrafting(false);
    }
  };

  const handleInsertHook = (hookText: string, factLabel: string) => {
    const cleanHook = hookText.trim().replace(/\.$/, "") + ".";
    const lines = body.split("\n\n");
    if (lines.length >= 2) {
      lines.splice(lines.length - 2, 0, cleanHook);
      setBody(lines.join("\n\n"));
    } else {
      setBody(`${body}\n\n${cleanHook}`);
    }
    if (!groundedFacts.includes(factLabel)) {
      setGroundedFacts([...groundedFacts, factLabel]);
    }
  };

  const handleSaveDraftClick = () => {
    onSaveDraft(item, buildCurrentDraft());
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSafeTestSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError(null);
    setSendReceipt(null);

    const targetEmail = testRecipient.trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      setSendError("Enter your own personal email address for safe test delivery.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/send-test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderId: founder.id,
          founderName: founder.name,
          startupName: startup.name,
          subject: subject.trim(),
          body: body.trim(),
          testRecipient: targetEmail,
          senderName: profile.name || "FoundrPath Candidate",
          deliveryMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSendError(data.error ?? "Test send failed.");
        return;
      }

      const draft = buildCurrentDraft();
      const snapshot: OutreachSentSnapshot = {
        id: `send-${Date.now()}`,
        subject: draft.subject,
        body: draft.body,
        sentAt: data.sentAt ?? new Date().toISOString(),
        deliveryMode: data.deliveryMode,
        testRecipient: targetEmail,
        previewUrl: data.previewUrl,
        isFollowUp: false,
      };
      onRecordTestSend(item, draft, snapshot);
      setSendReceipt({
        previewUrl: data.previewUrl,
        note: data.note,
        sentAt: snapshot.sentAt,
        deliveryMode: data.deliveryMode,
      });
    } catch {
      setSendError("Network error calling /api/send-test-email.");
    } finally {
      setSending(false);
    }
  };

  const handleMailtoSelf = () => {
    const selfEmail = testRecipient.trim();
    if (!selfEmail || !selfEmail.includes("@")) {
      setSendError("Enter your own email first before opening your mail client.");
      return;
    }
    if (selfEmail.toLowerCase().endsWith(`@${startup.domain.toLowerCase()}`)) {
      setSendError(
        `Safety Lock: mailto is also restricted to your personal test address, not @${startup.domain}.`
      );
      return;
    }
    const mailtoHref = `mailto:${encodeURIComponent(selfEmail)}?subject=${encodeURIComponent(
      `[TEST — ${founder.name} @ ${startup.name}] ${subject}`
    )}&body=${encodeURIComponent(body)}`;
    window.open(mailtoHref, "_blank");

    const draft = buildCurrentDraft();
    onRecordTestSend(item, draft, {
      id: `mailto-${Date.now()}`,
      subject: draft.subject,
      body: draft.body,
      sentAt: new Date().toISOString(),
      deliveryMode: "mailto_logged",
      testRecipient: selfEmail,
      isFollowUp: false,
    });
    setSendReceipt({
      note: `Opened your default mail client addressed to ${selfEmail} and logged to Outreach Tracker.`,
      sentAt: new Date().toISOString(),
      deliveryMode: "mailto_logged",
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 backdrop-blur-[2px] p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Compose email for ${founder.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-surface border border-border shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-4 bg-surface">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-full bg-surface-subtle border border-border flex items-center justify-center text-[12.5px] font-semibold text-ink shrink-0">
              {getInitials(founder.name)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[15.5px] font-semibold text-ink truncate">
                  Email to {founder.name}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-accent-soft text-accent">
                  {totalScore}% match
                </span>
              </div>
              <div className="text-[12px] text-ink-muted truncate">
                {founder.role} at {startup.name} · Masked pattern:{" "}
                <span className="font-mono text-ink-secondary">
                  {founder.emailDiscovery.maskedEmail}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle"
            aria-label="Close composer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Safety Lock Strip */}
        <div className="px-5 py-2 bg-verified-soft/80 border-b border-emerald-200/80 flex flex-wrap items-center justify-between gap-2 text-[12px] text-emerald-900">
          <div className="flex items-center gap-1.5 font-medium">
            <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>
              Safety Guardrail Active: Real founder domain (
              <code className="font-mono">{startup.domain}</code>) is blocked on
              the server. Test sends deliver only to your test address or
              Ethereal Preview Sandbox.
            </span>
          </div>
        </div>

        {/* Main 2-Pane Split Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
          {/* LEFT PANE: Editor, Angle Controls, Linter & Safe Send */}
          <div className="lg:col-span-7 p-5 space-y-4">
            {/* Angle & Engine Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="flex flex-wrap gap-1.5">
                {EMAIL_ANGLE_META.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={drafting}
                    onClick={() =>
                      void regenerateDraft(opt.id, provider, variationSeed)
                    }
                    title={opt.shortDesc}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition-colors",
                      angle === opt.id
                        ? "bg-ink text-white border-ink"
                        : "bg-canvas text-ink-secondary border-border hover:border-border-strong"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={drafting}
                  onClick={() =>
                    void regenerateDraft(
                      angle,
                      provider === "grounded_local" ? "ollama" : "grounded_local",
                      variationSeed
                    )
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium border transition-colors",
                    provider === "ollama"
                      ? "bg-accent-soft border-indigo-300 text-accent"
                      : "bg-canvas border-border text-ink-secondary hover:text-ink"
                  )}
                  title={
                    ollamaInfo.available
                      ? `Local Ollama detected (${ollamaInfo.selectedModel})`
                      : "Click to try local Ollama (127.0.0.1:11434) or stay on Zero-Key Grounded Engine"
                  }
                >
                  <Cpu className="h-3.5 w-3.5" />
                  <span>
                    {provider === "ollama"
                      ? `Ollama${ollamaInfo.selectedModel ? ` (${ollamaInfo.selectedModel})` : ""}`
                      : "Zero-Key Grounded"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={drafting}
                  onClick={() =>
                    void regenerateDraft(angle, provider, variationSeed + 1)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-surface text-[12px] text-ink-secondary hover:text-ink hover:bg-surface-subtle"
                  title="Generate alternate phrasing"
                >
                  {drafting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>Vary</span>
                </button>
              </div>
            </div>

            {draftNote && (
              <div className="rounded-lg bg-accent-soft/60 border border-indigo-200 px-3 py-2 text-[12px] text-indigo-900">
                {draftNote}
              </div>
            )}

            {/* Subject & Body Inputs */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                  Subject Line
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-[13.5px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11.5px] font-medium text-ink-secondary">
                    Email Body (Aim for 60–115 words)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 text-[11.5px] text-ink-secondary hover:text-ink"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-verified" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copied ? "Copied" : "Copy"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveDraftClick}
                      className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{savedToast ? "Draft Saved ✓" : "Save Draft"}</span>
                    </button>
                  </div>
                </div>
                <textarea
                  rows={10}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-xl border border-border bg-canvas p-3.5 text-[13.5px] leading-relaxed text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>

            {/* Live Anti-Slop & Cold-Email Quality Linter */}
            <div className="rounded-xl border border-border bg-canvas p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full font-mono font-medium",
                    quality.wordCount <= 120 && quality.wordCount >= 45
                      ? "bg-verified-soft text-emerald-700"
                      : quality.wordCount <= 145
                        ? "bg-caution-soft text-amber-800"
                        : "bg-danger-soft text-rose-700"
                  )}
                >
                  {quality.wordCount} words · ~{quality.readingSeconds}s read
                </span>

                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1",
                    quality.clicheMatches.length === 0
                      ? "bg-verified-soft text-emerald-700"
                      : "bg-danger-soft text-rose-700"
                  )}
                >
                  {quality.clicheMatches.length === 0 ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />0 AI clichés
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3 w-3" />
                      {quality.clicheMatches.length} cliché
                      {quality.clicheMatches.length > 1 ? "s" : ""} flagged
                    </>
                  )}
                </span>

                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full font-medium",
                    quality.hasClearAsk
                      ? "bg-verified-soft text-emerald-700"
                      : "bg-caution-soft text-amber-800"
                  )}
                >
                  {quality.hasClearAsk ? "Clear CTA ✓" : "Add a concrete ask?"}
                </span>

                <span className="px-2 py-0.5 rounded-full font-medium bg-accent-soft text-accent">
                  {groundedFacts.length} facts grounded
                </span>
              </div>

              {quality.clicheMatches.length > 0 && (
                <div className="text-[11.5px] text-rose-700">
                  Trim generic phrasing:{" "}
                  <span className="font-mono">
                    {quality.clicheMatches.join(", ")}
                  </span>
                </div>
              )}
            </div>

            {/* Safe Test-Send Form */}
            <form
              onSubmit={handleSafeTestSend}
              className="rounded-xl border border-border bg-surface p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13px] font-semibold text-ink">
                  Send Safe Test Email (To Yourself Only)
                </div>
                <span className="text-[11px] font-mono text-ink-muted">
                  Auto-logs to Outreach Tracker
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-medium text-ink-muted mb-1">
                    Your Personal Test Email
                  </label>
                  <input
                    type="email"
                    required
                    value={testRecipient}
                    onChange={(e) => setTestRecipient(e.target.value)}
                    placeholder="your.email@gmail.com"
                    className="w-full rounded-lg border border-border bg-canvas px-3 py-1.5 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-medium text-ink-muted mb-1">
                    Delivery Channel (0 API Keys)
                  </label>
                  <select
                    value={deliveryMode}
                    onChange={(e) =>
                      setDeliveryMode(
                        e.target.value as "ethereal_sandbox" | "self_smtp"
                      )
                    }
                    className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="ethereal_sandbox">
                      Ethereal Live SMTP Sandbox (Zero Setup)
                    </option>
                    <option value="self_smtp">
                      Local Self-SMTP (.env.local Gmail/SMTP)
                    </option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink text-white text-[13px] font-medium hover:bg-zinc-800 disabled:opacity-60 transition-colors"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {sending ? "Sending Test…" : "Send Safe Test Email"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleMailtoSelf}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-canvas text-[12.5px] font-medium text-ink-secondary hover:text-ink hover:bg-surface-subtle"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Open in Mail Client (Self)</span>
                </button>
              </div>

              {sendError && (
                <div className="rounded-lg bg-danger-soft border border-rose-200 px-3 py-2 text-[12px] text-rose-800">
                  {sendError}
                </div>
              )}

              {sendReceipt && (
                <div className="rounded-lg bg-verified-soft border border-emerald-200 p-3 space-y-1.5 text-[12.5px] text-emerald-950">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Test Email Sent &amp; Logged to Outreach Tracker!</span>
                  </div>
                  <p className="text-[12px] text-emerald-800/90">
                    {sendReceipt.note}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {sendReceipt.previewUrl && (
                      <a
                        href={sendReceipt.previewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-[12px] font-medium hover:bg-emerald-800"
                      >
                        <span>Open Live Delivered Email Preview (Ethereal)</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {onOpenTracker && (
                      <button
                        type="button"
                        onClick={onOpenTracker}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-emerald-900 text-[12px] font-medium hover:bg-emerald-50"
                      >
                        <span>View in Outreach Tracker →</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </form>
          </div>

          {/* RIGHT PANE: Fact Grounding Evidence & 1-Click Hook Inserter */}
          <div className="lg:col-span-5 p-5 bg-canvas/60 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>Verified Facts Grounding This Draft</span>
              </div>
              <p className="text-[12px] text-ink-muted">
                Every claim traces back to your CV or verified public startup
                metadata. Click <strong>+ Weave</strong> to insert an extra
                evidence line.
              </p>
            </div>

            {/* Matched Commonality Edges */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Your Commonalities with {founder.name}
              </div>
              {commonalities.map((edge) => (
                <div
                  key={edge.id}
                  className="rounded-lg bg-surface border border-border p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold text-ink">
                      {edge.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleInsertHook(edge.emailHook, edge.label)}
                      className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-accent-soft text-accent text-[11px] font-medium hover:bg-indigo-100 shrink-0"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Weave</span>
                    </button>
                  </div>
                  <p className="text-[11.5px] text-ink-secondary leading-relaxed">
                    {edge.emailHook}
                  </p>
                </div>
              ))}
            </div>

            {/* Founder Public Notable Hooks */}
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Public Founder &amp; Startup Hooks
              </div>
              {founder.notableHooks.map((hook, idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-surface border border-border p-3 space-y-1.5"
                >
                  <p className="text-[11.5px] text-ink-secondary leading-relaxed">
                    {hook}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleInsertHook(
                        `Really appreciated how you ${hook[0].toLowerCase()}${hook.slice(1)}`,
                        `Founder hook #${idx + 1}`
                      )
                    }
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-accent hover:underline"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Reference this in draft</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Active Facts Checklist */}
            <div className="rounded-lg bg-surface border border-border p-3 space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Cited in Current Draft ({groundedFacts.length})
              </div>
              <ul className="space-y-1 text-[11.5px] text-ink-secondary">
                {groundedFacts.map((fact) => (
                  <li key={fact} className="flex items-start gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-verified mt-0.5 shrink-0" />
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
