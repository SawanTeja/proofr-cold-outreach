import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { FounderSchema, StartupSchema } from "../src/lib/schemas";

const DATA_DIR = path.join(process.cwd(), "data");
const STARTUPS_PATH = path.join(DATA_DIR, "startups.json");
const FOUNDERS_PATH = path.join(DATA_DIR, "founders.json");

function main() {
  const rawStartups = JSON.parse(fs.readFileSync(STARTUPS_PATH, "utf-8"));
  const rawFounders = JSON.parse(fs.readFileSync(FOUNDERS_PATH, "utf-8"));

  const startupsResult = z.array(StartupSchema).safeParse(rawStartups);
  if (!startupsResult.success) {
    console.error("startups.json schema validation FAILED:");
    console.error(JSON.stringify(startupsResult.error.issues, null, 2));
    process.exit(1);
  }

  const foundersResult = z.array(FounderSchema).safeParse(rawFounders);
  if (!foundersResult.success) {
    console.error("founders.json schema validation FAILED:");
    console.error(JSON.stringify(foundersResult.error.issues, null, 2));
    process.exit(1);
  }

  const startups = startupsResult.data;
  const founders = foundersResult.data;

  // Referential & uniqueness integrity checks
  const startupIds = new Set<string>();
  const domains = new Set<string>();
  for (const s of startups) {
    if (startupIds.has(s.id)) {
      throw new Error(`Duplicate startup id: ${s.id}`);
    }
    if (domains.has(s.domain.toLowerCase())) {
      throw new Error(`Duplicate startup domain: ${s.domain}`);
    }
    startupIds.add(s.id);
    domains.add(s.domain.toLowerCase());
  }

  const founderIds = new Set<string>();
  const foundersPerStartup = new Map<string, number>();
  for (const f of founders) {
    if (founderIds.has(f.id)) {
      throw new Error(`Duplicate founder id: ${f.id}`);
    }
    if (!startupIds.has(f.startupId)) {
      throw new Error(
        `Founder "${f.name}" references missing startupId: ${f.startupId}`
      );
    }
    founderIds.add(f.id);
    foundersPerStartup.set(
      f.startupId,
      (foundersPerStartup.get(f.startupId) ?? 0) + 1
    );
  }

  const startupsWithoutFounders = startups.filter(
    (s) => !foundersPerStartup.has(s.id)
  );
  if (startupsWithoutFounders.length > 0) {
    throw new Error(
      `Startups missing founders: ${startupsWithoutFounders.map((s) => s.id).join(", ")}`
    );
  }

  const sectorCounts = startups.reduce<Record<string, number>>((acc, s) => {
    acc[s.sector] = (acc[s.sector] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`✔ Validated ${startups.length} Indian startups and ${founders.length} founders.`);
  console.log("  Sector distribution:", sectorCounts);
}

main();
