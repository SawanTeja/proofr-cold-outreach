import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { OutreachStatus, VerificationTier } from "./schemas";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split("?")[0];
}

/**
 * Masks the local part of an email address so real founder emails are never
 * exposed or copy-spammed in plain text inside the assignment prototype.
 * Example: "aditya@company.ai" -> "a****a@company.ai"
 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0]}*@${domain}`;
  return `${local[0]}${"•".repeat(Math.min(local.length - 2, 5))}${local[local.length - 1]}@${domain}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatVerificationTier(tier: VerificationTier): {
  label: string;
  tone: "emerald" | "indigo" | "amber" | "zinc";
} {
  switch (tier) {
    case "public_confirmed":
      return { label: "Publicly Confirmed", tone: "emerald" };
    case "mx_pattern_high":
      return { label: "MX Valid · High Pattern", tone: "indigo" };
    case "mx_catch_all_likely":
      return { label: "MX Valid · Catch-All Likely", tone: "amber" };
    default:
      return { label: "Unverified", tone: "zinc" };
  }
}

export function formatOutreachStatus(status: OutreachStatus): {
  label: string;
  tone: "zinc" | "indigo" | "emerald" | "amber" | "violet" | "rose";
} {
  switch (status) {
    case "not_contacted":
      return { label: "Not Contacted", tone: "zinc" };
    case "draft_ready":
      return { label: "Draft Ready", tone: "indigo" };
    case "sent_test":
      return { label: "Sent (Test)", tone: "emerald" };
    case "follow_up_due":
      return { label: "Follow-up Due", tone: "amber" };
    case "replied":
      return { label: "Replied", tone: "violet" };
    case "call_booked":
      return { label: "Call Booked", tone: "emerald" };
    case "archived":
      return { label: "Archived", tone: "zinc" };
  }
}
