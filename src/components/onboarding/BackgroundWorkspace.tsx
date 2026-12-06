"use client";

import React from "react";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardPaste,
  FileUp,
  FolderGit2,
  GraduationCap,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import type {
  CandidateEducation,
  CandidateExperience,
  CandidateProfile,
  CandidateProject,
  StartupStage,
} from "@/lib/schemas";
import { ALL_SECTORS } from "@/lib/data";
import { DEMO_CANDIDATE_PRESETS } from "@/lib/demo-candidates";
import type { CvExtractionStats } from "@/lib/cv-extractor";
import { cn } from "@/lib/utils";

const ALL_STAGE_OPTIONS: StartupStage[] = [
  "Pre-Seed",
  "Seed",
  "Series A",
  "Series B",
  "Bootstrapped",
  "Growth",
];

const CITY_OPTIONS = [
  "Bengaluru",
  "Delhi NCR",
  "Mumbai",
  "Pune",
  "Chennai",
  "Hyderabad",
  "Kochi",
];

const ROLE_SUGGESTIONS = [
  "Founding Full-Stack Intern",
  "Founding Full-Stack AI Engineer",
  "AI / Agent Systems Engineer",
  "Backend & Distributed Systems Engineer",
  "Frontend / Design Engineer",
  "Product & Growth Intern",
];

interface BackgroundWorkspaceProps {
  profile: CandidateProfile | null;
  onProfileChange: (next: CandidateProfile) => void;
  onResetProfile: () => void;
  onContinueToDiscover: () => void;
}

function createEmptyProfile(): CandidateProfile {
  return {
    name: "",
    email: "",
    headline: "",
    targetRole: "Founding Full-Stack Intern",
    preferredStages: ["Pre-Seed", "Seed", "Series A"],
    preferredCities: ["Bengaluru"],
    openToRemote: true,
    education: [],
    pastCompanies: [],
    skills: [],
    interests: ["AI & Agents", "Developer Tools"],
    projects: [],
    proofOfWorkOneLiner: "",
    links: {},
    updatedAt: new Date().toISOString(),
  };
}

export function BackgroundWorkspace({
  profile,
  onProfileChange,
  onResetProfile,
  onContinueToDiscover,
}: BackgroundWorkspaceProps) {
  const activeProfile = profile ?? createEmptyProfile();

  const [isDragging, setIsDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [parseError, setParseError] = React.useState<string | null>(null);
  const [extractionBanner, setExtractionBanner] = React.useState<{
    fileName: string;
    stats: CvExtractionStats;
  } | null>(null);

  const [showPasteBox, setShowPasteBox] = React.useState(false);
  const [pastedText, setPastedText] = React.useState("");
  const [showRawPreview, setShowRawPreview] = React.useState(false);

  // Inline chip/row adders
  const [newSkill, setNewSkill] = React.useState("");
  const [newInterest, setNewInterest] = React.useState("");
  const [newEdu, setNewEdu] = React.useState<CandidateEducation>({
    institution: "",
    degree: "",
    field: "",
    gradYear: "",
  });
  const [newExp, setNewExp] = React.useState({ company: "", role: "" });
  const [newProject, setNewProject] = React.useState({
    name: "",
    summary: "",
    tech: "",
  });

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const updateProfile = (patch: Partial<CandidateProfile>) => {
    onProfileChange({
      ...activeProfile,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setParseError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/parse-cv", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error ?? "Failed to parse CV.");
        return;
      }
      onProfileChange(data.profile as CandidateProfile);
      setExtractionBanner({
        fileName: data.fileName ?? file.name,
        stats: data.stats as CvExtractionStats,
      });
      setShowPasteBox(false);
    } catch {
      setParseError("Network error while parsing CV.");
    } finally {
      setUploading(false);
    }
  };

  const handlePasteExtract = async () => {
    if (pastedText.trim().length < 25) {
      setParseError("Paste at least 25 characters of your CV or bio.");
      return;
    }
    setUploading(true);
    setParseError(null);
    try {
      const res = await fetch("/api/parse-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: pastedText,
          fileName: "Pasted Resume / Bio",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error ?? "Failed to extract facts.");
        return;
      }
      onProfileChange(data.profile as CandidateProfile);
      setExtractionBanner({
        fileName: "Pasted Resume / Bio",
        stats: data.stats as CvExtractionStats,
      });
      setShowPasteBox(false);
    } catch {
      setParseError("Network error while extracting facts.");
    } finally {
      setUploading(false);
    }
  };

  const handleLoadDemo = (presetId: string) => {
    const preset = DEMO_CANDIDATE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setParseError(null);
    setExtractionBanner(null);
    onProfileChange({
      ...preset.profile,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleStage = (stage: StartupStage) => {
    const exists = activeProfile.preferredStages.includes(stage);
    const next = exists
      ? activeProfile.preferredStages.filter((s) => s !== stage)
      : [...activeProfile.preferredStages, stage];
    updateProfile({ preferredStages: next });
  };

  const toggleCity = (city: string) => {
    const exists = activeProfile.preferredCities.includes(city);
    const next = exists
      ? activeProfile.preferredCities.filter((c) => c !== city)
      : [...activeProfile.preferredCities, city];
    updateProfile({ preferredCities: next });
  };

  const toggleInterest = (domain: string) => {
    const exists = activeProfile.interests.includes(domain);
    const next = exists
      ? activeProfile.interests.filter((i) => i !== domain)
      : [...activeProfile.interests, domain];
    updateProfile({ interests: next });
  };

  const addSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSkill.trim();
    if (!cleaned) return;
    if (
      !activeProfile.skills.some(
        (s) => s.toLowerCase() === cleaned.toLowerCase()
      )
    ) {
      updateProfile({ skills: [...activeProfile.skills, cleaned] });
    }
    setNewSkill("");
  };

  const addCustomInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newInterest.trim();
    if (!cleaned) return;
    if (
      !activeProfile.interests.some(
        (i) => i.toLowerCase() === cleaned.toLowerCase()
      )
    ) {
      updateProfile({ interests: [...activeProfile.interests, cleaned] });
    }
    setNewInterest("");
  };

  const addEducation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEdu.institution.trim()) return;
    updateProfile({
      education: [
        ...activeProfile.education,
        {
          institution: newEdu.institution.trim(),
          degree: newEdu.degree?.trim() || undefined,
          field: newEdu.field?.trim() || undefined,
          gradYear: newEdu.gradYear?.trim() || undefined,
        },
      ],
    });
    setNewEdu({ institution: "", degree: "", field: "", gradYear: "" });
  };

  const addExperience = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExp.company.trim() || !newExp.role.trim()) return;
    const entry: CandidateExperience = {
      company: newExp.company.trim(),
      role: newExp.role.trim(),
      highlights: [],
    };
    updateProfile({
      pastCompanies: [...activeProfile.pastCompanies, entry],
    });
    setNewExp({ company: "", role: "" });
  };

  const addProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.name.trim() || !newProject.summary.trim()) return;
    const entry: CandidateProject = {
      name: newProject.name.trim(),
      summary: newProject.summary.trim(),
      tech: newProject.tech
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };
    updateProfile({
      projects: [...activeProfile.projects, entry],
    });
    setNewProject({ name: "", summary: "", tech: "" });
  };

  const totalFacts =
    activeProfile.education.length +
    activeProfile.pastCompanies.length +
    activeProfile.skills.length +
    activeProfile.interests.length +
    activeProfile.projects.length;

  const isProfileReady =
    activeProfile.name.trim().length > 0 && totalFacts > 0;

  return (
    <div className="space-y-6">
      {/* Import Row: Upload CV + Paste + Demo Presets */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Dropzone */}
        <div className="lg:col-span-7 rounded-xl bg-surface border border-border p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight text-ink">
                Import Your Background
              </h2>
              <p className="text-[12.5px] text-ink-muted mt-0.5">
                Upload a PDF, DOCX, or TXT resume — parsed statelessly in memory
                with zero API keys. Review and edit every extracted fact below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-canvas text-[12px] font-medium text-ink-secondary hover:text-ink hover:border-border-strong shrink-0"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span>{showPasteBox ? "Hide Paste" : "Paste CV Text"}</span>
            </button>
          </div>

          {!showPasteBox ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files[0];
                if (file) void handleFileUpload(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors",
                isDragging
                  ? "border-accent bg-accent-soft/50"
                  : "border-border-strong bg-canvas hover:border-accent/60 hover:bg-surface-subtle/50"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file);
                  e.target.value = "";
                }}
              />
              {uploading ? (
                <div className="flex flex-col items-center gap-2 py-2">
                  <Loader2 className="h-6 w-6 text-accent animate-spin" />
                  <div className="text-[13.5px] font-medium text-ink">
                    Extracting structured facts from your CV…
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5">
                  <div className="h-10 w-10 rounded-full bg-surface border border-border flex items-center justify-center mb-1">
                    <FileUp className="h-4.5 w-4.5 text-ink" />
                  </div>
                  <div className="text-[13.5px] font-medium text-ink">
                    Drop your CV here, or{" "}
                    <span className="text-accent underline underline-offset-2">
                      browse files
                    </span>
                  </div>
                  <div className="text-[11.5px] text-ink-muted">
                    Supports PDF, DOCX, TXT, or Markdown · Max 5 MB · Parsed
                    locally in memory
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <textarea
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your resume text or LinkedIn About + Experience sections here…"
                className="w-full rounded-lg border border-border bg-canvas p-3 text-[13px] font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasteBox(false)}
                  className="px-3 py-1.5 rounded-lg text-[12.5px] text-ink-secondary hover:bg-surface-subtle"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => void handlePasteExtract()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ink text-white text-[12.5px] font-medium hover:bg-zinc-800 disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Extract Structured Facts</span>
                </button>
              </div>
            </div>
          )}

          {parseError && (
            <div className="rounded-lg bg-danger-soft border border-rose-200 px-3.5 py-2.5 text-[12.5px] text-rose-800">
              {parseError}
            </div>
          )}

          {extractionBanner && (
            <div className="rounded-lg bg-verified-soft border border-emerald-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Extracted{" "}
                  <strong>{extractionBanner.stats.extractedFactCount} facts</strong>{" "}
                  from <span className="font-mono">{extractionBanner.fileName}</span>
                  {extractionBanner.stats.sectionsDetected.length > 0 && (
                    <> ({extractionBanner.stats.sectionsDetected.join(", ")})</>
                  )}
                </span>
              </div>
              {activeProfile.rawCvText && (
                <button
                  type="button"
                  onClick={() => setShowRawPreview((v) => !v)}
                  className="text-[11.5px] font-medium underline underline-offset-2 text-emerald-800"
                >
                  {showRawPreview ? "Hide raw text" : "Inspect raw text"}
                </button>
              )}
            </div>
          )}

          {showRawPreview && activeProfile.rawCvText && (
            <pre className="max-h-44 overflow-auto rounded-lg border border-border bg-canvas p-3 text-[11px] font-mono text-ink-secondary whitespace-pre-wrap">
              {activeProfile.rawCvText}
            </pre>
          )}
        </div>

        {/* 1-Click Demo Presets */}
        <div className="lg:col-span-5 rounded-xl bg-surface border border-border p-5 flex flex-col justify-between space-y-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-accent mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              Instant Evaluator Demo
            </div>
            <h3 className="text-[15px] font-semibold text-ink">
              Try a 1-Click Candidate Preset
            </h3>
            <p className="text-[12px] text-ink-muted mt-0.5">
              Compare how founder rankings and grounded emails shift across two
              distinct Indian engineering profiles.
            </p>
          </div>

          <div className="space-y-2.5">
            {DEMO_CANDIDATE_PRESETS.map((preset) => {
              const isSelected = activeProfile.name === preset.profile.name;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadDemo(preset.id)}
                  className={cn(
                    "w-full text-left rounded-lg border p-3 transition-all",
                    isSelected
                      ? "border-accent bg-accent-soft/40 ring-1 ring-indigo-200"
                      : "border-border bg-canvas hover:border-border-strong"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-ink">
                      {preset.shortLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-surface border border-border text-ink-secondary">
                      {preset.badge}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-ink-muted mt-1 leading-relaxed">
                    {preset.blurb}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Guided Calibration & Identity */}
      <section className="rounded-xl bg-surface border border-border p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-accent" />
            <h3 className="text-[15px] font-semibold text-ink">
              Profile &amp; Guided Calibration
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {profile && (
              <button
                type="button"
                onClick={() => {
                  setExtractionBanner(null);
                  onResetProfile();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-[12px] text-ink-secondary hover:bg-surface-subtle"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear Profile</span>
              </button>
            )}
            <button
              type="button"
              disabled={!isProfileReady}
              onClick={onContinueToDiscover}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ink text-white text-[12.5px] font-medium hover:bg-zinc-800 disabled:opacity-40 transition-colors"
            >
              <span>Save &amp; Rank Founders</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
              Full Name *
            </label>
            <input
              type="text"
              value={activeProfile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              placeholder="e.g. Tejashvi Sinha"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-[13.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
              Your Email (for Safe Test Sends)
            </label>
            <input
              type="email"
              value={activeProfile.email ?? ""}
              onChange={(e) => updateProfile({ email: e.target.value })}
              placeholder="you@gmail.com"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-[13.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
              Target Role
            </label>
            <input
              type="text"
              list="role-suggestions"
              value={activeProfile.targetRole}
              onChange={(e) => updateProfile({ targetRole: e.target.value })}
              placeholder="Founding Full-Stack Intern"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-[13.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <datalist id="role-suggestions">
              {ROLE_SUGGESTIONS.map((role) => (
                <option key={role} value={role} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Flagship Proof-of-Work */}
        <div>
          <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
            Flagship Proof-of-Work One-Liner{" "}
            <span className="text-ink-muted font-normal">
              (woven into personalized cold emails — concrete beats generic)
            </span>
          </label>
          <textarea
            rows={2}
            value={activeProfile.proofOfWorkOneLiner}
            onChange={(e) =>
              updateProfile({ proofOfWorkOneLiner: e.target.value })
            }
            placeholder="e.g. Shipped an open-source Next.js + MCP tool with 400+ GitHub stars and cut API p99 latency by 40% during my internship."
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-[13px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Preferred Stage & Cities */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          <div className="space-y-2">
            <div className="text-[11.5px] font-medium text-ink-secondary">
              Preferred Startup Stages
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_STAGE_OPTIONS.map((stage) => {
                const selected = activeProfile.preferredStages.includes(stage);
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => toggleStage(stage)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[12px] font-medium border transition-colors",
                      selected
                        ? "bg-ink text-white border-ink"
                        : "bg-canvas text-ink-secondary border-border hover:border-border-strong"
                    )}
                  >
                    {stage}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-ink-secondary">
                Preferred Indian Cities
              </span>
              <label className="inline-flex items-center gap-1.5 text-[12px] text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeProfile.openToRemote}
                  onChange={(e) =>
                    updateProfile({ openToRemote: e.target.checked })
                  }
                  className="rounded accent-indigo-600"
                />
                Open to Remote
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CITY_OPTIONS.map((city) => {
                const selected = activeProfile.preferredCities.includes(city);
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => toggleCity(city)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[12px] font-medium border transition-colors",
                      selected
                        ? "bg-accent-soft text-accent border-indigo-300"
                        : "bg-canvas text-ink-secondary border-border hover:border-border-strong"
                    )}
                  >
                    {city}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Optional Public Links */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <input
            type="url"
            value={activeProfile.links.github ?? ""}
            onChange={(e) =>
              updateProfile({
                links: { ...activeProfile.links, github: e.target.value },
              })
            }
            placeholder="GitHub URL (https://github.com/...)"
            className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <input
            type="url"
            value={activeProfile.links.linkedin ?? ""}
            onChange={(e) =>
              updateProfile({
                links: { ...activeProfile.links, linkedin: e.target.value },
              })
            }
            placeholder="LinkedIn URL (https://linkedin.com/in/...)"
            className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <input
            type="url"
            value={activeProfile.links.portfolio ?? ""}
            onChange={(e) =>
              updateProfile({
                links: { ...activeProfile.links, portfolio: e.target.value },
              })
            }
            placeholder="Portfolio / Personal Site URL"
            className="rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-mono text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
      </section>

      {/* Editable Extracted Facts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Skills */}
        <section className="rounded-xl bg-surface border border-border p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-accent" />
              <h3 className="text-[14.5px] font-semibold text-ink">
                Extracted Skills &amp; Stack
              </h3>
            </div>
            <span className="text-[11.5px] font-mono text-ink-muted">
              {activeProfile.skills.length} skills
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-8">
            {activeProfile.skills.length === 0 ? (
              <span className="text-[12.5px] text-ink-muted">
                No skills added yet. Upload a CV or add skills below.
              </span>
            ) : (
              activeProfile.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-canvas border border-border text-[12px] font-mono text-ink"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateProfile({
                        skills: activeProfile.skills.filter((s) => s !== skill),
                      })
                    }
                    className="text-ink-muted hover:text-danger"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))
            )}
          </div>

          <form onSubmit={addSkill} className="flex gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              placeholder="Add skill (e.g. Next.js, Go, PyTorch)…"
              className="flex-1 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface text-[12.5px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </section>

        {/* Domain Interests */}
        <section className="rounded-xl bg-surface border border-border p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <h3 className="text-[14.5px] font-semibold text-ink">
                Domain &amp; Startup Interests
              </h3>
            </div>
            <span className="text-[11.5px] font-mono text-ink-muted">
              {activeProfile.interests.length} selected
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ALL_SECTORS.map((sector) => {
              const selected = activeProfile.interests.includes(sector);
              return (
                <button
                  key={sector}
                  type="button"
                  onClick={() => toggleInterest(sector)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors",
                    selected
                      ? "bg-accent-soft text-accent border-indigo-300"
                      : "bg-canvas text-ink-secondary border-border hover:border-border-strong"
                  )}
                >
                  {sector}
                </button>
              );
            })}
            {activeProfile.interests
              .filter((i) => !(ALL_SECTORS as string[]).includes(i))
              .map((custom) => (
                <span
                  key={custom}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-medium bg-accent-soft text-accent border border-indigo-300"
                >
                  <span>{custom}</span>
                  <button
                    type="button"
                    onClick={() => toggleInterest(custom)}
                    aria-label={`Remove ${custom}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
          </div>

          <form onSubmit={addCustomInterest} className="flex gap-2">
            <input
              type="text"
              value={newInterest}
              onChange={(e) => setNewInterest(e.target.value)}
              placeholder="Add custom interest (e.g. Voice AI, Open Source)…"
              className="flex-1 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border bg-surface text-[12.5px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </section>

        {/* Education */}
        <section className="rounded-xl bg-surface border border-border p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-accent" />
              <h3 className="text-[14.5px] font-semibold text-ink">
                Education
              </h3>
            </div>
            <span className="text-[11.5px] font-mono text-ink-muted">
              Alumni matching enabled
            </span>
          </div>

          <div className="space-y-2">
            {activeProfile.education.length === 0 ? (
              <p className="text-[12.5px] text-ink-muted">
                Add your college/university to unlock alumni &amp; ecosystem
                commonalities.
              </p>
            ) : (
              activeProfile.education.map((edu, idx) => (
                <div
                  key={`${edu.institution}-${idx}`}
                  className="rounded-lg border border-border bg-canvas px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-ink truncate">
                      {edu.institution}
                    </div>
                    <div className="text-[11.5px] text-ink-muted">
                      {[edu.degree, edu.field, edu.gradYear]
                        .filter(Boolean)
                        .join(" · ") || "Education entry"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateProfile({
                        education: activeProfile.education.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-1 text-ink-muted hover:text-danger"
                    aria-label="Remove education"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addEducation} className="grid grid-cols-12 gap-2">
            <input
              type="text"
              value={newEdu.institution}
              onChange={(e) =>
                setNewEdu({ ...newEdu, institution: e.target.value })
              }
              placeholder="College (e.g. IIT Bombay, NIT Surathkal)"
              className="col-span-12 sm:col-span-6 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <input
              type="text"
              value={newEdu.degree ?? ""}
              onChange={(e) => setNewEdu({ ...newEdu, degree: e.target.value })}
              placeholder="Degree"
              className="col-span-5 sm:col-span-3 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <input
              type="text"
              value={newEdu.gradYear ?? ""}
              onChange={(e) =>
                setNewEdu({ ...newEdu, gradYear: e.target.value })
              }
              placeholder="Year"
              className="col-span-4 sm:col-span-2 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="submit"
              className="col-span-3 sm:col-span-1 inline-flex items-center justify-center rounded-lg border border-border bg-surface text-ink hover:bg-surface-subtle"
              aria-label="Add education"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
        </section>

        {/* Past Companies & Internships */}
        <section className="rounded-xl bg-surface border border-border p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-accent" />
              <h3 className="text-[14.5px] font-semibold text-ink">
                Past Companies &amp; Internships
              </h3>
            </div>
            <span className="text-[11.5px] font-mono text-ink-muted">
              {activeProfile.pastCompanies.length} entries
            </span>
          </div>

          <div className="space-y-2">
            {activeProfile.pastCompanies.length === 0 ? (
              <p className="text-[12.5px] text-ink-muted">
                No past internships or companies yet. Add any startup, lab, or
                open-source org you worked with.
              </p>
            ) : (
              activeProfile.pastCompanies.map((exp, idx) => (
                <div
                  key={`${exp.company}-${idx}`}
                  className="rounded-lg border border-border bg-canvas px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-ink truncate">
                      {exp.company}
                    </div>
                    <div className="text-[11.5px] text-ink-muted truncate">
                      {exp.role}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateProfile({
                        pastCompanies: activeProfile.pastCompanies.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-1 text-ink-muted hover:text-danger"
                    aria-label="Remove company"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addExperience} className="grid grid-cols-12 gap-2">
            <input
              type="text"
              value={newExp.company}
              onChange={(e) =>
                setNewExp({ ...newExp, company: e.target.value })
              }
              placeholder="Company / Org"
              className="col-span-5 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <input
              type="text"
              value={newExp.role}
              onChange={(e) => setNewExp({ ...newExp, role: e.target.value })}
              placeholder="Role (e.g. SWE Intern)"
              className="col-span-5 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="submit"
              className="col-span-2 inline-flex items-center justify-center rounded-lg border border-border bg-surface text-[12.5px] font-medium text-ink hover:bg-surface-subtle"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
        </section>
      </div>

      {/* Shipped Projects / Proof of Work */}
      <section className="rounded-xl bg-surface border border-border p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderGit2 className="h-4 w-4 text-accent" />
            <h3 className="text-[14.5px] font-semibold text-ink">
              Shipped Projects &amp; Proof-of-Work
            </h3>
          </div>
          <span className="text-[11.5px] font-mono text-ink-muted">
            {activeProfile.projects.length} projects
          </span>
        </div>

        {activeProfile.projects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeProfile.projects.map((proj, idx) => (
              <div
                key={`${proj.name}-${idx}`}
                className="rounded-lg border border-border bg-canvas p-3.5 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[13.5px] font-semibold text-ink">
                      {proj.name}
                    </div>
                    <p className="text-[12px] text-ink-secondary mt-1 leading-relaxed">
                      {proj.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateProfile({
                        projects: activeProfile.projects.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-1 text-ink-muted hover:text-danger shrink-0"
                    aria-label="Remove project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {proj.tech.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {proj.tech.map((t) => (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded bg-surface border border-border text-[10.5px] font-mono text-ink-secondary"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={addProject}
          className="grid grid-cols-1 md:grid-cols-12 gap-2 pt-1"
        >
          <input
            type="text"
            value={newProject.name}
            onChange={(e) =>
              setNewProject({ ...newProject, name: e.target.value })
            }
            placeholder="Project Name"
            className="md:col-span-3 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <input
            type="text"
            value={newProject.summary}
            onChange={(e) =>
              setNewProject({ ...newProject, summary: e.target.value })
            }
            placeholder="1-sentence outcome or architecture summary…"
            className="md:col-span-5 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <input
            type="text"
            value={newProject.tech}
            onChange={(e) =>
              setNewProject({ ...newProject, tech: e.target.value })
            }
            placeholder="Tech (comma-separated)"
            className="md:col-span-3 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[12.5px] font-mono text-ink focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <button
            type="submit"
            className="md:col-span-1 inline-flex items-center justify-center rounded-lg border border-border bg-surface text-ink hover:bg-surface-subtle py-1.5"
            aria-label="Add project"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>
      </section>

      {/* Bottom Sticky Summary Bar */}
      <div className="rounded-xl bg-ink text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-[13px]">
          <span className="font-semibold">
            {activeProfile.name || "Untitled Profile"}
          </span>{" "}
          <span className="text-zinc-400">
            · {totalFacts} structured facts saved locally in your browser
          </span>
        </div>
        <button
          type="button"
          disabled={!isProfileReady}
          onClick={onContinueToDiscover}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white text-ink text-[13px] font-semibold hover:bg-zinc-100 disabled:opacity-40 transition-colors"
        >
          <span>Continue to Discover Founders</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
