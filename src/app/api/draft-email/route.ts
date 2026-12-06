import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CandidateProfileSchema,
  EmailAngleSchema,
  LLMProviderModeSchema,
  RankedFounderSchema,
} from "@/lib/schemas";
import {
  analyzeEmailQuality,
  composeGroundedEmail,
} from "@/lib/email-composer";

const OLLAMA_BASE_URL =
  process.env.OLLAMA_BASE_URL?.replace(/\/$/, "") || "http://127.0.0.1:11434";
const PREFERRED_OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";

const DraftRequestSchema = z.object({
  profile: CandidateProfileSchema,
  rankedFounder: RankedFounderSchema,
  angle: EmailAngleSchema.default("proof_of_work"),
  provider: LLMProviderModeSchema.default("grounded_local"),
  variationSeed: z.number().int().min(0).max(1000).default(0),
});

async function detectLocalOllama(): Promise<{
  available: boolean;
  models: string[];
  selectedModel: string | null;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      signal: controller.signal,
    });
    if (!res.ok) return { available: false, models: [], selectedModel: null };
    const data = (await res.json()) as { models?: { name: string }[] };
    const models = (data.models ?? []).map((m) => m.name);
    const selectedModel =
      models.find((m) => m.startsWith(PREFERRED_OLLAMA_MODEL)) ??
      models[0] ??
      null;
    return {
      available: models.length > 0,
      models,
      selectedModel,
    };
  } catch {
    return { available: false, models: [], selectedModel: null };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  const ollama = await detectLocalOllama();
  return NextResponse.json({
    zeroKeyDefault: "grounded_local",
    ollama,
  });
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = DraftRequestSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid email draft request payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { profile, rankedFounder, angle, provider, variationSeed } =
      parsed.data;

    // Always compute grounded baseline first (gives verified fact list + instant fallback)
    const baseline = composeGroundedEmail({
      profile,
      rankedFounder,
      angle,
      variationSeed,
      provider: "grounded_local",
    });

    if (provider !== "ollama") {
      return NextResponse.json({
        draft: baseline,
        usedProvider: "grounded_local",
      });
    }

    // Attempt local open-source Ollama generation (zero API keys)
    const ollama = await detectLocalOllama();
    if (!ollama.available || !ollama.selectedModel) {
      return NextResponse.json({
        draft: baseline,
        usedProvider: "grounded_local",
        fallbackNote:
          "Local Ollama server not detected on 127.0.0.1:11434 — generated with the Zero-Key Grounded Engine instead.",
      });
    }

    const factsContext = rankedFounder.commonalities
      .slice(0, 4)
      .map((c) => `- ${c.label}: Candidate(${c.candidateFact}) <-> Founder(${c.founderFact})`)
      .join("\n");

    const prompt = `You write concise, authentic cold emails from an ambitious Indian engineer to a startup founder.

STRICT RULES:
1. Use ONLY the verified facts provided below. Never invent degrees, companies, metrics, or compliments.
2. Body MUST be 70 to 110 words. Short paragraphs. Natural human tone.
3. ZERO AI clichés (forbidden: "I hope this email finds you well", "passionate", "synergy", "thrilled", "esteemed", "cutting-edge", "leverage my skills").
4. Outreach angle: ${angle}
5. End with a low-friction 10-minute chat ask and candidate's first name + link (if given).
6. Respond with valid JSON ONLY: {"subject": "...", "body": "..."}

CANDIDATE:
- Name: ${profile.name}
- Target Role: ${profile.targetRole}
- Proof of work: ${profile.proofOfWorkOneLiner}
- Link: ${profile.links.github || profile.links.portfolio || "none"}

FOUNDER & STARTUP:
- Founder: ${rankedFounder.founder.name} (${rankedFounder.founder.role} at ${rankedFounder.startup.name})
- Tagline: ${rankedFounder.startup.tagline}
- Recent Milestone: ${rankedFounder.startup.recentMilestone}
- Verified Hook: ${rankedFounder.founder.notableHooks[0] ?? ""}

VERIFIED COMMONALITIES:
${factsContext}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);

    try {
      const llmRes = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: ollama.selectedModel,
          prompt,
          format: "json",
          stream: false,
          options: { temperature: 0.45 },
        }),
      });

      if (!llmRes.ok) {
        throw new Error(`Ollama returned ${llmRes.status}`);
      }

      const llmData = (await llmRes.json()) as { response?: string };
      const parsedJson = JSON.parse(llmData.response ?? "{}") as {
        subject?: string;
        body?: string;
      };

      if (
        typeof parsedJson.subject === "string" &&
        typeof parsedJson.body === "string" &&
        parsedJson.body.trim().length > 40
      ) {
        const quality = analyzeEmailQuality(
          parsedJson.subject.trim(),
          parsedJson.body.trim(),
          baseline.groundedFacts
        );
        return NextResponse.json({
          draft: {
            ...baseline,
            subject: parsedJson.subject.trim(),
            body: parsedJson.body.trim(),
            provider: "ollama" as const,
            quality,
            updatedAt: new Date().toISOString(),
          },
          usedProvider: "ollama",
          ollamaModel: ollama.selectedModel,
        });
      }
    } catch {
      // Graceful fallback to grounded baseline
    } finally {
      clearTimeout(timer);
    }

    return NextResponse.json({
      draft: baseline,
      usedProvider: "grounded_local",
      fallbackNote:
        "Local Ollama did not return valid JSON in time — fell back cleanly to the Zero-Key Grounded Engine.",
    });
  } catch (error) {
    console.error("[draft-email] Error:", error);
    return NextResponse.json(
      { error: "Unable to draft email right now." },
      { status: 500 }
    );
  }
}
