import type {
  CandidateEducation,
  CandidateExperience,
  CandidateProfile,
  CandidateProject,
} from "./schemas";

export interface CvExtractionStats {
  rawCharCount: number;
  lineCount: number;
  sectionsDetected: string[];
  extractedFactCount: number;
}

export interface CvExtractionResult {
  profile: CandidateProfile;
  stats: CvExtractionStats;
}

/* ============================================================================
 * Curated Taxonomies (Indian Institutions, Tech/Product Skills, Domains, Cos)
 * ========================================================================== */

const INDIAN_INSTITUTIONS: { canonical: string; patterns: RegExp[] }[] = [
  { canonical: "IIT Bombay", patterns: [/\biit\s*bombay\b/i, /\bindian institute of technology[\s,]*bombay\b/i, /\biitb\b/i] },
  { canonical: "IIT Delhi", patterns: [/\biit\s*delhi\b/i, /\bindian institute of technology[\s,]*delhi\b/i, /\biitd\b/i] },
  { canonical: "IIT Madras", patterns: [/\biit\s*madras\b/i, /\bindian institute of technology[\s,]*madras\b/i, /\biitm\b/i] },
  { canonical: "IIT Kanpur", patterns: [/\biit\s*kanpur\b/i, /\bindian institute of technology[\s,]*kanpur\b/i, /\biitk\b/i] },
  { canonical: "IIT Kharagpur", patterns: [/\biit\s*kharagpur\b/i, /\bindian institute of technology[\s,]*kharagpur\b/i, /\biitkgp\b/i] },
  { canonical: "IIT Roorkee", patterns: [/\biit\s*roorkee\b/i, /\bindian institute of technology[\s,]*roorkee\b/i, /\biitr\b/i] },
  { canonical: "IIT Guwahati", patterns: [/\biit\s*guwahati\b/i, /\bindian institute of technology[\s,]*guwahati\b/i, /\biitg\b/i] },
  { canonical: "IIT Hyderabad", patterns: [/\biit\s*hyderabad\b/i, /\bindian institute of technology[\s,]*hyderabad\b/i] },
  { canonical: "IIT Jodhpur", patterns: [/\biit\s*jodhpur\b/i, /\bindian institute of technology[\s,]*jodhpur\b/i] },
  { canonical: "IIT BHU (Varanasi)", patterns: [/\biit[\s(-]*bhu\b/i, /\bindian institute of technology[\s,]*varanasi\b/i] },
  { canonical: "IIT Dhanbad (ISM)", patterns: [/\biit[\s(-]*ism\b/i, /\biit\s*dhanbad\b/i] },
  { canonical: "IIT Indore", patterns: [/\biit\s*indore\b/i] },
  { canonical: "NIT Surathkal (NITK)", patterns: [/\bnit\s*surathkal\b/i, /\bnitk\b/i, /\bnational institute of technology[\s,]*karnataka\b/i] },
  { canonical: "NIT Trichy", patterns: [/\bnit\s*trichy\b/i, /\bnit\s*tiruchirappalli\b/i, /\bnitt\b/i] },
  { canonical: "NIT Warangal", patterns: [/\bnit\s*warangal\b/i, /\bnitw\b/i] },
  { canonical: "MNNIT Allahabad (NIT Allahabad)", patterns: [/\bmnnit\b/i, /\bnit\s*allahabad\b/i, /\bmotilal nehru national institute\b/i] },
  { canonical: "NIT Calicut", patterns: [/\bnit\s*calicut\b/i, /\bnitc\b/i] },
  { canonical: "NIT Rourkela", patterns: [/\bnit\s*rourkela\b/i, /\bnitr\b/i] },
  { canonical: "IIIT Hyderabad", patterns: [/\biiit[\s-]*hyderabad\b/i, /\biiith\b/i] },
  { canonical: "IIIT Allahabad", patterns: [/\biiit[\s-]*allahabad\b/i, /\biiita\b/i] },
  { canonical: "IIIT Delhi", patterns: [/\biiit[\s-]*delhi\b/i, /\biiitd\b/i] },
  { canonical: "IIIT Bangalore", patterns: [/\biiit[\s-]*bangalore\b/i, /\biiitb\b/i] },
  { canonical: "BITS Pilani", patterns: [/\bbits\s*pilani\b/i, /\bbirla institute of technology and science\b/i] },
  { canonical: "Delhi Technological University (DTU)", patterns: [/\bdelhi technological university\b/i, /\bdtu\b/i] },
  { canonical: "NSUT Delhi", patterns: [/\bnsut\b/i, /\bnsit\b/i, /\bnetaji subhas university of technology\b/i] },
  { canonical: "VIT Vellore", patterns: [/\bvit\s*vellore\b/i, /\bvellore institute of technology\b/i] },
  { canonical: "SRM Institute of Science & Technology", patterns: [/\bsrm\s*(institute|university)\b/i] },
  { canonical: "Manipal Institute of Technology", patterns: [/\bmanipal institute of technology\b/i, /\bmanipal university\b/i] },
  { canonical: "Pune Institute of Computer Technology (PICT)", patterns: [/\bpune institute of computer technology\b/i, /\bpict\b/i] },
  { canonical: "COEP Technological University", patterns: [/\bcoep\b/i, /\bcollege of engineering[\s,]*pune\b/i] },
  { canonical: "Savitribai Phule Pune University", patterns: [/\bsavitribai phule pune university\b/i, /\bsppu\b/i] },
  { canonical: "PES University", patterns: [/\bpes university\b/i, /\bpesit\b/i] },
  { canonical: "RV College of Engineering (RVCE)", patterns: [/\brvce\b/i, /\br\.?\s*v\.?\s*college of engineering\b/i] },
  { canonical: "Jadavpur University", patterns: [/\bjadavpur university\b/i] },
  { canonical: "Anna University", patterns: [/\banna university\b/i] },
  { canonical: "University of Delhi", patterns: [/\buniversity of delhi\b/i, /\bdelhi university\b/i] },
  { canonical: "GGSIPU (IP University)", patterns: [/\bggsipu\b/i, /\bguru gobind singh indraprastha\b/i] },
  { canonical: "Visvesvaraya Technological University (VTU)", patterns: [/\bvisvesvaraya technological university\b/i] },
  { canonical: "Nanyang Technological University (NTU)", patterns: [/\bnanyang technological university\b/i] },
  { canonical: "Carnegie Mellon University", patterns: [/\bcarnegie mellon\b/i] },
  { canonical: "Stanford University", patterns: [/\bstanford\b/i] },
  { canonical: "Columbia University", patterns: [/\bcolumbia university\b/i] },
  { canonical: "MIT", patterns: [/\bmassachusetts institute of technology\b/i] },
];

interface SkillRule {
  canonical: string;
  pattern: RegExp;
}

const SKILL_RULES: SkillRule[] = [
  // Languages
  { canonical: "TypeScript", pattern: /\btypescript\b/i },
  { canonical: "JavaScript", pattern: /\bjavascript\b|\becmascript\b/i },
  { canonical: "Python", pattern: /\bpython\b/i },
  { canonical: "Go", pattern: /\bgolang\b|(?:^|[\s,|•·/(-])Go(?:[\s,|•·/)-]|$)/m },
  { canonical: "Rust", pattern: /\brust\b|\brustlang\b/i },
  { canonical: "Java", pattern: /\bjava\b(?!script)/i },
  { canonical: "C++", pattern: /\bc\+\+\b|\bcpp\b/i },
  { canonical: "Kotlin", pattern: /\bkotlin\b/i },
  { canonical: "Swift", pattern: /\bswift\b/i },
  { canonical: "SQL", pattern: /\bsql\b/i },
  // Frontend & Mobile
  { canonical: "Next.js", pattern: /\bnext\.?js\b/i },
  { canonical: "React", pattern: /\breact(?:\.js)?\b(?!\s*native)/i },
  { canonical: "React Native", pattern: /\breact\s*native\b/i },
  { canonical: "Vue", pattern: /\bvue(?:\.js)?\b|\bnuxt\b/i },
  { canonical: "Tailwind CSS", pattern: /\btailwind(?:\s*css)?\b/i },
  { canonical: "Design Systems", pattern: /\bdesign\s*systems?\b|\bfigma\b|\bshadcn\b|\bradix\b/i },
  { canonical: "Chrome Extensions", pattern: /\bchrome\s*extensions?\b|\bbrowser\s*extensions?\b/i },
  { canonical: "Electron", pattern: /\belectron(?:\.js)?\b/i },
  { canonical: "Tauri", pattern: /\btauri\b/i },
  { canonical: "WebSockets", pattern: /\bwebsockets?\b|\bsocket\.io\b/i },
  { canonical: "WebRTC", pattern: /\bwebrtc\b/i },
  { canonical: "WebCodecs", pattern: /\bwebcodecs\b|\bffmpeg\b/i },
  // Backend & APIs
  { canonical: "Node.js", pattern: /\bnode(?:\.js)?\b/i },
  { canonical: "Express", pattern: /\bexpress(?:\.js)?\b/i },
  { canonical: "NestJS", pattern: /\bnest\.?js\b/i },
  { canonical: "FastAPI", pattern: /\bfastapi\b/i },
  { canonical: "Django", pattern: /\bdjango\b/i },
  { canonical: "Spring Boot", pattern: /\bspring\s*boot\b/i },
  { canonical: "GraphQL", pattern: /\bgraphql\b/i },
  { canonical: "REST APIs", pattern: /\brest(?:ful)?\s*apis?\b/i },
  { canonical: "gRPC", pattern: /\bgrpc\b/i },
  // Data & Storage
  { canonical: "PostgreSQL", pattern: /\bpostgres(?:ql)?\b|\bsupabase\b|\bprisma\b|\bdrizzle\b/i },
  { canonical: "MongoDB", pattern: /\bmongodb\b|\bmongoose\b/i },
  { canonical: "Redis", pattern: /\bredis\b|\bupstash\b/i },
  { canonical: "ClickHouse", pattern: /\bclickhouse\b/i },
  { canonical: "Kafka", pattern: /\bkafka\b/i },
  { canonical: "Elasticsearch", pattern: /\belasticsearch\b|\bopensearch\b/i },
  { canonical: "Snowflake", pattern: /\bsnowflake\b|\bbigquery\b|\bdbt\b/i },
  { canonical: "Vector Search", pattern: /\bpgvector\b|\bpinecone\b|\bqdrant\b|\bweaviate\b|\bvector\s*(?:db|database|search)\b|\bfaiss\b/i },
  // Cloud, Infra & Systems
  { canonical: "Docker", pattern: /\bdocker\b/i },
  { canonical: "Kubernetes", pattern: /\bkubernetes\b|\bk8s\b/i },
  { canonical: "AWS", pattern: /\baws\b|\bamazon web services\b|\bec2\b|\bs3\b|\blambda\b/i },
  { canonical: "GCP", pattern: /\bgcp\b|\bgoogle cloud\b/i },
  { canonical: "Cloudflare Workers", pattern: /\bcloudflare(?:\s*workers)?\b/i },
  { canonical: "Linux eBPF", pattern: /\bebpf\b/i },
  { canonical: "OpenTelemetry", pattern: /\bopentelemetry\b|\botel\b/i },
  { canonical: "Prometheus", pattern: /\bprometheus\b|\bgrafana\b/i },
  { canonical: "Distributed Systems", pattern: /\bdistributed\s*systems?\b|\bmicroservices\b/i },
  { canonical: "CI/CD", pattern: /\bci\/cd\b|\bgithub\s*actions\b|\bterraform\b/i },
  // AI, ML & Agents
  { canonical: "LLMs", pattern: /\bllms?\b|\blarge language models?\b|\bopenai\b|\bclaude\b|\bgemini\b|\bollama\b/i },
  { canonical: "AI Agents", pattern: /\bai\s*agents?\b|\bagentic\b|\blanggraph\b|\blangchain\b|\bcrewai\b|\bautogen\b/i },
  { canonical: "MCP & Tool Calling", pattern: /\bmcp\b|\bmodel context protocol\b|\btool[\s-]*calling\b|\bfunction\s*calling\b/i },
  { canonical: "RAG", pattern: /\brag\b|\bretrieval[\s-]*augmented\b/i },
  { canonical: "PyTorch", pattern: /\bpytorch\b/i },
  { canonical: "Hugging Face", pattern: /\bhugging\s*face\b|\btransformers\b/i },
  { canonical: "Machine Learning", pattern: /\bmachine\s*learning\b|\bdeep\s*learning\b|\bscikit-learn\b/i },
  { canonical: "NLP", pattern: /\bnlp\b|\bnatural language processing\b/i },
  { canonical: "Voice AI", pattern: /\bwhisper\b|\btts\b|\basr\b|\bvoice\s*ai\b|\bspeech[\s-]*(?:to[\s-]*text|synthesis)\b/i },
  { canonical: "Diffusion Models", pattern: /\bdiffusion\b|\bstable\s*diffusion\b|\bcomfyui\b/i },
  { canonical: "CUDA", pattern: /\bcuda\b|\btensorrt\b|\bvllm\b/i },
  // Product, Growth & OSS
  { canonical: "Open Source", pattern: /\bopen[\s-]*source\b|\bgsoc\b|\bhacktoberfest\b|\bgithub\s*stars\b/i },
  { canonical: "Product Design", pattern: /\bproduct\s*design\b|\bui\/ux\b|\bux\s*design\b/i },
  { canonical: "Growth Engineering", pattern: /\bgrowth\s*engineering\b|\ba\/b\s*testing\b|\bseo\b|\bplg\b|\bconversion\s*funnel\b/i },
  { canonical: "Payments & UPI", pattern: /\bupi\b|\brazorpay\b|\bstripe\b|\bpayments?\b|\bfintech\b/i },
];

const DOMAIN_SIGNALS: { domain: string; pattern: RegExp }[] = [
  { domain: "AI & Agents", pattern: /\b(ai\s*agents?|agentic|llms?|langchain|langgraph|rag|mcp|prompt|openai|ollama|inference|evals?)\b/i },
  { domain: "Developer Tools", pattern: /\b(devtool|cli|sdk|api\s*gateway|open[\s-]*source|chrome\s*extension|testing|observability|ebpf|linter|compiler)\b/i },
  { domain: "Consumer AI", pattern: /\b(consumer|mobile\s*app|voice\s*ai|video|audio|creator|generative\s*media|recommendation|vernacular)\b/i },
  { domain: "Career & Hiring Tech", pattern: /\b(hiring|recruit|resume|cv\b|career|outreach|cold\s*email|mentorship|talent|job\s*board)\b/i },
  { domain: "Fintech & Infra", pattern: /\b(fintech|upi|payments?|banking|ledger|stripe|razorpay|kyc|insurtech|credit\s*card|trading)\b/i },
  { domain: "B2B SaaS", pattern: /\b(saas|b2b|crm|workflow\s*automation|multi-tenant|dashboard|analytics|compliance|onboarding)\b/i },
  { domain: "Data & Cloud Infra", pattern: /\b(kubernetes|kafka|clickhouse|data\s*pipeline|etl|elt|prometheus|opentelemetry|gpu|distributed\s*systems|sre)\b/i },
];

const KNOWN_TECH_COMPANIES = [
  "Google",
  "Microsoft",
  "Amazon",
  "Meta",
  "Flipkart",
  "Razorpay",
  "Swiggy",
  "Zomato",
  "PhonePe",
  "CRED",
  "Postman",
  "Freshworks",
  "BrowserStack",
  "Zoho",
  "Atlassian",
  "Adobe",
  "Uber",
  "Ola",
  "Rubrik",
  "Dunzo",
  "Zepto",
  "Groww",
  "PayU",
  "Juspay",
  "Setu",
  "InMobi",
  "Oracle",
  "Goldman Sachs",
  "Morgan Stanley",
  "JPMorgan",
  "Cisco",
  "Qualcomm",
  "NVIDIA",
  "Intel",
  "Cloudflare",
  "Stripe",
  "Salesforce",
  "ServiceNow",
  "Nutanix",
  "Commvault",
  "Bosch",
  "Pocket FM",
  "Meesho",
  "ShareChat",
  "Dream11",
  "Nykaa",
  "Lenskart",
  "Urban Company",
  "Unacademy",
  "PhysicsWallah",
  "Zerodha",
  "Paytm",
  "Sarvam AI",
  "Composio",
  "Appsmith",
  "ToolJet",
  "Atlan",
  "Sprinto",
  "Hevo Data",
  "Plum",
  "Jar",
  "Ultrahuman",
];

/* ============================================================================
 * Section Segmentation
 * ========================================================================== */

type SectionKey =
  | "header"
  | "education"
  | "experience"
  | "projects"
  | "skills"
  | "achievements"
  | "other";

const SECTION_HEADERS: { key: SectionKey; pattern: RegExp }[] = [
  { key: "education", pattern: /^(?:education|academic\s*background|academics|qualifications)\s*:?$/i },
  { key: "experience", pattern: /^(?:experience|work\s*experience|professional\s*experience|internships?|employment(?:\s*history)?|career)\s*:?$/i },
  { key: "projects", pattern: /^(?:projects?|selected\s*projects?|personal\s*projects?|open[\s-]*source(?:\s*projects?)?|proof\s*of\s*work|builds?)\s*:?$/i },
  { key: "skills", pattern: /^(?:skills?|technical\s*skills?|tech\s*stack|core\s*competencies|technologies|tools?\s*(?:&|and)\s*technologies)\s*:?$/i },
  { key: "achievements", pattern: /^(?:achievements?|awards?|honors?|certifications?|positions?\s*of\s*responsibility|extracurriculars?|publications?)\s*:?$/i },
];

function splitIntoSections(lines: string[]): Record<SectionKey, string[]> {
  const sections: Record<SectionKey, string[]> = {
    header: [],
    education: [],
    experience: [],
    projects: [],
    skills: [],
    achievements: [],
    other: [],
  };

  let current: SectionKey = "header";

  for (const rawLine of lines) {
    const cleaned = rawLine
      .replace(/^[•·\-–—*#\s]+/, "")
      .replace(/[:\-–—\s]+$/, "")
      .trim();

    if (!cleaned) continue;

    // Only treat short lines (<= 45 chars) as potential section headings
    if (cleaned.length <= 45) {
      const matched = SECTION_HEADERS.find((h) => h.pattern.test(cleaned));
      if (matched) {
        current = matched.key;
        continue;
      }
    }

    sections[current].push(rawLine.trim());
  }

  return sections;
}

/* ============================================================================
 * Field Extractors
 * ========================================================================== */

function extractName(headerLines: string[]): string {
  for (const line of headerLines.slice(0, 6)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (
      /@|https?:\/\/|linkedin\.com|github\.com|\+?\d{8,}|resume|curriculum vitae|\bcv\b/i.test(
        trimmed
      )
    ) {
      continue;
    }
    // Strip trailing title after pipe/dash if candidate wrote "Aarav Sharma | Full-Stack Engineer"
    const beforeSep = trimmed.split(/[|•·–—]/)[0]?.trim() ?? trimmed;
    const words = beforeSep.split(/\s+/).filter(Boolean);
    if (
      words.length >= 2 &&
      words.length <= 4 &&
      beforeSep.length <= 40 &&
      /^[A-Za-z.\s'-]+$/.test(beforeSep)
    ) {
      return beforeSep
        .split(/\s+/)
        .map((w) =>
          w === w.toUpperCase() && w.length > 2
            ? w[0] + w.slice(1).toLowerCase()
            : w
        )
        .join(" ");
    }
  }
  return "Candidate";
}

function extractLinks(rawText: string) {
  const githubMatch = rawText.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i
  );
  const linkedinMatch = rawText.match(
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i
  );
  const urls = rawText.match(/https?:\/\/[^\s)>,]+/gi) ?? [];
  const portfolio = urls.find(
    (u) => !/github\.com|linkedin\.com|mailto:|twitter\.com|x\.com/i.test(u)
  );

  const normalizeUrl = (u?: string) => {
    if (!u) return undefined;
    return /^https?:\/\//i.test(u) ? u : `https://${u}`;
  };

  return {
    github: normalizeUrl(githubMatch?.[0]),
    linkedin: normalizeUrl(linkedinMatch?.[0]),
    portfolio,
  };
}

function extractEducation(
  educationLines: string[],
  fullText: string
): CandidateEducation[] {
  const found: CandidateEducation[] = [];
  const seen = new Set<string>();
  const searchScope =
    educationLines.length > 0 ? educationLines.join("\n") : fullText;

  const degreeRegex =
    /\b(B\.?\s*Tech|B\.?\s*E\.?|M\.?\s*Tech|B\.?\s*S\.?|M\.?\s*S\.?|MBA|Dual\s*Degree|BCA|MCA|B\.?\s*Sc|Ph\.?D)\b/i;
  const fieldRegex =
    /\b(Computer\s*Science(?:\s*(?:&|and)\s*Engineering)?|CSE|Information\s*Technology|Electrical(?:\s*(?:&|and)\s*Electronics)?|Electronics(?:\s*(?:&|and)\s*Communication)?|ECE|AI\s*(?:&|and)\s*Data\s*Science|Data\s*Science|Mathematics\s*(?:&|and)\s*Computing|Mechanical\s*Engineering|Software\s*Engineering)\b/i;
  const yearRegex = /\b(201[5-9]|202[0-9])\b/g;

  for (const inst of INDIAN_INSTITUTIONS) {
    if (inst.patterns.some((p) => p.test(searchScope))) {
      if (seen.has(inst.canonical)) continue;
      seen.add(inst.canonical);

      // Pull nearby context line for degree/field/year
      const matchingLineIdx = educationLines.findIndex((l) =>
        inst.patterns.some((p) => p.test(l))
      );
      const contextBlock =
        matchingLineIdx >= 0
          ? educationLines
              .slice(Math.max(0, matchingLineIdx - 1), matchingLineIdx + 3)
              .join(" ")
          : searchScope;

      const degMatch = contextBlock.match(degreeRegex);
      const fieldMatch = contextBlock.match(fieldRegex);
      const years = Array.from(contextBlock.matchAll(yearRegex)).map(
        (m) => m[1]
      );
      const gradYear = years.length > 0 ? years[years.length - 1] : undefined;

      found.push({
        institution: inst.canonical,
        degree: degMatch?.[1]?.replace(/\s+/g, ""),
        field: fieldMatch?.[1],
        gradYear,
      });
    }
  }

  // Fallback for unlisted universities/colleges inside the Education section
  if (found.length === 0 && educationLines.length > 0) {
    for (const line of educationLines) {
      if (
        /(university|institute\s+of\s+technology|college\s+of\s+engineering|school\s+of\s+engineering)/i.test(
          line
        )
      ) {
        const cleanInst = line
          .replace(/^[•·\-–—*\s]+/, "")
          .split(/[|–—]/)[0]
          ?.trim();
        if (cleanInst && cleanInst.length >= 4 && cleanInst.length <= 80) {
          const block = educationLines.join(" ");
          const years = Array.from(block.matchAll(yearRegex)).map((m) => m[1]);
          found.push({
            institution: cleanInst,
            degree: block.match(degreeRegex)?.[1],
            field: block.match(fieldRegex)?.[1],
            gradYear: years[years.length - 1],
          });
          break;
        }
      }
    }
  }

  return found.slice(0, 3);
}

function extractExperience(
  experienceLines: string[],
  fullText: string
): CandidateExperience[] {
  const found: CandidateExperience[] = [];
  const seenCompanies = new Set<string>();

  const roleKeywords =
    /\b(intern|engineer|developer|founder|co-founder|architect|scientist|analyst|manager|lead|fellow|researcher|designer|sde|swe|mts|consultant)\b/i;

  // 1. Parse structured lines inside Experience section
  for (const raw of experienceLines) {
    const line = raw.replace(/^[•·\-–—*\s]+/, "").trim();
    if (!line || line.length > 110) continue;

    // Pattern A: "Software Engineering Intern @ Razorpay" or "Backend Intern at Composio"
    const atMatch = line.match(
      /^([^|–—@]{3,50})\s+(?:@|at)\s+([A-Z][A-Za-z0-9.&+\-\s]{1,35})/
    );
    if (atMatch && roleKeywords.test(atMatch[1])) {
      const role = atMatch[1].trim();
      const company = atMatch[2]
        .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4}).*$/i, "")
        .replace(/[,|–—]+$/, "")
        .trim();
      if (company.length >= 2 && !seenCompanies.has(company.toLowerCase())) {
        seenCompanies.add(company.toLowerCase());
        found.push({ company, role, highlights: [] });
        continue;
      }
    }

    // Pattern B: "Razorpay — Full-Stack Intern (May 2025 – Jul 2025)" or "Role | Company"
    const parts = line
      .split(/\s*(?:\||—|–|\s-\s)\s*/)
      .map((p) =>
        p
          .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Present|\d{4}).*$/i, "")
          .replace(/[(),]+$/, "")
          .trim()
      )
      .filter((p) => p.length >= 2);

    if (parts.length >= 2) {
      const [first, second] = parts;
      if (roleKeywords.test(first) && !roleKeywords.test(second) && second.length <= 36) {
        if (!seenCompanies.has(second.toLowerCase())) {
          seenCompanies.add(second.toLowerCase());
          found.push({ company: second, role: first, highlights: [] });
        }
      } else if (roleKeywords.test(second) && !roleKeywords.test(first) && first.length <= 36) {
        if (!seenCompanies.has(first.toLowerCase())) {
          seenCompanies.add(first.toLowerCase());
          found.push({ company: first, role: second, highlights: [] });
        }
      }
    }
  }

  // 2. Cross-check known tech companies mentioned in Experience section (or full text if none found)
  const companyScope =
    experienceLines.length > 0 ? experienceLines.join("\n") : fullText;
  for (const company of KNOWN_TECH_COMPANIES) {
    const regex = new RegExp(
      `\\b${company.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
      "i"
    );
    if (regex.test(companyScope) && !seenCompanies.has(company.toLowerCase())) {
      // Avoid matching "Google" when it only says "Google Cloud" or "Google Scholar"
      if (
        company === "Google" &&
        !/\bgoogle\b(?!\s*(?:cloud|scholar|analytics|maps|fonts|workspace|summer))/i.test(
          companyScope
        )
      ) {
        continue;
      }
      seenCompanies.add(company.toLowerCase());
      found.push({
        company,
        role: "Engineering / Product Experience",
        highlights: [],
      });
    }
  }

  return found.slice(0, 5);
}

function extractProjects(projectLines: string[]): CandidateProject[] {
  if (projectLines.length === 0) return [];
  const projects: CandidateProject[] = [];

  let current: CandidateProject | null = null;

  for (const raw of projectLines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    const isBullet = /^[•·\-–—*]/.test(trimmed);
    const cleaned = trimmed.replace(/^[•·\-–—*\s]+/, "").trim();
    const cleanedWithoutUrl = cleaned.replace(/https?:\/\/\S+/gi, "").trim();

    // Detect a project title line: non-bullet OR short title with separator/stack (excluding URL length)
    const looksLikeTitle =
      (!isBullet &&
        cleanedWithoutUrl.length >= 3 &&
        cleanedWithoutUrl.length <= 105) ||
      (cleanedWithoutUrl.includes("|") && cleanedWithoutUrl.length <= 115);

    if (looksLikeTitle && (!current || current.summary.length > 15)) {
      if (current && current.summary.length >= 5) {
        projects.push(current);
      }
      const [namePart, ...rest] = cleaned.split(/\s*[|—–]\s*/);
      const urlMatch = cleaned.match(/https?:\/\/[^\s)]+/i);
      const tech = SKILL_RULES.filter((r) => r.pattern.test(cleaned)).map(
        (r) => r.canonical
      );
      current = {
        name: namePart.replace(/https?:\/\/\S+/gi, "").trim().slice(0, 60),
        summary: rest
          .join(" — ")
          .replace(/https?:\/\/\S+/gi, "")
          .trim(),
        tech,
        url: urlMatch?.[0],
      };
    } else if (current) {
      const nextSummary = current.summary
        ? `${current.summary} ${cleaned}`
        : cleaned;
      current.summary = nextSummary.slice(0, 220);
      const moreTech = SKILL_RULES.filter((r) => r.pattern.test(cleaned)).map(
        (r) => r.canonical
      );
      current.tech = Array.from(new Set([...current.tech, ...moreTech]));
      if (!current.url) {
        current.url = cleaned.match(/https?:\/\/[^\s)]+/i)?.[0];
      }
    }
  }

  if (current && current.name) {
    if (!current.summary) {
      current.summary = `Built ${current.name}${
        current.tech.length ? ` using ${current.tech.slice(0, 3).join(", ")}` : ""
      }.`;
    }
    projects.push(current);
  }

  return projects.slice(0, 4);
}

function inferTargetRole(skills: string[], rawText: string): string {
  const lower = rawText.toLowerCase();
  const hasFrontend = skills.some((s) =>
    ["Next.js", "React", "Vue", "Tailwind CSS", "TypeScript"].includes(s)
  );
  const hasBackend = skills.some((s) =>
    ["Node.js", "Python", "FastAPI", "Go", "PostgreSQL", "Django", "NestJS"].includes(
      s
    )
  );
  const hasAI = skills.some((s) =>
    ["LLMs", "AI Agents", "PyTorch", "RAG", "MCP & Tool Calling"].includes(s)
  );
  const hasSystems = skills.some((s) =>
    ["Go", "Rust", "Kubernetes", "Linux eBPF", "Kafka", "ClickHouse"].includes(s)
  );

  if (hasFrontend && hasBackend && hasAI) {
    return "Founding Full-Stack AI Engineer";
  }
  if (hasFrontend && hasBackend) {
    return "Founding Full-Stack Engineer";
  }
  if (hasSystems && !hasFrontend) {
    return "Backend & Distributed Systems Engineer";
  }
  if (hasAI) {
    return "Applied AI Engineer";
  }
  if (/product\s*manager|product\s*intern|growth/i.test(lower)) {
    return "Product & Growth Intern";
  }
  return "Founding Full-Stack Intern";
}

/* ============================================================================
 * Public Extraction Entry Point
 * ========================================================================== */

export function extractCandidateFacts(
  rawText: string,
  fileName?: string
): CvExtractionResult {
  const normalizedText = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .trim();

  const lines = normalizedText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sections = splitIntoSections(lines);

  const name = extractName(sections.header.length > 0 ? sections.header : lines);
  const emailMatch = normalizedText.match(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
  );
  const links = extractLinks(normalizedText);
  const education = extractEducation(sections.education, normalizedText);
  const pastCompanies = extractExperience(sections.experience, normalizedText);
  const projects = extractProjects(sections.projects);

  const skills = Array.from(
    new Set(
      SKILL_RULES.filter((rule) => rule.pattern.test(normalizedText)).map(
        (r) => r.canonical
      )
    )
  );

  const interests = Array.from(
    new Set(
      DOMAIN_SIGNALS.filter((d) => d.pattern.test(normalizedText)).map(
        (d) => d.domain
      )
    )
  );

  const targetRole = inferTargetRole(skills, normalizedText);

  const topProject = projects[0];
  const proofOfWorkOneLiner = topProject
    ? `Built ${topProject.name}: ${topProject.summary.slice(0, 140)}`
    : skills.length > 0
      ? `Shipped end-to-end projects with ${skills.slice(0, 4).join(", ")}.`
      : "";

  const headlineParts = [
    targetRole,
    education[0]?.institution,
    pastCompanies[0] ? `Ex-${pastCompanies[0].company}` : undefined,
  ].filter(Boolean);

  const profile: CandidateProfile = {
    name,
    email: emailMatch?.[0] ?? "",
    headline: headlineParts.join(" · "),
    targetRole,
    preferredStages: ["Pre-Seed", "Seed", "Series A"],
    preferredCities: ["Bengaluru"],
    openToRemote: true,
    education,
    pastCompanies,
    skills,
    interests: interests.length > 0 ? interests : ["AI & Agents", "Developer Tools"],
    projects,
    proofOfWorkOneLiner,
    links,
    rawCvText: normalizedText.slice(0, 15000),
    sourceFileName: fileName,
    updatedAt: new Date().toISOString(),
  };

  const sectionsDetected = (Object.keys(sections) as SectionKey[]).filter(
    (k) => k !== "header" && k !== "other" && sections[k].length > 0
  );

  const extractedFactCount =
    education.length +
    pastCompanies.length +
    skills.length +
    interests.length +
    projects.length;

  return {
    profile,
    stats: {
      rawCharCount: normalizedText.length,
      lineCount: lines.length,
      sectionsDetected,
      extractedFactCount,
    },
  };
}
