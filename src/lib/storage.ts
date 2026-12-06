import {
  CandidateProfileSchema,
  OutreachRecordSchema,
  type CandidateProfile,
  type OutreachRecord,
} from "./schemas";
import { z } from "zod";

const PROFILE_STORAGE_KEY = "foundrpath:candidate_profile:v1";
const OUTREACH_STORAGE_KEY = "foundrpath:outreach_records:v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadCandidateProfile(): CandidateProfile | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = CandidateProfileSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveCandidateProfile(profile: CandidateProfile): void {
  if (!isBrowser()) return;
  try {
    const stamped: CandidateProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(stamped));
  } catch (err) {
    console.error("[storage] Failed to persist candidate profile:", err);
  }
}

export function clearCandidateProfile(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(PROFILE_STORAGE_KEY);
}

export function loadOutreachRecords(): Record<string, OutreachRecord> {
  if (!isBrowser()) return {};
  try {
    const raw = window.localStorage.getItem(OUTREACH_STORAGE_KEY);
    if (!raw) return {};
    const parsed = z
      .record(z.string(), OutreachRecordSchema)
      .safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export function saveOutreachRecords(
  records: Record<string, OutreachRecord>
): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(OUTREACH_STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.error("[storage] Failed to persist outreach records:", err);
  }
}
