# FoundrPath — AI Cold-Emailing & Founder Outreach Tool for Indian Startups

> Built for the **Proofr Founding Full-Stack Tech. Internship** assignment, inspired by [Mapped (mpped.com)](https://mpped.com) and re-imagined for builders reaching out to high-conviction startups in India.

**Zero API keys required · $0/month to run · Open-source & standard-protocol first · Hard safety guardrails (zero real founders emailed)**

---

## End-to-End Product Workflow

1. **Add Your Background (`My Background`)**
   - Upload a **PDF** (`unpdf`), **DOCX** (`mammoth`), or **TXT/Markdown** CV (stateless, in-memory, max 5 MB), paste raw bio text, or load one of **2 contrasting 1-click demo presets** (*Full-Stack AI Builder, NIT Surathkal* vs *Systems & Fintech Engineer, IIT Madras*).
   - Transparently extracts Indian colleges (40+ IIT/NIT/IIIT/BITS/DTU/PICT normalizers), past companies, 60+ word-boundary skills, domain interests, and shipped projects into **editable fact chips** + guided calibration answers.

2. **Curated Indian Startup & Founder Database (`data/startups.json` & `data/founders.json`)**
   - **38 real, fact-checked Indian startups** and **70 verified founders** across 7 sectors (`AI & Agents`, `Developer Tools`, `Consumer AI`, `Career & Hiring Tech`, `Fintech & Infra`, `B2B SaaS`, `Data & Cloud Infra`).
   - 100% ToS-compliant public sourcing with provenance `sourceUrls[]`, curated `whyWorkHere` theses, and live DNS MX/SPF/DMARC audit telemetry (**38/38 valid MX · 89.5% Google Workspace · 92.1% SPF · 97.4% DMARC**).

3. **Explainable Hybrid Ranking & Profile Drawer (`Discover Founders`)**
   - 5-signal auditable scorer (`Semantic /30`, `Stack & Role /25`, `Domain /20`, `Shared Network /15`, `Stage & Location /10`) ranks all 70 founders in **~25ms** and surfaces explicit `Your Fact ↔ Founder Fact` evidence pairs.
   - Mapped-inspired **Slide-Over Founder Profile Drawer** with score breakdown bars, commonality matrix, career timeline, startup snapshot, `Prev`/`Next` navigation, and an in-drawer **Run Live DNS Check** button.

4. **Fact-Grounded Email Composer & Safe Test-Send**
   - Drafts concise (<115-word), zero-cliché emails across **3 outreach angles** (`Proof-of-Work Builder`, `Shared Background`, `Product & Milestone`) strictly grounded in verified commonalities.
   - Includes a **live quality & 16-phrase AI-slop linter**, 1-click `+ Weave` fact insertion, and automatic local **Ollama** open-source LLM detection (`127.0.0.1:11434`).
   - **Hard Server-Side Safety Lock**: Blocks all 38 curated startup domains (`HTTP 403`). Supports zero-setup **Ethereal Live SMTP Sandbox** (returns clickable live MIME preview URL), optional local **Self-SMTP** (to your own inbox only), and self-`mailto:`.

5. **Outreach Tracker CRM & Email Discovery Lab**
   - **Outreach Tracker**: 6-stage clickable funnel (`Draft Ready` → `Sent (Test)` → `Follow-up Due` → `Replied` → `Call Booked` → `Archived`), live reply-rate metric, inline notes, follow-up scheduler, 1-click 35-word **4-day follow-up bump** sender, sent snapshot archive, 1-click sample pipeline seeder, and CSV export.
   - **Email Discovery Lab**: Live DNS MX/SPF/DMARC inspector, empirical audit dashboard across all 38 startups, and an interactive **Cost per 1,000 Founders Calculator** (DIY Open-Source ~$1.25/1k · Hybrid Production ~$6.40/1k · Commercial SaaS ~$78.00/1k).

---

## Quick Local Setup (Zero API Keys)

```bash
git clone https://github.com/SawanTeja/proofr-cold-outreach.git
cd proofr-cold-outreach
pnpm install
pnpm dev
```

Open `http://localhost:3000`. **No `.env` file or API keys are needed.**

### One-Click Free Deployment (Vercel Hobby Tier — $0/mo)

Import `SawanTeja/proofr-cold-outreach` on [Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FSawanTeja%2Fproofr-cold-outreach) and click **Deploy** — zero environment variables required (`vercel.json` is preconfigured).

### Optional Local Enhancements (Never Committed to Git)
Copy `.env.example` to `.env.local` only if you want to enable:
- **Local Open-Source LLM (Ollama)**: Run `ollama pull qwen2.5:7b` locally — FoundrPath auto-detects `http://127.0.0.1:11434`.
- **Local Self-SMTP**: Configure `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, and `TEST_RECIPIENT_EMAIL` to deliver real test emails strictly to your own inbox.

---

## Verification & Test Scripts

```bash
pnpm data:validate   # Zod v4 schema + referential integrity check (38 startups, 70 founders)
pnpm data:audit      # Live DNS MX/SPF/DMARC audit across all 38 startup domains
pnpm test:cv         # Indian CV extractor unit tests & false-positive checks
pnpm test:matcher    # Hybrid ranking contrast tests across contrasting candidate presets
pnpm test:composer   # Word-count, grounded-fact, CTA, and anti-slop cliché linter tests
pnpm test:e2e        # Live 6-step E2E HTTP QA against compiled production server (incl. 403 Safety Lock & Ethereal send)
pnpm typecheck       # Strict TypeScript check
pnpm lint            # Next.js ESLint check
pnpm build           # Production build check
pnpm test:all        # Run every validation, unit test, lint, production build & live E2E check end-to-end
```

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript 5.9, Tailwind CSS v4
- **Validation & Persistence**: Zod v4, versioned JSON datasets, client-side `localStorage`
- **Parsing & Protocols**: `unpdf` (PDF), `mammoth` (DOCX), Node `dns/promises` (MX/SPF/DMARC), `nodemailer` + Ethereal SMTP

---

## Documentation

- **Methodology Doc (All 9 Required Headings)**: [`docs/METHODOLOGY.md`](./docs/METHODOLOGY.md)
- **Phased Engineering Plan**: [`docs/PLAN.md`](./docs/PLAN.md)
- **Submission Form Prep Notes**: [`docs/SUBMISSION_NOTES.md`](./docs/SUBMISSION_NOTES.md)

### Phase Status

| Phase | Milestone | Status |
| :--- | :--- | :--- |
| **Phase 0** | Discovery, architecture, Zod schemas & Next.js scaffold | Done |
| **Phase 1** | Curated 38 Indian startups / 70 founders + live DNS MX/SPF/DMARC engine | Done |
| **Phase 2** | PDF/DOCX/TXT CV upload, Indian-context fact extractor & editable chips | Done |
| **Phase 3** | Hybrid semantic + commonality ranking engine & Slide-Over Profile Drawer | Done |
| **Phase 4** | Grounded cold-email composer, anti-slop linter, Ollama & safe test-send | Done |
| **Phase 5** | Outreach Tracker CRM, follow-up bumps, CSV export & UI polish | Done |
| **Phase 6** | 9-section Methodology Doc, finalized README & Tally prep notes | Done |
| **Phase 7** | Live E2E production QA, secret scan, Vercel config & submission prep | Done |

---

## Safety Disclaimer

This prototype was built strictly for a technical assignment. **No real startup founders are emailed by this application** — all 38 curated startup domains are blocked server-side in `/api/send-test-email`.
