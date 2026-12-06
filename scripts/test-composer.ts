import assert from "node:assert/strict";
import { FOUNDERS_WITH_STARTUPS } from "../src/lib/data";
import { DEMO_CANDIDATE_PRESETS } from "../src/lib/demo-candidates";
import { rankFoundersForCandidate } from "../src/lib/matcher";
import {
  analyzeEmailQuality,
  composeFollowUpBump,
  composeGroundedEmail,
} from "../src/lib/email-composer";
import { EmailDraftSchema, type EmailAngle } from "../src/lib/schemas";

const ANGLES: EmailAngle[] = [
  "proof_of_work",
  "shared_background",
  "product_insight",
];

function main() {
  let testedDrafts = 0;

  for (const preset of DEMO_CANDIDATE_PRESETS) {
    const ranked = rankFoundersForCandidate(
      preset.profile,
      FOUNDERS_WITH_STARTUPS
    );
    const topTwo = ranked.slice(0, 2);

    for (const target of topTwo) {
      for (const angle of ANGLES) {
        const draft = composeGroundedEmail({
          profile: preset.profile,
          rankedFounder: target,
          angle,
          variationSeed: 0,
        });

        const schemaCheck = EmailDraftSchema.safeParse(draft);
        assert.equal(
          schemaCheck.success,
          true,
          `Draft schema failed for ${target.founder.name} (${angle})`
        );
        assert.ok(
          draft.quality.wordCount >= 45 && draft.quality.wordCount <= 125,
          `Word count out of crisp founder range (${draft.quality.wordCount} words) for ${target.founder.name} (${angle}):\n${draft.body}`
        );
        assert.equal(
          draft.quality.clicheMatches.length,
          0,
          `Unexpected AI cliché found: ${draft.quality.clicheMatches.join(", ")}`
        );
        assert.ok(
          draft.groundedFacts.length >= 2,
          `Expected >=2 grounded facts for ${target.founder.name}`
        );
        assert.equal(draft.quality.hasClearAsk, true, "Must include a clear ask");
        testedDrafts++;
      }

      const bump = composeFollowUpBump(
        preset.profile,
        target,
        `Quick note on ${target.startup.name}`
      );
      const bumpWords = bump.body.trim().split(/\s+/).length;
      assert.ok(
        bumpWords <= 60,
        `Follow-up bump should be concise (<=60 words), got ${bumpWords}`
      );
    }
  }

  // Negative test: verify anti-slop linter catches classic ChatGPT clichés
  const sloppyReport = analyzeEmailQuality(
    "Thrilled to connect",
    "I hope this email finds you well. I am deeply passionate about your cutting-edge synergy and want to leverage my skills.",
    []
  );
  assert.ok(
    sloppyReport.clicheMatches.length >= 4,
    `Anti-slop linter should flag >=4 clichés, flagged ${sloppyReport.clicheMatches.length}`
  );
  assert.equal(sloppyReport.grade, "needs_trim");

  // Print one real generated sample for quick visual inspection
  const sampleTarget = rankFoundersForCandidate(
    DEMO_CANDIDATE_PRESETS[0].profile,
    FOUNDERS_WITH_STARTUPS
  )[0];
  const sample = composeGroundedEmail({
    profile: DEMO_CANDIDATE_PRESETS[0].profile,
    rankedFounder: sampleTarget,
    angle: "proof_of_work",
  });

  console.log(
    `✔ Composer tests passed across ${testedDrafts} drafts (0 AI clichés, all crisp & schema-valid)!`
  );
  console.log(
    `\nSample draft (${sample.quality.wordCount} words, ${sample.groundedFacts.length} grounded facts):`
  );
  console.log(`Subject: ${sample.subject}\n\n${sample.body}\n`);
}

main();
