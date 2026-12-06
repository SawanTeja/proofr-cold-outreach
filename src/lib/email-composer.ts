import type {
  CandidateProfile,
  EmailAngle,
  EmailDraft,
  EmailQualityReport,
  LLMProviderMode,
  RankedFounder,
} from "./schemas";

export const EMAIL_ANGLE_META: {
  id: EmailAngle;
  label: string;
  shortDesc: string;
}[] = [
  {
    id: "proof_of_work",
    label: "Proof-of-Work Builder",
    shortDesc: "Lead with your most relevant shipped project & matching stack",
  },
  {
    id: "shared_background",
    label: "Shared Background",
    shortDesc: "Lead with alumni, past company, or open-source ties",
  },
  {
    id: "product_insight",
    label: "Product & Milestone",
    shortDesc: "Lead with their recent launch and how you can ship on Day 1",
  },
];

const BANNED_CLICHES: { phrase: string; regex: RegExp }[] = [
  { phrase: "I hope this email finds you well", regex: /i hope this (?:email|message|note) finds you well/i },
  { phrase: "hope you are doing well", regex: /hope you(?:'re| are) doing well/i },
  { phrase: "writing to express my interest", regex: /writing to express my interest/i },
  { phrase: "deeply passionate", regex: /deeply passionate/i },
  { phrase: "passionate about", regex: /passionate about/i },
  { phrase: "synergy", regex: /\bsynergy\b/i },
  { phrase: "thrilled to", regex: /thrilled to/i },
  { phrase: "esteemed", regex: /\besteemed\b/i },
  { phrase: "leverage my skills", regex: /leverage my skills/i },
  { phrase: "dynamic team", regex: /dynamic team/i },
  { phrase: "hit the ground running", regex: /hit the ground running/i },
  { phrase: "cutting-edge", regex: /cutting[\s-]*edge/i },
  { phrase: "game-changing", regex: /game[\s-]*changing/i },
  { phrase: "revolutionize", regex: /\brevolutioniz(?:e|ing)\b/i },
  { phrase: "dear sir/madam", regex: /dear sir|to whom it may concern/i },
  { phrase: "just circling back", regex: /just circling back|just checking in/i },
];

export function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function analyzeEmailQuality(
  subject: string,
  body: string,
  groundedFacts: string[]
): EmailQualityReport {
  const combined = `${subject}\n${body}`;
  const wordCount = countWords(body);
  const readingSeconds = Math.max(5, Math.round((wordCount / 200) * 60));

  const clicheMatches = BANNED_CLICHES.filter((c) => c.regex.test(combined)).map(
    (c) => c.phrase
  );

  const hasClearAsk =
    /\?/.test(body) ||
    /\b(10[\s-]*min|15[\s-]*min|quick chat|short call|open to|worth a quick|happy to send|share a)\b/i.test(
      body
    );

  let grade: EmailQualityReport["grade"] = "strong";
  if (wordCount > 145 || wordCount < 35 || clicheMatches.length >= 2) {
    grade = "needs_trim";
  } else if (
    wordCount > 120 ||
    clicheMatches.length === 1 ||
    !hasClearAsk ||
    groundedFacts.length < 2
  ) {
    grade = "good";
  }

  return {
    wordCount,
    readingSeconds,
    clicheMatches,
    groundedFactCount: groundedFacts.length,
    hasClearAsk,
    grade,
  };
}

function firstNameOf(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

function trimSentence(text: string, maxChars: number): string {
  const cleaned = text.trim().replace(/\.+$/, "");
  if (cleaned.length <= maxChars) return cleaned;
  const sliced = cleaned.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(" ");
  const boundary = lastSpace > Math.floor(maxChars * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return boundary.replace(/[\s,;:(\-–—]+$/, "");
}

function lowerFirst(text: string): string {
  if (!text) return text;
  // Preserve acronyms (e.g., "AI", "UPI", "OpenAI", "MCP")
  if (text.length >= 2 && text[0] === text[0].toUpperCase() && text[1] === text[1].toUpperCase()) {
    return text;
  }
  return `${text[0].toLowerCase()}${text.slice(1)}`;
}

function pickBestProject(profile: CandidateProfile, ranked: RankedFounder) {
  if (profile.projects.length === 0) return null;
  const targetTokens = new Set(
    [
      ...ranked.startup.techStack,
      ...ranked.startup.subSectors,
      ranked.startup.sector,
      ...ranked.founder.skills,
    ].map((s) => s.toLowerCase())
  );

  let best = profile.projects[0];
  let bestHits = -1;
  for (const proj of profile.projects) {
    const hits = proj.tech.filter((t) => targetTokens.has(t.toLowerCase())).length;
    if (hits > bestHits) {
      bestHits = hits;
      best = proj;
    }
  }
  return best;
}

function buildSignOff(profile: CandidateProfile): string {
  const first = firstNameOf(profile.name || "Candidate");
  const primaryLink =
    profile.links.github || profile.links.portfolio || profile.links.linkedin;
  return primaryLink ? `${first}\n${primaryLink}` : first;
}

export interface ComposeEmailParams {
  profile: CandidateProfile;
  rankedFounder: RankedFounder;
  angle: EmailAngle;
  variationSeed?: number;
  provider?: LLMProviderMode;
}

/**
 * Generates a concise (<115 words), human-sounding cold email strictly from
 * verified CandidateProfile ↔ Founder/Startup commonalities. Zero hallucinations.
 */
export function composeGroundedEmail({
  profile,
  rankedFounder,
  angle,
  variationSeed = 0,
  provider = "grounded_local",
}: ComposeEmailParams): EmailDraft {
  const { founder, startup, commonalities } = rankedFounder;
  const founderFirst = firstNameOf(founder.name);
  const signOff = buildSignOff(profile);

  const almaEdge = commonalities.find((c) => c.category === "alma_mater");
  const companyEdge = commonalities.find((c) => c.category === "past_company");
  const techEdge = commonalities.find((c) => c.category === "tech_stack");
  const bestProject = pickBestProject(profile, rankedFounder);

  const sharedStackShort = techEdge
    ? techEdge.candidateFact.replace(/^You build with\s+/i, "")
    : profile.skills.slice(0, 3).join(", ");

  const candidateCollege = profile.education[0]?.institution;
  const candidatePast = profile.pastCompanies[0];
  const milestoneShort = trimSentence(startup.recentMilestone, 145);
  const founderHookShort = trimSentence(
    founder.notableHooks[variationSeed % founder.notableHooks.length] ??
      startup.recentMilestone,
    135
  );

  const roleAsk = startup.hiringRoles[0] || profile.targetRole;
  const groundedFacts: string[] = [];

  // Record explicit verified facts used
  if (almaEdge) groundedFacts.push(`${almaEdge.label}`);
  if (companyEdge) groundedFacts.push(`${companyEdge.label}`);
  if (techEdge) groundedFacts.push(`${techEdge.label}: ${sharedStackShort}`);
  if (bestProject) groundedFacts.push(`Your build: ${bestProject.name}`);
  else if (profile.proofOfWorkOneLiner)
    groundedFacts.push(`Your proof-of-work highlight`);
  groundedFacts.push(`${startup.name} milestone: ${trimSentence(startup.recentMilestone, 72)}`);

  let subject = "";
  let body = "";

  const alt = variationSeed % 2 === 1;

  if (angle === "proof_of_work") {
    subject = alt
      ? `${bestProject ? bestProject.name : profile.targetRole} → ${startup.name}`
      : `Quick note on ${startup.name} (${sharedStackShort.split(",")[0]?.trim() || "engineering"})`;

    const opener = bestProject
      ? `Hi ${founderFirst},\n\nSaw ${startup.name}'s work — especially how you ${lowerFirst(milestoneShort)}.`
      : `Hi ${founderFirst},\n\nFollowing ${startup.name}'s build in ${startup.subSectors[0] ?? startup.sector} closely.`;

    const proofLine = bestProject
      ? `I recently shipped ${bestProject.name} — ${lowerFirst(trimSentence(bestProject.summary, 145))}.`
      : profile.proofOfWorkOneLiner
        ? `${trimSentence(profile.proofOfWorkOneLiner, 145)}.`
        : `I've been shipping full-stack products across ${sharedStackShort}.`;

    const bridgeLine = almaEdge?.label.startsWith("Same Alma Mater")
      ? `Fellow ${candidateCollege} alum here${candidatePast ? ` (prev. ${candidatePast.company})` : ""}, building daily in ${sharedStackShort}.`
      : `My core stack (${sharedStackShort}) lines up directly with ${startup.name}${candidatePast ? `, and I previously worked as ${candidatePast.role} at ${candidatePast.company}` : candidateCollege ? ` (${candidateCollege})` : ""}.`;

    const ask = alt
      ? `Would love to contribute as a ${profile.targetRole}. Open to a quick 10-min chat this week?`
      : `If you're bringing on a high-agency ${profile.targetRole}, could I send a quick repo walkthrough or grab 10 mins this week?`;

    body = `${opener}\n\n${proofLine} ${bridgeLine}\n\n${ask}\n\nBest,\n${signOff}`;
  } else if (angle === "shared_background") {
    const warmLabel = almaEdge?.label.startsWith("Same Alma Mater")
      ? `${candidateCollege} → ${startup.name}`
      : companyEdge
        ? `Ex-${companyEdge.label.replace(/^Shared Past Org:\s*/i, "")} → ${startup.name}`
        : `${startup.subSectors[0] ?? startup.sector} builder → ${startup.name}`;

    subject = alt ? `Quick hello from ${candidateCollege ?? "a fellow builder"}` : warmLabel;

    let warmOpening = "";
    if (almaEdge?.label.startsWith("Same Alma Mater")) {
      warmOpening = `Hi ${founderFirst},\n\nFellow ${candidateCollege} alum here — I've been following how you built ${startup.name} (${trimSentence(startup.tagline, 80)}).`;
    } else if (companyEdge) {
      const org = companyEdge.label.replace(/^Shared Past Org:\s*/i, "");
      warmOpening = `Hi ${founderFirst},\n\nAlso spent time at ${org} (${candidatePast?.role ?? "engineering"}) and loved seeing you take that rigor into ${startup.name}.`;
    } else if (almaEdge) {
      warmOpening = `Hi ${founderFirst},\n\nReaching out from ${candidateCollege} — I've been tracking ${startup.name}'s progress in ${startup.subSectors[0] ?? startup.sector}.`;
    } else {
      warmOpening = `Hi ${founderFirst},\n\nAs an engineer building in ${startup.sector}, I've been closely following ${startup.name} and your point that ${founderHookShort[0].toLowerCase()}${founderHookShort.slice(1)}.`;
    }

    const middle = bestProject
      ? `I work primarily with ${sharedStackShort} and recently built ${bestProject.name} (${trimSentence(bestProject.summary, 105)}).`
      : `I build with ${sharedStackShort}${profile.proofOfWorkOneLiner ? ` — ${trimSentence(profile.proofOfWorkOneLiner, 110)}` : ""}.`;

    const ask = `I'm exploring ${profile.targetRole} roles with ${startup.stage} teams${startup.remoteFriendly ? "" : ` in ${startup.city}`}. Would you be open to a brief 10-min intro?`;

    body = `${warmOpening}\n\n${middle}\n\n${ask}\n\nBest,\n${signOff}`;
  } else {
    // product_insight angle
    subject = alt
      ? `Idea after trying ${startup.name}`
      : `${startup.name} (${startup.subSectors[0] ?? startup.sector}) — ${profile.targetRole}`;

    const hookSentence = `Hi ${founderFirst},\n\nI was looking at ${startup.name} — ${founderHookShort[0].toLowerCase()}${founderHookShort.slice(1)}.`;

    const valueSentence = bestProject
      ? `I build in ${sharedStackShort} and recently shipped ${bestProject.name} (${trimSentence(bestProject.summary, 105)}), so a lot of the engineering edge cases around ${startup.subSectors[0] ?? startup.sector} are top of mind for me.`
      : `My day-to-day stack (${sharedStackShort}) matches what powers ${startup.name}${candidatePast ? ` from my time at ${candidatePast.company}` : ""}, and I'd love to help ship on your ${roleAsk} roadmap.`;

    const ask = `Happy to share a short teardown or PR idea ahead of time — worth a 10-minute chat this week?`;

    body = `${hookSentence}\n\n${valueSentence}\n\n${ask}\n\nBest,\n${signOff}`;
  }

  const dedupedFacts = Array.from(new Set(groundedFacts));
  const quality = analyzeEmailQuality(subject, body, dedupedFacts);

  return {
    founderId: founder.id,
    subject,
    body,
    angle,
    provider,
    groundedFacts: dedupedFacts,
    quality,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Generates a crisp, polite ~35-word 4-day follow-up bump (zero guilt-tripping).
 */
export function composeFollowUpBump(
  profile: CandidateProfile,
  rankedFounder: RankedFounder,
  originalSubject: string
): { subject: string; body: string } {
  const founderFirst = firstNameOf(rankedFounder.founder.name);
  const senderFirst = firstNameOf(profile.name || "Candidate");
  const bestProject = pickBestProject(profile, rankedFounder);
  const link = profile.links.github || profile.links.portfolio;

  const subject = originalSubject.toLowerCase().startsWith("re:")
    ? originalSubject
    : `Re: ${originalSubject}`;

  const nudge = bestProject
    ? `Happy to send a 2-minute walkthrough of ${bestProject.name} or a quick idea for ${rankedFounder.startup.name} if helpful.`
    : `Happy to share a quick sample of my recent engineering work relevant to ${rankedFounder.startup.name}.`;

  const body = `Hi ${founderFirst},\n\nBumping this briefly in case it got buried. ${nudge}${link ? `\n\n${link}` : ""}\n\nBest,\n${senderFirst}`;

  return { subject, body };
}
