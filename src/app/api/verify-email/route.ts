import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyFounderEmailLive } from "@/lib/email-finder";

const RequestSchema = z.object({
  domain: z
    .string()
    .min(3, "Enter a valid company domain (e.g. sarvam.ai)")
    .max(120),
  founderName: z.string().min(2, "Enter a founder name").max(100),
  teamSizeBand: z.string().max(30).optional(),
  publicEmailSource: z.string().max(120).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await verifyFounderEmailLive(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[verify-email] Error:", error);
    return NextResponse.json(
      { error: "Unable to complete live DNS verification right now." },
      { status: 500 }
    );
  }
}
