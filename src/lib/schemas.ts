import { z } from "zod";

/* ============================================================================
 * Enums & Shared Primitives
 * ========================================================================== */

export const StartupStageSchema = z.enum([
  "Bootstrapped",
  "Pre-Seed",
  "Seed",
  "Series A",
  "Series B",
  "Growth",
]);
export type StartupStage = z.infer<typeof StartupStageSchema>;

export const StartupSectorSchema = z.enum([
  "AI & Agents",
  "Developer Tools",
  "Consumer AI",
  "Career & Hiring Tech",
  "Fintech & Infra",
  "B2B SaaS",
  "Data & Cloud Infra",
]);
export type StartupSector = z.infer<typeof StartupSectorSchema>;

export const VerificationTierSchema = z.enum([
  "public_confirmed",
  "mx_pattern_high",
  "mx_catch_all_likely",
  "unverified",
]);
export type VerificationTier = z.infer<typeof VerificationTierSchema>;

export const OutreachStatusSchema = z.enum([
  "not_contacted",
  "draft_ready",
  "sent_test",
  "follow_up_due",
  "replied",
  "call_booked",
  "archived",
]);
export type OutreachStatus = z.infer<typeof OutreachStatusSchema>;

export const EmailAngleSchema = z.enum([
  "proof_of_work",
  "shared_background",
  "product_insight",
]);
export type EmailAngle = z.infer<typeof EmailAngleSchema>;

export const LLMProviderModeSchema = z.enum([
  "grounded_local",
  "ollama",
  "webllm",
]);
export type LLMProviderMode = z.infer<typeof LLMProviderModeSchema>;

/* ============================================================================
 * Startup & Founder Curated Dataset Schemas (Phase 1)
 * ========================================================================== */

export const StartupSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(1),
  domain: z.string().min(3),
  website: z.string().url(),
  tagline: z.string().min(5),
  description: z.string().min(20),
  sector: StartupSectorSchema,
  subSectors: z.array(z.string()).min(1),
  stage: StartupStageSchema,
  city: z.string().min(2),
  remoteFriendly: z.boolean(),
  foundedYear: z.number().int().min(2010).max(2026),
  teamSizeBand: z.string().min(2),
  investors: z.array(z.string()),
  techStack: z.array(z.string()).min(1),
  hiringRoles: z.array(z.string()).min(1),
  whyWorkHere: z.string().min(20),
  recentMilestone: z.string().min(10),
  careersUrl: z.string().url().optional(),
  sourceUrls: z.array(z.string().url()).min(1),
});
export type Startup = z.infer<typeof StartupSchema>;

export const FounderEducationSchema = z.object({
  institution: z.string().min(2),
  degree: z.string().optional(),
  field: z.string().optional(),
  gradYear: z.number().int().optional(),
});
export type FounderEducation = z.infer<typeof FounderEducationSchema>;

export const FounderExperienceSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
});
export type FounderExperience = z.infer<typeof FounderExperienceSchema>;

export const EmailDiscoverySchema = z.object({
  inferredPattern: z.string(),
  maskedEmail: z.string(),
  candidatePatterns: z.array(z.string()).min(1),
  publicEmailSource: z.string().optional(),
  mxProvider: z.string(),
  mxValid: z.boolean(),
  spfValid: z.boolean(),
  dmarcPresent: z.boolean(),
  confidenceScore: z.number().int().min(0).max(100),
  verificationTier: VerificationTierSchema,
});
export type EmailDiscovery = z.infer<typeof EmailDiscoverySchema>;

export const FounderSchema = z.object({
  id: z.string().min(2),
  startupId: z.string().min(2),
  name: z.string().min(2),
  role: z.string().min(2),
  isTechnical: z.boolean(),
  education: z.array(FounderEducationSchema),
  pastCompanies: z.array(FounderExperienceSchema),
  skills: z.array(z.string()),
  domains: z.array(z.string()).min(1),
  interests: z.array(z.string()),
  bio: z.string().min(20),
  notableHooks: z.array(z.string()).min(1),
  links: z.object({
    linkedin: z.string().url().optional(),
    twitter: z.string().url().optional(),
    github: z.string().url().optional(),
    website: z.string().url().optional(),
  }),
  emailDiscovery: EmailDiscoverySchema,
});
export type Founder = z.infer<typeof FounderSchema>;

/* ============================================================================
 * Candidate Profile & CV Extraction Schemas (Phase 2)
 * ========================================================================== */

export const CandidateEducationSchema = z.object({
  institution: z.string().min(1),
  degree: z.string().optional(),
  field: z.string().optional(),
  gradYear: z.string().optional(),
});
export type CandidateEducation = z.infer<typeof CandidateEducationSchema>;

export const CandidateExperienceSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  highlights: z.array(z.string()).default([]),
});
export type CandidateExperience = z.infer<typeof CandidateExperienceSchema>;

export const CandidateProjectSchema = z.object({
  name: z.string().min(1),
  summary: z.string().min(5),
  tech: z.array(z.string()).default([]),
  url: z.string().optional(),
});
export type CandidateProject = z.infer<typeof CandidateProjectSchema>;

export const CandidateProfileSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  headline: z.string().default(""),
  targetRole: z.string().min(2),
  preferredStages: z.array(StartupStageSchema).default([]),
  preferredCities: z.array(z.string()).default([]),
  openToRemote: z.boolean().default(true),
  education: z.array(CandidateEducationSchema).default([]),
  pastCompanies: z.array(CandidateExperienceSchema).default([]),
  skills: z.array(z.string()).default([]),
  interests: z.array(z.string()).default([]),
  projects: z.array(CandidateProjectSchema).default([]),
  proofOfWorkOneLiner: z.string().default(""),
  links: z
    .object({
      github: z.string().optional(),
      linkedin: z.string().optional(),
      portfolio: z.string().optional(),
    })
    .default({}),
  rawCvText: z.string().optional(),
  sourceFileName: z.string().optional(),
  updatedAt: z.string(),
});
export type CandidateProfile = z.infer<typeof CandidateProfileSchema>;

/* ============================================================================
 * Matching & Commonality Graph Schemas (Phase 3)
 * ========================================================================== */

export const CommonalityCategorySchema = z.enum([
  "alma_mater",
  "past_company",
  "tech_stack",
  "domain",
  "stage_location",
  "proof_of_work",
  "semantic",
]);
export type CommonalityCategory = z.infer<typeof CommonalityCategorySchema>;

export const CommonalityEdgeSchema = z.object({
  id: z.string(),
  category: CommonalityCategorySchema,
  label: z.string(),
  candidateFact: z.string(),
  founderFact: z.string(),
  weight: z.number().min(0).max(100),
  emailHook: z.string(),
});
export type CommonalityEdge = z.infer<typeof CommonalityEdgeSchema>;

export const ScoreBreakdownSchema = z.object({
  semantic: z.number().min(0).max(30),
  techAndRole: z.number().min(0).max(25),
  domain: z.number().min(0).max(20),
  network: z.number().min(0).max(15),
  stageLocation: z.number().min(0).max(10),
});
export type ScoreBreakdown = z.infer<typeof ScoreBreakdownSchema>;

export const RankedFounderSchema = z.object({
  founder: FounderSchema,
  startup: StartupSchema,
  totalScore: z.number().int().min(0).max(100),
  breakdown: ScoreBreakdownSchema,
  commonalities: z.array(CommonalityEdgeSchema),
  relevanceSummary: z.string(),
});
export type RankedFounder = z.infer<typeof RankedFounderSchema>;

/* ============================================================================
 * Email Drafting, Live Verification & Outreach CRM Schemas (Phases 4 & 5)
 * ========================================================================== */

export const EmailQualityReportSchema = z.object({
  wordCount: z.number().int().min(0),
  readingSeconds: z.number().int().min(0),
  clicheMatches: z.array(z.string()),
  groundedFactCount: z.number().int().min(0),
  hasClearAsk: z.boolean(),
  grade: z.enum(["strong", "good", "needs_trim"]),
});
export type EmailQualityReport = z.infer<typeof EmailQualityReportSchema>;

export const EmailDraftSchema = z.object({
  founderId: z.string(),
  subject: z.string(),
  body: z.string(),
  angle: EmailAngleSchema,
  provider: LLMProviderModeSchema,
  groundedFacts: z.array(z.string()),
  quality: EmailQualityReportSchema,
  updatedAt: z.string(),
});
export type EmailDraft = z.infer<typeof EmailDraftSchema>;

export const EmailVerificationResultSchema = z.object({
  domain: z.string(),
  founderName: z.string(),
  mxRecords: z.array(
    z.object({
      exchange: z.string(),
      priority: z.number(),
    })
  ),
  mxProvider: z.string(),
  mxValid: z.boolean(),
  spfRecord: z.string().nullable(),
  dmarcRecord: z.string().nullable(),
  catchAllLikelihood: z.enum(["high", "medium", "low", "unknown"]),
  candidatePatterns: z.array(
    z.object({
      pattern: z.string(),
      maskedAddress: z.string(),
      likelihood: z.number().int().min(0).max(100),
      rationale: z.string(),
    })
  ),
  confidenceScore: z.number().int().min(0).max(100),
  verificationTier: VerificationTierSchema,
  checkedAt: z.string(),
  notes: z.array(z.string()),
});
export type EmailVerificationResult = z.infer<
  typeof EmailVerificationResultSchema
>;

export const OutreachSentSnapshotSchema = z.object({
  id: z.string(),
  subject: z.string(),
  body: z.string(),
  sentAt: z.string(),
  deliveryMode: z.enum(["ethereal_sandbox", "self_smtp", "mailto_logged"]),
  testRecipient: z.string(),
  previewUrl: z.string().url().optional(),
  isFollowUp: z.boolean().default(false),
});
export type OutreachSentSnapshot = z.infer<typeof OutreachSentSnapshotSchema>;

export const OutreachRecordSchema = z.object({
  founderId: z.string(),
  startupId: z.string(),
  founderName: z.string(),
  startupName: z.string(),
  status: OutreachStatusSchema,
  draft: EmailDraftSchema.optional(),
  sentHistory: z.array(OutreachSentSnapshotSchema).default([]),
  notes: z.string().default(""),
  followUpDueAt: z.string().optional(),
  lastUpdatedAt: z.string(),
});
export type OutreachRecord = z.infer<typeof OutreachRecordSchema>;
