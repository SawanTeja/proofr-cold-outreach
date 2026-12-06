import type { CandidateProfile } from "./schemas";

export interface DemoCandidatePreset {
  id: string;
  badge: string;
  shortLabel: string;
  blurb: string;
  profile: CandidateProfile;
}

export const DEMO_CANDIDATE_PRESETS: DemoCandidatePreset[] = [
  {
    id: "fullstack-ai-builder",
    badge: "Preset 1 · Full-Stack AI",
    shortLabel: "Aarav Sharma (NIT Surathkal)",
    blurb:
      "Final-year B.Tech builder shipping Next.js, TypeScript, Python & MCP agent tools. Great fit for AI, DevTools & Career-Tech founders.",
    profile: {
      name: "Aarav Sharma",
      email: "aarav.sharma.demo@example.com",
      headline: "Founding Full-Stack AI Builder · NIT Surathkal · Open-Source Contributor",
      targetRole: "Founding Full-Stack AI Intern",
      preferredStages: ["Pre-Seed", "Seed", "Series A"],
      preferredCities: ["Bengaluru", "Pune"],
      openToRemote: true,
      education: [
        {
          institution: "NIT Surathkal (NITK)",
          degree: "B.Tech",
          field: "Computer Science & Engineering",
          gradYear: "2026",
        },
      ],
      pastCompanies: [
        {
          company: "Postman",
          role: "Software Engineering Intern",
          highlights: [
            "Built automated OpenAPI schema diffing widgets in TypeScript & React",
          ],
        },
        {
          company: "Open-Source Maintainer",
          role: "Contributor",
          highlights: [
            "Shipped 20+ merged PRs across TypeScript developer tooling repos",
          ],
        },
      ],
      skills: [
        "TypeScript",
        "Next.js",
        "React",
        "Tailwind CSS",
        "Node.js",
        "Python",
        "FastAPI",
        "PostgreSQL",
        "Redis",
        "LLMs",
        "AI Agents",
        "MCP & Tool Calling",
        "Chrome Extensions",
        "Open Source",
      ],
      interests: [
        "AI & Agents",
        "Developer Tools",
        "Career & Hiring Tech",
        "Consumer AI",
      ],
      projects: [
        {
          name: "AgentTrace CLI",
          summary:
            "Open-source TypeScript & MCP proxy that records multi-turn LLM tool calls and exports deterministic replay tests (420+ GitHub stars).",
          tech: ["TypeScript", "Next.js", "MCP & Tool Calling", "PostgreSQL"],
          url: "https://github.com/example/agenttrace",
        },
        {
          name: "MockFlow Chrome Extension",
          summary:
            "Zero-config browser interceptor for mocking GraphQL and REST responses locally, used weekly by 1,800+ frontend developers.",
          tech: ["TypeScript", "React", "Chrome Extensions"],
        },
      ],
      proofOfWorkOneLiner:
        "Built AgentTrace CLI (420+ GitHub stars) — an open-source MCP tool-call recorder and replay evaluator for TypeScript AI agents.",
      links: {
        github: "https://github.com/aarav-builds",
        linkedin: "https://linkedin.com/in/aarav-sharma-demo",
        portfolio: "https://aaravbuilds.dev",
      },
      sourceFileName: "Demo Preset — Full-Stack AI Builder",
      updatedAt: "2026-12-06T00:00:00.000Z",
    },
  },
  {
    id: "backend-fintech-systems",
    badge: "Preset 2 · Systems & Fintech",
    shortLabel: "Meera Nair (IIT Madras)",
    blurb:
      "Backend & infrastructure engineer (1.5 yrs, ex-Razorpay) focused on Go, ClickHouse, Kafka & Kubernetes. Great fit for Fintech & Cloud Infra.",
    profile: {
      name: "Meera Nair",
      email: "meera.nair.demo@example.com",
      headline: "Backend & Distributed Systems Engineer · IIT Madras · Ex-Razorpay",
      targetRole: "Backend & Distributed Systems Engineer",
      preferredStages: ["Seed", "Series A", "Series B"],
      preferredCities: ["Bengaluru", "Mumbai"],
      openToRemote: true,
      education: [
        {
          institution: "IIT Madras",
          degree: "B.Tech",
          field: "Electrical Engineering",
          gradYear: "2025",
        },
      ],
      pastCompanies: [
        {
          company: "Razorpay",
          role: "Software Development Engineer (Payments Infra)",
          highlights: [
            "Reduced UPI webhook tail latency p99 by 42% using Go worker pools and Kafka partitioning",
          ],
        },
        {
          company: "Microsoft",
          role: "SWE Intern (Azure Observability)",
          highlights: [
            "Implemented OpenTelemetry trace sampling rules for high-cardinality services",
          ],
        },
      ],
      skills: [
        "Go",
        "Rust",
        "Python",
        "Kubernetes",
        "Docker",
        "Kafka",
        "ClickHouse",
        "PostgreSQL",
        "OpenTelemetry",
        "Prometheus",
        "Linux eBPF",
        "Distributed Systems",
        "Payments & UPI",
        "AWS",
      ],
      interests: [
        "Fintech & Infra",
        "Data & Cloud Infra",
        "Developer Tools",
        "B2B SaaS",
      ],
      projects: [
        {
          name: "PulseIngest",
          summary:
            "High-cardinality OpenTelemetry metrics aggregator written in Go + ClickHouse handling 120k spans/sec on a single 4-vCPU node.",
          tech: ["Go", "ClickHouse", "OpenTelemetry", "Kubernetes"],
        },
        {
          name: "UPI Ledger Simulator",
          summary:
            "Fault-tolerant double-entry ledger benchmark with idempotent settlement replays and sub-15ms p99 verification.",
          tech: ["Go", "PostgreSQL", "Kafka", "Payments & UPI"],
        },
      ],
      proofOfWorkOneLiner:
        "Cut UPI webhook p99 latency by 42% at Razorpay and built PulseIngest — a Go + ClickHouse OpenTelemetry aggregator handling 120k spans/sec.",
      links: {
        github: "https://github.com/meera-systems",
        linkedin: "https://linkedin.com/in/meera-nair-demo",
      },
      sourceFileName: "Demo Preset — Systems & Fintech Engineer",
      updatedAt: "2026-12-06T00:00:00.000Z",
    },
  },
];
