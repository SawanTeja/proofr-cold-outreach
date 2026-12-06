import assert from "node:assert/strict";
import { FOUNDERS_WITH_STARTUPS } from "../src/lib/data";
import { DEMO_CANDIDATE_PRESETS } from "../src/lib/demo-candidates";
import { rankFoundersForCandidate } from "../src/lib/matcher";
import { RankedFounderSchema } from "../src/lib/schemas";

function main() {
  const presetAi = DEMO_CANDIDATE_PRESETS[0].profile; // Aarav (Full-Stack AI, NITK)
  const presetSystems = DEMO_CANDIDATE_PRESETS[1].profile; // Meera (Go/Fintech/Observability, IITM)

  const t0 = Date.now();
  const rankedAi = rankFoundersForCandidate(presetAi, FOUNDERS_WITH_STARTUPS);
  const elapsedAi = Date.now() - t0;

  const rankedSystems = rankFoundersForCandidate(
    presetSystems,
    FOUNDERS_WITH_STARTUPS
  );

  assert.equal(rankedAi.length, FOUNDERS_WITH_STARTUPS.length);
  assert.equal(rankedSystems.length, FOUNDERS_WITH_STARTUPS.length);

  // Validate schema compliance for all ranked results
  for (const r of rankedAi.slice(0, 10)) {
    const check = RankedFounderSchema.safeParse(r);
    assert.equal(check.success, true, `RankedFounderSchema failed for ${r.founder.id}`);
  }

  const top5Ai = rankedAi.slice(0, 5).map((r) => `${r.founder.name} (${r.startup.name}: ${r.totalScore}%)`);
  const top5Sys = rankedSystems.slice(0, 5).map((r) => `${r.founder.name} (${r.startup.name}: ${r.totalScore}%)`);

  // Verify Preset 1 vs Preset 2 produce distinctly different top 5 founders
  const top5AiIds = new Set(rankedAi.slice(0, 5).map((r) => r.founder.id));
  const overlapCount = rankedSystems
    .slice(0, 5)
    .filter((r) => top5AiIds.has(r.founder.id)).length;
  assert.ok(
    overlapCount <= 1,
    `Expected contrasting top-5 rankings across AI vs Systems presets, got ${overlapCount} overlap`
  );

  // Verify Aarav's top 10 includes NITK alum or AI/DevTools leaders
  const aiTop10Startups = new Set(rankedAi.slice(0, 10).map((r) => r.startup.id));
  assert.ok(
    aiTop10Startups.has("composio") ||
      aiTop10Startups.has("appsmith") ||
      aiTop10Startups.has("peerlist") ||
      aiTop10Startups.has("supermemory"),
    "Full-Stack AI NITK candidate should rank AI/DevTools/NITK startups in top 10"
  );

  // Verify Meera's top 10 includes IITM / Observability / Fintech leaders
  const sysTop10Startups = new Set(
    rankedSystems.slice(0, 10).map((r) => r.startup.id)
  );
  assert.ok(
    sysTop10Startups.has("signoz") ||
      sysTop10Startups.has("setu") ||
      sysTop10Startups.has("last9"),
    "Systems/Fintech IITM candidate should rank SigNoz/Setu/Last9 in top 10"
  );

  console.log(`✔ Matcher verified on ${rankedAi.length} founders in ${elapsedAi}ms!`);
  console.log("  Top 5 for Aarav (Full-Stack AI, NITK):", top5Ai);
  console.log("  Top 5 for Meera (Systems/Fintech, IITM):", top5Sys);
}

main();
