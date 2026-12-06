import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import { CURATED_STARTUPS } from "@/lib/data";

const CURATED_DOMAIN_BLOCKLIST = new Set(
  CURATED_STARTUPS.map((s) => s.domain.toLowerCase())
);

const SendTestRequestSchema = z.object({
  founderId: z.string().min(2),
  founderName: z.string().min(2),
  startupName: z.string().min(1),
  subject: z.string().min(2, "Subject is required").max(200),
  body: z.string().min(15, "Email body is too short").max(5000),
  testRecipient: z
    .string()
    .email("Enter a valid personal email address for safe test delivery"),
  senderName: z.string().min(1).max(100),
  deliveryMode: z.enum(["ethereal_sandbox", "self_smtp"]).default("ethereal_sandbox"),
});

function extractEmailDomain(email: string): string {
  return (email.split("@")[1] ?? "").trim().toLowerCase();
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = SendTestRequestSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid test-send payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const {
      founderName,
      startupName,
      subject,
      body,
      testRecipient,
      senderName,
      deliveryMode,
    } = parsed.data;

    // =========================================================================
    // HARD SAFETY GUARDRAIL: Never allow dispatching to curated startup domains
    // =========================================================================
    const recipientDomain = extractEmailDomain(testRecipient);
    if (CURATED_DOMAIN_BLOCKLIST.has(recipientDomain)) {
      return NextResponse.json(
        {
          error: `Safety Lock Active: Sending to curated startup domain (${recipientDomain}) is strictly blocked during this assignment. Enter your own personal email address for test delivery.`,
        },
        { status: 403 }
      );
    }

    const safeBannerText = [
      `[FoundrPath Safe Test Send — Intended Target: ${founderName} at ${startupName} | Real founder NOT emailed]`,
      "",
      body,
    ].join("\n");

    // -------------------------------------------------------------------------
    // Mode 1: Zero-Key Live SMTP Preview Sandbox (Ethereal Email)
    // Works out-of-the-box anywhere with ZERO API keys or SMTP credentials!
    // -------------------------------------------------------------------------
    if (deliveryMode === "ethereal_sandbox") {
      const testAccount = await nodemailer.createTestAccount();
      const transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });

      const info = await transporter.sendMail({
        from: `"${senderName} (FoundrPath Test)" <${testAccount.user}>`,
        to: testRecipient,
        subject: `[TEST] ${subject}`,
        text: safeBannerText,
      });

      const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;

      return NextResponse.json(
        {
          ok: true,
          deliveryMode: "ethereal_sandbox",
          messageId: info.messageId,
          testRecipient,
          previewUrl,
          sentAt: new Date().toISOString(),
          note: "Delivered via real SMTP to a disposable zero-key Ethereal preview inbox. Open the preview URL to inspect the full MIME message. No real founder was contacted.",
        },
        { status: 200 }
      );
    }

    // -------------------------------------------------------------------------
    // Mode 2: Optional Local Self-SMTP (Deliver real email ONLY to yourself)
    // -------------------------------------------------------------------------
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = Number(process.env.SMTP_PORT || "587");
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const lockedSelfEmail = process.env.TEST_RECIPIENT_EMAIL;

    if (!smtpHost || !smtpUser || !smtpPass) {
      return NextResponse.json(
        {
          error:
            "Local Self-SMTP is not configured in .env.local (SMTP_HOST, SMTP_USER, SMTP_PASS). Switch to the Zero-Key Ethereal SMTP Sandbox for an instant live preview with zero setup!",
        },
        { status: 400 }
      );
    }

    if (
      lockedSelfEmail &&
      lockedSelfEmail.trim().toLowerCase() !== testRecipient.trim().toLowerCase()
    ) {
      return NextResponse.json(
        {
          error: `Safety Lock Active: Local Self-SMTP is locked to TEST_RECIPIENT_EMAIL (${lockedSelfEmail}).`,
        },
        { status: 403 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const info = await transporter.sendMail({
      from: `"${senderName} (FoundrPath Self-Test)" <${smtpUser}>`,
      to: testRecipient,
      subject: `[TEST] ${subject}`,
      text: safeBannerText,
    });

    return NextResponse.json(
      {
        ok: true,
        deliveryMode: "self_smtp",
        messageId: info.messageId,
        testRecipient,
        sentAt: new Date().toISOString(),
        note: `Real test email delivered to your inbox (${testRecipient}). No real founder was contacted.`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[send-test-email] Error:", error);
    return NextResponse.json(
      {
        error:
          "SMTP test send failed (outbound SMTP may be restricted on this network). You can still use 'Open in Mail Client' or 'Copy Email' to log the test send.",
      },
      { status: 502 }
    );
  }
}
