import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { FOUNDERS_WITH_STARTUPS } from "../src/lib/data";
import { DEMO_CANDIDATE_PRESETS } from "../src/lib/demo-candidates";
import { rankFoundersForCandidate } from "../src/lib/matcher";

const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(timeoutMs = 15000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(BASE_URL);
      if (res.ok) return;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Next.js server failed to start on ${BASE_URL} within ${timeoutMs}ms`);
}

async function runTests() {
  // 1. Homepage SSR check
  const homeRes = await fetch(BASE_URL);
  assert.equal(homeRes.status, 200, "GET / must return 200");
  const homeHtml = await homeRes.text();
  assert.ok(homeHtml.includes("FoundrPath"), "Homepage must render FoundrPath brand");
  assert.ok(homeHtml.includes("Test Mode Locked"), "Homepage must render safety lock");
  console.log("  ✔ [1/6] GET / rendered cleanly (200 OK)");

  // 2. POST /api/parse-cv (multipart file upload + JSON text)
  const form = new FormData();
  const sampleCv = new Blob(
    [
      "Riya Deshmukh\nriya.demo@gmail.com\n\nEDUCATION\nIIT Delhi — B.Tech CSE, 2026\n\nEXPERIENCE\nSWE Intern @ Swiggy\n\nPROJECTS\nVoiceRouter | TypeScript, Next.js, Python, FastAPI\n- Built low-latency streaming voice proxy.\n\nSKILLS\nTypeScript, Next.js, React, Python, FastAPI, PostgreSQL",
    ],
    { type: "text/plain" }
  );
  form.append("file", sampleCv, "riya_resume.txt");
  const cvRes = await fetch(`${BASE_URL}/api/parse-cv`, {
    method: "POST",
    body: form,
  });
  assert.equal(cvRes.status, 200, "POST /api/parse-cv must return 200");
  const cvData = await cvRes.json();
  assert.equal(cvData.profile.name, "Riya Deshmukh");
  assert.equal(cvData.profile.education[0]?.institution, "IIT Delhi");
  assert.ok(cvData.profile.skills.includes("TypeScript"));
  console.log(
    `  ✔ [2/6] POST /api/parse-cv extracted ${cvData.stats.extractedFactCount} facts from uploaded file`
  );

  // 3. POST /api/verify-email (real live DNS MX/SPF/DMARC)
  const dnsRes = await fetch(`${BASE_URL}/api/verify-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      domain: "composio.dev",
      founderName: "Soham Ganatra",
      teamSizeBand: "11-50",
    }),
  });
  assert.equal(dnsRes.status, 200, "POST /api/verify-email must return 200");
  const dnsData = await dnsRes.json();
  assert.equal(dnsData.mxValid, true, "composio.dev must resolve valid MX");
  assert.equal(dnsData.mxProvider, "Google Workspace");
  assert.ok(
    dnsData.candidatePatterns[0]?.maskedAddress.includes("•"),
    "Candidate email must be masked for safety"
  );
  console.log(
    `  ✔ [3/6] POST /api/verify-email live DNS verified (${dnsData.mxProvider}, confidence ${dnsData.confidenceScore}/100)`
  );

  // 4. POST /api/draft-email (Zero-key grounded composer)
  const demoProfile = DEMO_CANDIDATE_PRESETS[0].profile;
  const topMatch = rankFoundersForCandidate(demoProfile, FOUNDERS_WITH_STARTUPS)[0];
  const draftRes = await fetch(`${BASE_URL}/api/draft-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      profile: demoProfile,
      rankedFounder: topMatch,
      angle: "proof_of_work",
      provider: "grounded_local",
    }),
  });
  assert.equal(draftRes.status, 200, "POST /api/draft-email must return 200");
  const draftData = await draftRes.json();
  assert.equal(draftData.draft.quality.clicheMatches.length, 0);
  assert.ok(draftData.draft.quality.wordCount <= 125);
  console.log(
    `  ✔ [4/6] POST /api/draft-email generated grounded draft (${draftData.draft.quality.wordCount} words, 0 clichés)`
  );

  // 5. POST /api/send-test-email — HARD SAFETY GUARDRAIL CHECK (MUST RETURN 403!)
  const blockedRes = await fetch(`${BASE_URL}/api/send-test-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      founderId: topMatch.founder.id,
      founderName: topMatch.founder.name,
      startupName: topMatch.startup.name,
      subject: draftData.draft.subject,
      body: draftData.draft.body,
      testRecipient: `soham@${topMatch.startup.domain}`,
      senderName: demoProfile.name,
      deliveryMode: "ethereal_sandbox",
    }),
  });
  assert.equal(
    blockedRes.status,
    403,
    "Safety Lock MUST block curated startup domains with HTTP 403"
  );
  const blockedData = await blockedRes.json();
  assert.ok(
    String(blockedData.error).includes("Safety Lock"),
    "403 response must explain Safety Lock"
  );
  console.log(
    `  ✔ [5/6] POST /api/send-test-email Safety Lock BLOCKED @${topMatch.startup.domain} (403 Forbidden)`
  );

  // 6. POST /api/send-test-email — Real Zero-Key Ethereal SMTP Sandbox send
  const safeRes = await fetch(`${BASE_URL}/api/send-test-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      founderId: topMatch.founder.id,
      founderName: topMatch.founder.name,
      startupName: topMatch.startup.name,
      subject: draftData.draft.subject,
      body: draftData.draft.body,
      testRecipient: "foundrpath.qa.self@example.com",
      senderName: demoProfile.name,
      deliveryMode: "ethereal_sandbox",
    }),
  });
  assert.equal(safeRes.status, 200, "Safe Ethereal test send must return 200");
  const safeData = await safeRes.json();
  assert.equal(safeData.ok, true);
  assert.ok(safeData.messageId, "Must return real SMTP messageId");
  console.log(
    `  ✔ [6/6] POST /api/send-test-email delivered via Zero-Key Ethereal SMTP! Preview: ${safeData.previewUrl ?? "(no url)"}`
  );
}

async function main() {
  console.log(`Starting production Next.js server on ${BASE_URL} for live E2E QA...`);
  const server = spawn("pnpm", ["exec", "next", "start", "-p", String(PORT)], {
    stdio: "pipe",
    env: { ...process.env, NODE_ENV: "production" },
  });

  try {
    await waitForServer();
    await runTests();
    console.log("\n✔ ALL 6 LIVE E2E PRODUCTION CHECKS PASSED!");
  } finally {
    server.kill("SIGTERM");
  }
}

main().catch((err) => {
  console.error("\n✖ Live E2E QA FAILED:", err);
  process.exit(1);
});
