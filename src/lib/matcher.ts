import type {
  CandidateProfile,
  CommonalityEdge,
  Founder,
  RankedFounder,
  ScoreBreakdown,
  Startup,
} from "./schemas";
import type { FounderWithStartup } from "./data";
import {
  buildSemanticIndex,
  computeSemanticSimilarity,
  type SemanticCorpusIndex,
} from "./semantic";

/* ============================================================================
 * Normalization Helpers
 * ========================================================================== */

function norm(value: string): string {
  return value.trim().toLowerCase();
}

function getInstitutionTier(institution: string): string | null {
  const lower = norm(institution);
  if (/\biit\b|indian institute of technology/.test(lower)) return "IIT";
  if (/\bnit\b|mnnit|national institute of technology/.test(lower)) return "NIT";
  if (/\biiit\b/.test(lower)) return "IIIT";
  if (/\bbits\b|birla institute/.test(lower)) return "BITS";
  if (/\biim\b/.test(lower)) return "IIM";
  return null;
}

function normalizeCollegeKey(institution: string): string {
  return norm(institution)
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function collegesExactMatch(a: string, b: string): boolean {
  const ka = normalizeCollegeKey(a);
  const kb = normalizeCollegeKey(b);
  if (!ka || !kb) return false;
  return ka === kb || ka.includes(kb) || kb.includes(ka);
}

function normalizeCompanyKey(company: string): string {
  return norm(company)
    .replace(/\(.*?\)/g, "")
    .replace(/\b(inc|ltd|pvt|private|limited|solutions|technologies|india)\b/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SKILL_ALIASES: Record<string, string> = {
  "next.js": "nextjs",
  nextjs: "nextjs",
  "react.js": "react",
  react: "react",
  "node.js": "nodejs",
  nodejs: "nodejs",
  "tailwind css": "tailwind",
  tailwind: "tailwind",
  postgresql: "postgres",
  postgres: "postgres",
  typescript: "typescript",
  ts: "typescript",
  javascript: "javascript",
  python: "python",
  golang: "go",
  go: "go",
  kubernetes: "kubernetes",
  k8s: "kubernetes",
  "linux ebpf": "ebpf",
  ebpf: "ebpf",
  "mcp & tool calling": "mcp",
  mcp: "mcp",
  "ai agents": "ai agents",
  llms: "llms",
  "voice ai": "voice ai",
  "open source": "open source",
  "payments & upi": "payments",
  "upi autopay": "payments",
};

function skillKey(s: string): string {
  const k = norm(s);
  return SKILL_ALIASES[k] ?? k;
}

/* ============================================================================
 * Corpus Index Builder (Memoized per founder list)
 * ========================================================================== */

let cachedIndexKey = "";
let cachedSemanticIndex: SemanticCorpusIndex | null = null;

function buildFounderDocumentText(founder: Founder, startup: Startup): string {
  return [
    founder.name,
    founder.role,
    founder.bio,
    ...founder.skills,
    ...founder.domains,
    ...founder.interests,
    ...founder.notableHooks,
    ...founder.education.map((e) => `${e.institution} ${e.field ?? ""}`),
    ...founder.pastCompanies.map((c) => `${c.company} ${c.role}`),
    startup.name,
    startup.tagline,
    startup.description,
    startup.sector,
    ...startup.subSectors,
    ...startup.techStack,
    ...startup.hiringRoles,
    startup.recentMilestone,
    startup.whyWorkHere,
  ].join(" ");
}

function buildCandidateDocumentText(profile: CandidateProfile): string {
  return [
    profile.targetRole,
    profile.headline,
    profile.proofOfWorkOneLiner,
    ...profile.skills,
    ...profile.skills, // emphasize core skills
    ...profile.interests,
    ...profile.interests,
    ...profile.education.map((e) => `${e.institution} ${e.field ?? ""}`),
    ...profile.pastCompanies.map(
      (c) => `${c.company} ${c.role} ${c.highlights.join(" ")}`
    ),
    ...profile.projects.map(
      (p) => `${p.name} ${p.summary} ${p.tech.join(" ")}`
    ),
  ].join(" ");
}

function getSemanticIndex(items: FounderWithStartup[]): SemanticCorpusIndex {
  const key = `${items.length}:${items[0]?.founder.id ?? ""}:${items[items.length - 1]?.founder.id ?? ""}`;
  if (cachedSemanticIndex && cachedIndexKey === key) {
    return cachedSemanticIndex;
  }
  cachedSemanticIndex = buildSemanticIndex(
    items.map(({ founder, startup }) => ({
      id: founder.id,
      text: buildFounderDocumentText(founder, startup),
    }))
  );
  cachedIndexKey = key;
  return cachedSemanticIndex;
}

/* ============================================================================
 * Per-Founder Explainable Hybrid Scorer
 * ========================================================================== */

function scoreSingleFounder(
  profile: CandidateProfile,
  founder: Founder,
  startup: Startup,
  candidateDocText: string,
  semanticIndex: SemanticCorpusIndex
): RankedFounder {
  const commonalities: CommonalityEdge[] = [];

  // --------------------------------------------------------------------------
  // 1. Semantic Alignment (0–30 pts)
  // --------------------------------------------------------------------------
  const { cosine, topSharedTerms } = computeSemanticSimilarity(
    candidateDocText,
    founder.id,
    semanticIndex
  );
  // Rescale realistic TF-IDF cosine range [0.02 .. 0.42] onto [4 .. 30] smoothly
  const semanticScore = Math.min(
    30,
    Math.max(2, Math.round(Math.pow(Math.min(1, cosine / 0.36), 0.72) * 30))
  );

  // --------------------------------------------------------------------------
  // 2. Tech Stack & Role Fit (0–25 pts)
  // --------------------------------------------------------------------------
  const candidateSkillsAll = Array.from(
    new Set([
      ...profile.skills,
      ...profile.projects.flatMap((p) => p.tech),
    ])
  );
  const candidateSkillMap = new Map(
    candidateSkillsAll.map((s) => [skillKey(s), s])
  );

  const founderAndStartupStack = Array.from(
    new Set([...startup.techStack, ...founder.skills])
  );
  const matchedSkills: string[] = [];
  const seenSkillKeys = new Set<string>();
  for (const s of founderAndStartupStack) {
    const k = skillKey(s);
    if (candidateSkillMap.has(k) && !seenSkillKeys.has(k)) {
      seenSkillKeys.add(k);
      matchedSkills.push(s);
    }
  }

  const stackRatio =
    startup.techStack.length > 0
      ? matchedSkills.length / Math.min(5, startup.techStack.length)
      : 0;
  let techAndRoleScore = Math.min(19, Math.round(stackRatio * 19));

  // Role alignment (+0 to +6 pts)
  const targetRoleLower = norm(profile.targetRole);
  const roleTokens = targetRoleLower
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !["intern", "founding", "engineer", "and"].includes(w));
  const hiringText = startup.hiringRoles.join(" ").toLowerCase();
  const matchedRoleTitle = startup.hiringRoles.find((r) => {
    const rl = r.toLowerCase();
    if (targetRoleLower.includes("full-stack") || targetRoleLower.includes("fullstack")) {
      if (rl.includes("full-stack") || rl.includes("fullstack") || rl.includes("product engineer")) {
        return true;
      }
    }
    if (targetRoleLower.includes("backend") || targetRoleLower.includes("systems")) {
      if (rl.includes("backend") || rl.includes("systems") || rl.includes("platform") || rl.includes("infra")) {
        return true;
      }
    }
    if (targetRoleLower.includes("ai") || targetRoleLower.includes("ml")) {
      if (rl.includes("ai") || rl.includes("ml") || rl.includes("agent")) {
        return true;
      }
    }
    return roleTokens.some((tok) => rl.includes(tok));
  });

  if (matchedRoleTitle) {
    techAndRoleScore = Math.min(25, techAndRoleScore + 6);
  } else if (
    hiringText.includes("full-stack") &&
    (targetRoleLower.includes("full") || targetRoleLower.includes("intern"))
  ) {
    techAndRoleScore = Math.min(25, techAndRoleScore + 4);
  }

  if (matchedSkills.length > 0) {
    const topShown = matchedSkills.slice(0, 4).join(", ");
    commonalities.push({
      id: `${founder.id}:tech`,
      category: "tech_stack",
      label:
        matchedSkills.length >= 2
          ? `Shared Stack (${matchedSkills.length})`
          : `Stack: ${matchedSkills[0]}`,
      candidateFact: `You build with ${topShown}`,
      founderFact: `${startup.name} runs on ${startup.techStack.slice(0, 5).join(", ")}`,
      weight: Math.min(95, 45 + matchedSkills.length * 12),
      emailHook: `I build daily with ${topShown} — closely aligned with ${startup.name}'s stack.`,
    });
  }

  // --------------------------------------------------------------------------
  // 3. Domain & Thesis Overlap (0–20 pts)
  // --------------------------------------------------------------------------
  const candidateInterestsLower = profile.interests.map(norm);
  const startupDomains = [
    startup.sector,
    ...startup.subSectors,
    ...founder.domains,
  ];

  let domainScore = 0;
  const matchedDomains: string[] = [];

  if (candidateInterestsLower.includes(norm(startup.sector))) {
    domainScore += 14;
    matchedDomains.push(startup.sector);
  }

  for (const d of [...startup.subSectors, ...founder.domains]) {
    const dl = norm(d);
    const matchesInterest = candidateInterestsLower.some(
      (ci) =>
        dl.includes(ci) ||
        ci.includes(dl) ||
        (ci.includes("ai") && dl.includes("ai")) ||
        (ci.includes("fintech") && (dl.includes("payment") || dl.includes("banking") || dl.includes("fintech"))) ||
        (ci.includes("dev") && (dl.includes("open source") || dl.includes("observability") || dl.includes("testing") || dl.includes("api"))) ||
        (ci.includes("career") && (dl.includes("hiring") || dl.includes("recruit") || dl.includes("outreach")))
    );
    if (matchesInterest && !matchedDomains.includes(d)) {
      matchedDomains.push(d);
      domainScore += 3;
    }
  }
  domainScore = Math.min(20, domainScore);

  if (matchedDomains.length > 0) {
    commonalities.push({
      id: `${founder.id}:domain`,
      category: "domain",
      label: `Domain: ${matchedDomains[0]}`,
      candidateFact: `Your stated focus on ${profile.interests.slice(0, 3).join(", ")}`,
      founderFact: `${founder.name} leads ${startup.name} in ${startupDomains.slice(0, 3).join(" · ")}`,
      weight: Math.min(90, 50 + domainScore * 2),
      emailHook: `I've been following ${startup.name}'s work in ${startup.subSectors[0] ?? startup.sector} closely.`,
    });
  }

  // --------------------------------------------------------------------------
  // 4. Shared Background / Network (0–15 pts)
  // --------------------------------------------------------------------------
  let networkScore = 0;

  // 4a. Education / Alumni Check
  let exactCollegeFound: { cand: string; fnd: string } | null = null;
  let sharedTierFound: { tier: string; cand: string; fnd: string } | null = null;

  for (const ce of profile.education) {
    for (const fe of founder.education) {
      if (collegesExactMatch(ce.institution, fe.institution)) {
        exactCollegeFound = { cand: ce.institution, fnd: fe.institution };
        break;
      }
      const ct = getInstitutionTier(ce.institution);
      const ft = getInstitutionTier(fe.institution);
      if (ct && ft && ct === ft && !sharedTierFound) {
        sharedTierFound = { tier: ct, cand: ce.institution, fnd: fe.institution };
      }
    }
    if (exactCollegeFound) break;
  }

  if (exactCollegeFound) {
    networkScore += 11;
    commonalities.push({
      id: `${founder.id}:alma-mater`,
      category: "alma_mater",
      label: `Same Alma Mater: ${exactCollegeFound.fnd}`,
      candidateFact: `Studied at ${exactCollegeFound.cand}`,
      founderFact: `${founder.name} is an alumnus of ${exactCollegeFound.fnd}`,
      weight: 98,
      emailHook: `Fellow ${exactCollegeFound.fnd} alum here — loved seeing what you've built at ${startup.name}.`,
    });
  } else if (sharedTierFound) {
    networkScore += 4;
    commonalities.push({
      id: `${founder.id}:college-ecosystem`,
      category: "alma_mater",
      label: `Shared ${sharedTierFound.tier} Ecosystem`,
      candidateFact: `${sharedTierFound.cand}`,
      founderFact: `${founder.name} (${sharedTierFound.fnd})`,
      weight: 55,
      emailHook: `Reaching out from ${sharedTierFound.cand} — I've been following ${startup.name}'s trajectory closely.`,
    });
  }

  // 4b. Past Company Check
  const companyOverlap = profile.pastCompanies.find((cp) =>
    founder.pastCompanies.some((fp) => {
      const ck = normalizeCompanyKey(cp.company);
      const fk = normalizeCompanyKey(fp.company);
      return ck.length >= 3 && fk.length >= 3 && (ck === fk || ck.includes(fk) || fk.includes(ck));
    })
  );

  if (companyOverlap) {
    networkScore += 9;
    commonalities.push({
      id: `${founder.id}:past-company`,
      category: "past_company",
      label: `Shared Past Org: ${companyOverlap.company}`,
      candidateFact: `${companyOverlap.role} at ${companyOverlap.company}`,
      founderFact: `${founder.name} previously worked at ${companyOverlap.company}`,
      weight: 94,
      emailHook: `I also spent time at ${companyOverlap.company} (${companyOverlap.role}) and admire how you took that rigor into ${startup.name}.`,
    });
  }

  // 4c. Open-Source / Builder Ethos Check
  const candidateIsOss =
    candidateSkillsAll.some((s) => skillKey(s) === "open source") ||
    profile.projects.some((p) => /open[\s-]*source|github\s*stars/i.test(p.summary));
  const startupIsOss =
    startup.subSectors.some((s) => /open[\s-]*source/i.test(s)) ||
    founder.skills.some((s) => /open[\s-]*source/i.test(s)) ||
    Boolean(founder.links.github);

  if (candidateIsOss && startupIsOss) {
    networkScore += 4;
    commonalities.push({
      id: `${founder.id}:oss`,
      category: "proof_of_work",
      label: "Shared Open-Source DNA",
      candidateFact: "Active open-source builder with public GitHub work",
      founderFact: `${startup.name} builds in the open on GitHub`,
      weight: 68,
      emailHook: `As someone who ships open-source developer tooling, I really respect how ${startup.name} builds in public.`,
    });
  }

  networkScore = Math.min(15, networkScore);

  // --------------------------------------------------------------------------
  // 5. Stage & Location Preference Fit (0–10 pts)
  // --------------------------------------------------------------------------
  let stageLocationScore = 0;
  const stageMatches =
    profile.preferredStages.length === 0 ||
    profile.preferredStages.includes(startup.stage);
  const cityMatches =
    profile.preferredCities.length === 0 ||
    profile.preferredCities.some((c) =>
      norm(startup.city).includes(norm(c))
    ) ||
    (profile.openToRemote && startup.remoteFriendly);

  if (stageMatches) stageLocationScore += 5;
  if (cityMatches) stageLocationScore += 5;

  if (stageMatches && cityMatches) {
    commonalities.push({
      id: `${founder.id}:stage-city`,
      category: "stage_location",
      label: `${startup.stage} · ${startup.city}`,
      candidateFact: `Targeting ${profile.preferredStages.slice(0, 3).join("/")} roles${profile.openToRemote ? " (remote-friendly)" : ""}`,
      founderFact: `${startup.name} is ${startup.stage} in ${startup.city}${startup.remoteFriendly ? " (Remote-friendly)" : ""}`,
      weight: 42,
      emailHook: `Looking for a high-ownership ${startup.stage} team${startup.remoteFriendly ? "" : ` in ${startup.city}`}.`,
    });
  }

  // --------------------------------------------------------------------------
  // 6. Best-Matching Proof-of-Work Project Hook (for Email Grounding!)
  // --------------------------------------------------------------------------
  if (profile.projects.length > 0) {
    const startupKeywords = new Set(
      [
        ...startup.techStack,
        ...startup.subSectors,
        startup.sector,
        ...founder.skills,
        ...founder.domains,
      ].map(skillKey)
    );

    let bestProj = profile.projects[0];
    let bestOverlap = -1;
    for (const proj of profile.projects) {
      const overlap = proj.tech.filter((t) =>
        startupKeywords.has(skillKey(t))
      ).length;
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestProj = proj;
      }
    }

    if (bestOverlap > 0) {
      commonalities.push({
        id: `${founder.id}:project-hook`,
        category: "proof_of_work",
        label: `Relevant Build: ${bestProj.name}`,
        candidateFact: `${bestProj.name} — ${bestProj.summary.slice(0, 120)}`,
        founderFact: `Directly relates to ${startup.name}'s ${startup.subSectors[0] ?? startup.sector} focus`,
        weight: 86,
        emailHook: `Recently I built ${bestProj.name} (${bestProj.summary.slice(0, 115)}), which gave me firsthand appreciation for what ${startup.name} is solving.`,
      });
    }
  }

  // Fallback semantic edge if very sparse CV
  if (commonalities.length === 0 && topSharedTerms.length > 0) {
    commonalities.push({
      id: `${founder.id}:semantic`,
      category: "semantic",
      label: `Topic Match: ${topSharedTerms.slice(0, 2).join(", ")}`,
      candidateFact: `Profile mentions ${topSharedTerms.slice(0, 3).join(", ")}`,
      founderFact: `${startup.name} focuses on ${startup.tagline}`,
      weight: 40,
      emailHook: `I've been building around ${topSharedTerms.slice(0, 2).join(" and ")} and came across ${startup.name}.`,
    });
  }

  // Sort commonalities by highest signal weight first
  commonalities.sort((a, b) => b.weight - a.weight);

  const breakdown: ScoreBreakdown = {
    semantic: semanticScore,
    techAndRole: techAndRoleScore,
    domain: domainScore,
    network: networkScore,
    stageLocation: stageLocationScore,
  };

  const totalScore = Math.min(
    99,
    Math.max(
      12,
      breakdown.semantic +
        breakdown.techAndRole +
        breakdown.domain +
        breakdown.network +
        breakdown.stageLocation
    )
  );

  // Build crisp 1-sentence human explanation ("Why relevant")
  const reasons: string[] = [];
  if (exactCollegeFound) {
    reasons.push(`shared ${exactCollegeFound.fnd} alumni tie`);
  }
  if (companyOverlap) {
    reasons.push(`shared ${companyOverlap.company} background`);
  }
  if (matchedSkills.length > 0) {
    reasons.push(
      `stack overlap on ${matchedSkills.slice(0, 3).join(", ")}`
    );
  }
  if (matchedDomains.length > 0) {
    reasons.push(`${matchedDomains[0]} thesis fit`);
  }
  if (matchedRoleTitle) {
    reasons.push(`hiring for ${matchedRoleTitle}`);
  }

  const relevanceSummary =
    reasons.length > 0
      ? `Strong match via ${reasons.slice(0, 3).join(" + ")}.`
      : `Aligned with ${startup.sector} (${startup.stage}) in ${startup.city}.`;

  return {
    founder,
    startup,
    totalScore,
    breakdown,
    commonalities,
    relevanceSummary,
  };
}

/* ============================================================================
 * Public Ranking Entry Point
 * ========================================================================== */

export function rankFoundersForCandidate(
  profile: CandidateProfile,
  items: FounderWithStartup[]
): RankedFounder[] {
  const semanticIndex = getSemanticIndex(items);
  const candidateDocText = buildCandidateDocumentText(profile);

  return items
    .map(({ founder, startup }) =>
      scoreSingleFounder(
        profile,
        founder,
        startup,
        candidateDocText,
        semanticIndex
      )
    )
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return (
        b.founder.emailDiscovery.confidenceScore -
        a.founder.emailDiscovery.confidenceScore
      );
    });
}
