/**
 * Zero-API-key, 0ms corpus-IDF + domain-concept semantic similarity engine.
 *
 * Computes normalized TF-IDF vectors expanded with curated engineering/startup
 * concept synonyms so semantic alignment works instantaneously in-browser and
 * on serverless free tiers with zero external API keys or 180MB ONNX bundles.
 */

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "for", "to", "of", "in", "on", "at", "by",
  "with", "from", "as", "is", "are", "was", "were", "be", "been", "being",
  "that", "this", "it", "its", "into", "over", "across", "their", "our",
  "your", "you", "we", "they", "who", "what", "which", "using", "used",
  "build", "builds", "building", "built", "make", "makes", "making", "india",
  "indian", "startup", "startups", "company", "platform", "team", "teams",
]);

/**
 * Compact semantic concept bridge: maps specialized tokens onto shared latent
 * concepts so cosine similarity captures semantic relatedness (e.g., Next.js ↔
 * React/Frontend, OpenTelemetry ↔ Observability, UPI ↔ Payments/Fintech).
 */
const CONCEPT_EXPANSIONS: Record<string, string[]> = {
  nextjs: ["react", "typescript", "frontend", "fullstack"],
  react: ["frontend", "typescript", "ui", "fullstack"],
  vue: ["frontend", "typescript", "ui"],
  tailwind: ["frontend", "design", "ui", "css"],
  typescript: ["javascript", "fullstack", "web"],
  nodejs: ["backend", "javascript", "api"],
  nestjs: ["backend", "typescript", "nodejs", "api"],
  fastapi: ["python", "backend", "api"],
  django: ["python", "backend", "web"],
  golang: ["go", "backend", "systems", "distributed"],
  rust: ["systems", "performance", "backend"],
  ebpf: ["linux", "kernel", "systems", "observability", "testing"],
  opentelemetry: ["observability", "telemetry", "tracing", "monitoring", "sre"],
  prometheus: ["observability", "metrics", "monitoring", "sre"],
  clickhouse: ["analytics", "observability", "data", "olap"],
  kafka: ["streaming", "distributed", "data", "pipelines"],
  kubernetes: ["cloud", "infra", "devops", "docker", "containers"],
  docker: ["cloud", "infra", "containers"],
  postgresql: ["sql", "database", "backend"],
  redis: ["cache", "backend", "realtime"],
  llm: ["ai", "genai", "agents", "nlp", "ml"],
  llms: ["ai", "genai", "agents", "nlp", "ml"],
  agent: ["ai", "agents", "agentic", "automation"],
  agents: ["ai", "agentic", "automation", "workflows"],
  agentic: ["ai", "agents", "autonomous", "workflows"],
  mcp: ["agents", "toolcalling", "ai", "sdk", "devtools"],
  rag: ["ai", "vector", "search", "retrieval", "llm"],
  pytorch: ["ml", "ai", "deeplearning", "models"],
  voice: ["speech", "audio", "tts", "asr", "telephony"],
  tts: ["voice", "speech", "audio", "ai"],
  asr: ["voice", "speech", "audio", "ai"],
  upi: ["payments", "fintech", "banking", "india-stack"],
  payments: ["fintech", "banking", "ledger", "upi"],
  fintech: ["payments", "banking", "finance", "kyc"],
  insurtech: ["insurance", "fintech", "healthcare"],
  saas: ["b2b", "enterprise", "workflow", "software"],
  recruiting: ["hiring", "talent", "career", "outreach"],
  hiring: ["recruiting", "talent", "career", "jobs"],
  outreach: ["coldemail", "recruiting", "outbound", "growth"],
  opensource: ["oss", "github", "devtools", "community"],
  chrome: ["extension", "browser", "frontend", "devtools"],
  webrtc: ["realtime", "streaming", "voice", "video"],
  ffmpeg: ["video", "media", "webcodecs"],
};

export function tokenizeSemantic(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/next\.js/g, "nextjs")
    .replace(/node\.js/g, "nodejs")
    .replace(/nest\.js/g, "nestjs")
    .replace(/open[\s-]*source/g, "opensource")
    .replace(/cold[\s-]*email(?:ing)?/g, "coldemail")
    .replace(/tool[\s-]*calling/g, "toolcalling")
    .replace(/c\+\+/g, "cpp")
    .replace(/[^a-z0-9]+/g, " ");

  const rawTokens = normalized
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const expanded: string[] = [];
  for (const token of rawTokens) {
    expanded.push(token);
    const concepts = CONCEPT_EXPANSIONS[token];
    if (concepts) {
      for (const c of concepts) {
        expanded.push(`__c_${c}`);
      }
    }
  }
  return expanded;
}

export interface SemanticCorpusIndex {
  idf: Map<string, number>;
  docVectors: Map<string, Map<string, number>>;
}

function buildTfVector(tokens: string[], idf: Map<string, number>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of tokens) {
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  const vec = new Map<string, number>();
  let normSq = 0;
  for (const [term, count] of counts.entries()) {
    const tf = 1 + Math.log(count);
    // Concept-bridged tokens carry 0.45 weight vs exact terms at 1.0
    const conceptMultiplier = term.startsWith("__c_") ? 0.45 : 1.0;
    const weight = tf * (idf.get(term) ?? 1.2) * conceptMultiplier;
    vec.set(term, weight);
    normSq += weight * weight;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (const [term, val] of vec.entries()) {
    vec.set(term, val / norm);
  }
  return vec;
}

export function buildSemanticIndex(
  docs: { id: string; text: string }[]
): SemanticCorpusIndex {
  const df = new Map<string, number>();
  const tokenizedDocs: { id: string; tokens: string[] }[] = [];

  for (const doc of docs) {
    const tokens = tokenizeSemantic(doc.text);
    tokenizedDocs.push({ id: doc.id, tokens });
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const N = Math.max(1, docs.length);
  const idf = new Map<string, number>();
  for (const [term, freq] of df.entries()) {
    idf.set(term, Math.log((N + 1) / (freq + 1)) + 1);
  }

  const docVectors = new Map<string, Map<string, number>>();
  for (const { id, tokens } of tokenizedDocs) {
    docVectors.set(id, buildTfVector(tokens, idf));
  }

  return { idf, docVectors };
}

export function computeSemanticSimilarity(
  queryText: string,
  docId: string,
  index: SemanticCorpusIndex
): { cosine: number; topSharedTerms: string[] } {
  const docVec = index.docVectors.get(docId);
  if (!docVec) return { cosine: 0, topSharedTerms: [] };

  const queryVec = buildTfVector(tokenizeSemantic(queryText), index.idf);
  let dot = 0;
  const contributions: { term: string; score: number }[] = [];

  for (const [term, qWeight] of queryVec.entries()) {
    const dWeight = docVec.get(term);
    if (dWeight) {
      const prod = qWeight * dWeight;
      dot += prod;
      if (!term.startsWith("__c_")) {
        contributions.push({ term, score: prod });
      }
    }
  }

  contributions.sort((a, b) => b.score - a.score);

  return {
    cosine: Math.min(1, Math.max(0, dot)),
    topSharedTerms: contributions.slice(0, 5).map((c) => c.term),
  };
}
