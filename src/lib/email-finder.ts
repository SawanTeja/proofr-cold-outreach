import dns from "node:dns/promises";
import type { EmailVerificationResult, VerificationTier } from "./schemas";
import { normalizeDomain } from "./utils";
import { generateEmailPatterns } from "./email-economics";

const DNS_TIMEOUT_MS = 3500;

function createPublicResolver(): dns.Resolver {
  const resolver = new dns.Resolver({ timeout: 2500, tries: 2 });
  resolver.setServers(["1.1.1.1", "8.8.8.8"]);
  return resolver;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("DNS_TIMEOUT")), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function safeResolve<T>(
  primary: () => Promise<T>,
  fallback: () => Promise<T>
): Promise<T | null> {
  try {
    return await withTimeout(primary(), DNS_TIMEOUT_MS);
  } catch {
    try {
      return await withTimeout(fallback(), DNS_TIMEOUT_MS);
    } catch {
      return null;
    }
  }
}

export function detectMailProvider(mxExchanges: string[]): string {
  const joined = mxExchanges.join(" ").toLowerCase();
  if (!joined) return "No MX Record";
  if (
    joined.includes("google.com") ||
    joined.includes("googlemail.com") ||
    joined.includes("aspmx")
  ) {
    return "Google Workspace";
  }
  if (
    joined.includes("outlook.com") ||
    joined.includes("protection.outlook.com") ||
    joined.includes("mail.eo.outlook")
  ) {
    return "Microsoft 365";
  }
  if (joined.includes("zoho.com") || joined.includes("zoho.in") || joined.includes("zohomail")) {
    return "Zoho Mail";
  }
  if (joined.includes("protonmail.ch") || joined.includes("proton.me")) {
    return "Proton Mail";
  }
  if (joined.includes("messagingengine.com")) {
    return "Fastmail";
  }
  if (joined.includes("cloudflare.net")) {
    return "Cloudflare Email Routing";
  }
  if (joined.includes("amazonses.com") || joined.includes("awsapps.com")) {
    return "AWS WorkMail / SES";
  }
  if (joined.includes("migadu.com")) {
    return "Migadu";
  }
  if (
    joined.includes("improvmx.com") ||
    joined.includes("forwardemail.net") ||
    joined.includes("mailgun.org")
  ) {
    return "Email Forwarding Relay";
  }
  if (joined.includes("mimecast") || joined.includes("pphosted") || joined.includes("barracuda")) {
    return "Enterprise Security Gateway";
  }
  return "Custom Mail Server";
}

export interface VerifyFounderEmailInput {
  domain: string;
  founderName: string;
  teamSizeBand?: string;
  publicEmailSource?: string;
}

/**
 * Performs live, ToS-compliant, zero-cost DNS verification (MX, SPF, DMARC)
 * combined with startup-stage pattern inference and honest catch-all detection.
 * Never dispatches mail or probes SMTP DATA.
 */
export async function verifyFounderEmailLive(
  input: VerifyFounderEmailInput
): Promise<EmailVerificationResult> {
  const domain = normalizeDomain(input.domain);
  const candidatePatterns = generateEmailPatterns(
    input.founderName,
    domain,
    input.teamSizeBand
  );
  const notes: string[] = [];

  let mxRecords: { exchange: string; priority: number }[] = [];
  let spfRecord: string | null = null;
  let dmarcRecord: string | null = null;

  const publicResolver = createPublicResolver();

  const [mxVal, txtVal, dmarcVal] = await Promise.all([
    safeResolve(
      () => dns.resolveMx(domain),
      () => publicResolver.resolveMx(domain)
    ),
    safeResolve(
      () => dns.resolveTxt(domain),
      () => publicResolver.resolveTxt(domain)
    ),
    safeResolve(
      () => dns.resolveTxt(`_dmarc.${domain}`),
      () => publicResolver.resolveTxt(`_dmarc.${domain}`)
    ),
  ]);

  if (Array.isArray(mxVal) && mxVal.length > 0) {
    mxRecords = mxVal
      .map((r) => ({ exchange: r.exchange.replace(/\.$/, ""), priority: r.priority }))
      .sort((a, b) => a.priority - b.priority);
  } else {
    notes.push("No MX records resolved within timeout; domain may not receive mail directly.");
  }

  if (Array.isArray(txtVal)) {
    const flattened = txtVal.map((chunks) => chunks.join(""));
    spfRecord =
      flattened.find((record) => record.toLowerCase().startsWith("v=spf1")) ?? null;
  }

  if (Array.isArray(dmarcVal)) {
    const flattened = dmarcVal.map((chunks) => chunks.join(""));
    dmarcRecord =
      flattened.find((record) => record.toLowerCase().startsWith("v=dmarc1")) ?? null;
  }

  const mxValid = mxRecords.length > 0;
  const mxProvider = detectMailProvider(mxRecords.map((r) => r.exchange));

  let catchAllLikelihood: EmailVerificationResult["catchAllLikelihood"] = "unknown";
  if (!mxValid) {
    catchAllLikelihood = "low";
  } else if (
    mxProvider === "Cloudflare Email Routing" ||
    mxProvider === "Email Forwarding Relay"
  ) {
    catchAllLikelihood = "high";
    notes.push(
      `${mxProvider} frequently forwards catch-all aliases; mailbox-level SMTP checks are inconclusive.`
    );
  } else if (
    mxProvider === "Google Workspace" ||
    mxProvider === "Microsoft 365" ||
    mxProvider === "Zoho Mail"
  ) {
    catchAllLikelihood = "medium";
    notes.push(
      `Domain uses ${mxProvider}. Startup workspaces often enable catch-all routing or reject unauthenticated residential port-25 probes.`
    );
  } else {
    catchAllLikelihood = "low";
  }

  if (spfRecord) {
    notes.push("Valid SPF policy (v=spf1) confirms active outbound mail configuration.");
  } else if (mxValid) {
    notes.push("No root SPF TXT record detected.");
  }

  if (dmarcRecord) {
    const policyMatch = dmarcRecord.match(/p=(none|quarantine|reject)/i);
    notes.push(
      `DMARC record active${policyMatch ? ` (policy: p=${policyMatch[1].toLowerCase()})` : ""}.`
    );
  }

  // Compute transparent 0-100 confidence score
  let score = 0;
  if (mxValid) score += 45;
  if (
    [
      "Google Workspace",
      "Microsoft 365",
      "Zoho Mail",
      "Fastmail",
      "Proton Mail",
      "Enterprise Security Gateway",
    ].includes(mxProvider)
  ) {
    score += 12;
  }
  if (spfRecord) score += 10;
  if (dmarcRecord) score += 8;

  const topLikelihood = candidatePatterns[0]?.likelihood ?? 0;
  if (topLikelihood >= 50) score += 10;
  else if (topLikelihood >= 30) score += 6;

  if (input.publicEmailSource) {
    score += 13;
    notes.push(`Public email pattern signal observed via ${input.publicEmailSource}.`);
  }

  // Honest ceiling: never claim 100% without a verified reply or paid catch-all probe
  const confidenceScore = Math.min(96, Math.max(0, score));

  let verificationTier: VerificationTier = "unverified";
  if (input.publicEmailSource && mxValid) {
    verificationTier = "public_confirmed";
  } else if (mxValid && catchAllLikelihood === "high") {
    verificationTier = "mx_catch_all_likely";
  } else if (mxValid && confidenceScore >= 72) {
    verificationTier = "mx_pattern_high";
  } else if (mxValid) {
    verificationTier = "mx_catch_all_likely";
  }

  return {
    domain,
    founderName: input.founderName,
    mxRecords,
    mxProvider,
    mxValid,
    spfRecord,
    dmarcRecord,
    catchAllLikelihood,
    candidatePatterns,
    confidenceScore,
    verificationTier,
    checkedAt: new Date().toISOString(),
    notes,
  };
}
