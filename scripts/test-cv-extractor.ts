import assert from "node:assert/strict";
import { extractCandidateFacts } from "../src/lib/cv-extractor";
import { CandidateProfileSchema } from "../src/lib/schemas";

const SAMPLE_AI_BUILDER_CV = `
TEJASHVI SINHA
tejashvi.demo@gmail.com | github.com/SawanTeja | linkedin.com/in/tejashvi-demo | https://tejashvi.dev

EDUCATION
National Institute of Technology Karnataka (NIT Surathkal)
B.Tech in Computer Science and Engineering, 2022 – 2026

EXPERIENCE
Full-Stack Intern @ Razorpay | May 2025 – Jul 2025
- Built internal analytics dashboards with Next.js, TypeScript, and PostgreSQL.
- Deployed services to Google Cloud and Docker without using Go.

PROJECTS
ColdMailPilot | TypeScript, Next.js, FastAPI, LLMs, MCP | https://github.com/SawanTeja/coldmailpilot
- Built an agentic outreach tool with zero API keys and DNS MX verification.

SKILLS
TypeScript, Next.js, React, Python, FastAPI, PostgreSQL, Redis, Docker, Tailwind CSS, AI Agents, Open Source
`;

const SAMPLE_SYSTEMS_CV = `
Rohan Kulkarni
rohan.k@example.com | https://github.com/rohank-sys

Education
Indian Institute of Technology Bombay (IIT Bombay)
Dual Degree in Electrical Engineering (2024)

Work Experience
Software Engineer — Flipkart (2024 – Present)
- Maintained high-throughput Kafka and ClickHouse ingestion pipelines written in Go and Rust.
- Instrumented services with OpenTelemetry and Prometheus on Kubernetes.

Skills
Go, Rust, Kubernetes, Kafka, ClickHouse, OpenTelemetry, Prometheus, Linux eBPF, PostgreSQL
`;

function main() {
  // Test 1: Full-Stack AI Builder + false-positive checks
  const res1 = extractCandidateFacts(SAMPLE_AI_BUILDER_CV, "tejashvi_cv.pdf");
  const parsed1 = CandidateProfileSchema.safeParse(res1.profile);
  assert.equal(parsed1.success, true, "Sample 1 must satisfy CandidateProfileSchema");
  assert.equal(res1.profile.name, "Tejashvi Sinha");
  assert.equal(res1.profile.email, "tejashvi.demo@gmail.com");
  assert.equal(res1.profile.education[0]?.institution, "NIT Surathkal (NITK)");
  assert.equal(res1.profile.education[0]?.gradYear, "2026");
  assert.ok(
    res1.profile.pastCompanies.some((c) => c.company === "Razorpay"),
    "Should extract Razorpay internship"
  );
  assert.ok(
    !res1.profile.pastCompanies.some((c) => c.company === "Google"),
    "Should NOT falsely treat 'Google Cloud' as working at Google"
  );
  assert.ok(res1.profile.skills.includes("TypeScript"));
  assert.ok(res1.profile.skills.includes("Next.js"));
  assert.ok(res1.profile.skills.includes("MCP & Tool Calling"));
  assert.ok(
    res1.profile.projects.some((p) => p.name === "ColdMailPilot"),
    "Should extract ColdMailPilot project"
  );

  // Test 2: Systems Engineer (IIT Bombay + Go + Rust + Flipkart)
  const res2 = extractCandidateFacts(SAMPLE_SYSTEMS_CV, "rohan_cv.docx");
  const parsed2 = CandidateProfileSchema.safeParse(res2.profile);
  assert.equal(parsed2.success, true, "Sample 2 must satisfy CandidateProfileSchema");
  assert.equal(res2.profile.name, "Rohan Kulkarni");
  assert.equal(res2.profile.education[0]?.institution, "IIT Bombay");
  assert.ok(
    res2.profile.pastCompanies.some((c) => c.company === "Flipkart"),
    "Should extract Flipkart experience"
  );
  assert.ok(res2.profile.skills.includes("Go"));
  assert.ok(res2.profile.skills.includes("Rust"));
  assert.ok(res2.profile.skills.includes("Linux eBPF"));
  assert.ok(res2.profile.interests.includes("Data & Cloud Infra"));

  console.log(
    `✔ CV extractor tests passed! Sample 1: ${res1.stats.extractedFactCount} facts | Sample 2: ${res2.stats.extractedFactCount} facts`
  );
}

main();
