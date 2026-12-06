# FoundrPath — AI Cold-Emailing & Founder Outreach Tool for Indian Startups

> Built for the **Proofr Founding Full-Stack Tech. Internship** assignment, inspired by [Mapped (mpped.com)](https://mpped.com) and re-imagined for engineers and builders reaching out to high-conviction startups in India.

## Overview

**FoundrPath** helps candidates go from a CV/profile to high-signal, fact-grounded cold outreach to Indian startup founders — with **zero API keys required** and a strict focus on frugality, data provenance, and honest product engineering.

### Core End-to-End Workflow
1. **Add Your Background** — Upload a CV (PDF/DOCX/TXT) or fill a guided builder profile; transparently extract editable structured facts (education, past companies, tech stack, projects, domain interests).
2. **Curated Indian Startups Database** — 35–40 real, manually sourced startups in India (AI, Developer Tools, Consumer AI, SaaS, Fintech, Career-Tech) with 50+ founders, public provenance links, and personal selection notes.
3. **Explainable Matching & Ranking** — Hybrid semantic + commonality-graph scoring ranks founders and shows *why* each person is relevant (`Your Fact ↔ Their Fact`).
4. **Founder Profile & Email Verification View** — Deep background view for each founder plus live, ToS-compliant email pattern inference and DNS MX/SPF/DMARC verification telemetry.
5. **Grounded Email Composer & Safe Test-Send** — Generates crisp (<120-word), anti-fluff cold emails strictly grounded in shared facts (with zero-key default composer + optional local Ollama / in-browser WebLLM open-source models). Hard safety guardrail blocks sending to real founders; supports safe test-send to yourself and a zero-key live SMTP preview sandbox (Ethereal).
6. **Outreach Tracker CRM** — Track status (`Draft` → `Sent (Test)` → `Follow-up Due` → `Replied` → `Call Booked` → `Archived`), sent message snapshots, follow-up drafts, notes, and funnel metrics.

## Architecture & Frugality Principles

- **Zero API Keys Required**: Runs end-to-end out of the box using open-source libraries, local/browser models, and standard DNS/SMTP protocols.
- **No Secrets in Repo**: All optional local overrides live in `.env.local` (gitignored); see [`.env.example`](./.env.example).
- **Safety by Construction**: Real founder emails are strictly blocked from dispatch during testing.
- **ToS-Compliant Sourcing**: All startup/founder records come from public directories, official company sites, founder blogs, and public GitHub profiles — no login-wall scraping.

## Project Roadmap & Detailed Plan

See the complete phase-by-phase engineering, data sourcing, email-verification economics, and delivery plan in [`docs/PLAN.md`](./docs/PLAN.md).

| Phase | Milestone | Status |
| :--- | :--- | :--- |
| **Phase 0** | Discovery (`mpped.com` audit), architecture, repo & Next.js scaffold | In Progress |
| **Phase 1** | Curated Indian startup & founder database + DNS/MX verification engine | Planned |
| **Phase 2** | CV upload (PDF/DOCX/TXT), guided profile & structured fact extraction | Planned |
| **Phase 3** | Hybrid semantic + commonality ranking engine & founder profile drawer | Planned |
| **Phase 4** | Grounded cold-email composer, open-source LLM adapters & safe test-send | Planned |
| **Phase 5** | Outreach Tracker CRM, Email Economics Lab & Mapped-inspired UI polish | Planned |
| **Phase 6** | Methodology Doc (all 9 required sections) & technical documentation | Planned |
| **Phase 7** | Free-tier deployment, E2E QA & final submission | Planned |

## Local Setup

*(Updated once Phase 0 scaffolding completes)*

```bash
git clone https://github.com/SawanTeja/proofr-cold-outreach.git
cd proofr-cold-outreach
pnpm install
pnpm dev
```

Open `http://localhost:3000`. No API keys or `.env` configuration needed.

## Documentation

- [Detailed Phased Plan (`docs/PLAN.md`)](./docs/PLAN.md)
- Methodology Doc (`docs/METHODOLOGY.md` — coming in Phase 6, mirrored to public Google Doc)

## Disclaimer

This tool was built strictly as a technical assignment prototype. **No real founders are emailed by this application.**
