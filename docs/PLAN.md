# FoundrPath — In-Depth Assignment Execution Plan

> **Assignment**: Proofr Founding Full-Stack Tech. Internship — Build a Cold-Emailing Tool for Indian Startups (Reference: `mpped.com`)  
> **Deadline**: Monday, 7 December 2026, 6:00 PM IST  
> **Submission Form**: `https://tally.so/r/KplXXz`  
> **Core Mandate**: End-to-end working product on a real Indian startup sample, zero API keys required, frugal open-source stack, credible founder email discovery & per-1,000 cost model, strong Mapped-inspired UI/UX, and a sharp 9-section Methodology Doc.

---

## 1. Strategic Product & Architecture Decisions

### 1.1 Product Positioning
- **Working Product Name**: **FoundrPath** (original identity — inspired by Mapped's calm, high-signal UX without copying it).
- **Target Persona**: Ambitious Indian engineers, product builders, and interns/new grads reaching out directly to founders of high-growth, high-craft Indian startups (Pre-seed to Series B + elite bootstrapped companies).
- **Why Cold Outreach Fails Today**: Candidates spray generic ChatGPT templates ("I hope this email finds you well, I am deeply passionate about your innovative mission...") to unverified addresses. Founders delete these in 2 seconds.
- **Our Core Bet (Evidence-Backed Outreach)**: Extract concrete, verifiable facts from the candidate's CV and compute an explicit **Commonality Graph** against curated founder/startup profiles (`CandidateFact ↔ FounderFact`). Every ranked match and every drafted email is grounded in those verified facts — eliminating AI fluff and hallucination while keeping emails under 120 words.

### 1.2 Tech Stack (Frugal, Zero-Key, Instant Free Deployment)
| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Full-Stack Framework** | **Next.js (App Router) + TypeScript** | Single repo for UI + server API routes (PDF/DOCX parsing, live DNS/MX lookups, SMTP test-send). Deploys to Vercel Free Tier in 2 minutes. |
| **Styling & UI** | **Tailwind CSS v4 + Lucide Icons + Headless Primitives** | High-craft light aesthetic (Linear / Attio / Mapped spirit): crisp borders, high legibility, slide-over drawers, zero heavy UI bloat. |
| **Curated Startup Data** | **Versioned JSON + Zod Schemas** (`data/startups.json`, `data/founders.json`) | Auditable, diffable in Git, zero paid DB hosting, zero cold-start latency, 100% reproducible for evaluators. |
| **User Workspace State** | **Client-Side IndexedDB / `localStorage` + JSON Export/Import** | Zero signup wall for evaluators, automatic per-browser isolation (evaluators testing the hosted link don't clobber each other's CRM tracker), $0 database cost. |
| **CV Parsing (Zero-Key)** | **`unpdf` / `pdf-parse` (PDF) + `mammoth` (DOCX) + Structured Fact Extractor** | Real binary CV parsing on Node API route + transparent Indian-context ontology (IIT/NIT/IIIT/BITS/DU/etc., 250+ tech/product skills, company & project extraction). |
| **Matching & Semantic AI (Zero-Key)** | **Hybrid Scorer**: Open-source **`Xenova/all-MiniLM-L6-v2`** embeddings (client/local ONNX via `@huggingface/transformers`, precomputed founder vectors) + **BM25 / Ontology / Commonality Graph** | Real semantic similarity with $0 API cost and zero serverless timeout risk; falls back instantaneously to BM25 + graph signals while embeddings load. |
| **Email Generation (Zero-Key + Open-Source LLM)** | **3-Tier Provider Architecture**: <br>1. **Instant Grounded NLG Engine** (default, <50ms, 0 keys, 0 hallucinations) <br>2. **Local Ollama Adapter** (`qwen2.5:7b` / `llama3.2:3b`, auto-detected locally) <br>3. **In-Browser WebLLM Adapter** (optional WebGPU open-source model) | Guarantees 100% reliability on hosted free tier with zero API keys, while showcasing genuine open-source LLM integration when available. |
| **Email Verification (Live, Free)** | **Node `dns/promises` (`resolveMx`, `resolveTxt`) + Pattern Inference + Public Signal Heuristics** | Live MX, SPF, DMARC, and mail-provider detection (Google Workspace / M365 / Zoho) on real Indian startup domains at $0 cost. |
| **Safe Test-Send** | **Nodemailer + Zero-Key Ethereal SMTP Sandbox + Optional Local Self-SMTP + `mailto:` Fallback** | Hard server-side lock prevents emailing real founders. Evaluators get a real live SMTP send with a clickable Ethereal preview link without configuring credentials; user can also test-send to their own inbox. |
| **Hosting** | **Vercel Hobby Tier ($0/mo)** | Zero cost, HTTPS, global CDN, instant GitHub auto-deploy. |

---

## 2. Phase-by-Phase Execution Plan

> **Time Budget**: ~15 active engineering hours spread across Sunday evening (Dec 6) and Monday morning/afternoon (Dec 7), leaving sleep + a hard 30-minute submission buffer before **Monday, 7 Dec 2026, 6:00 PM IST**.

---

### Phase 0: Discovery, Reference Audit & Project Scaffolding
**Target Window**: Sunday, Dec 6 — 6:30 PM to 7:45 PM IST (~1.25 hrs)

#### Objectives
- Audit `https://mpped.com` directly (sign up for free, walk every screen: onboarding, ranked feed, profile view, email composer, outreach tracker) and log exact UX strengths & friction points to improve upon.
- Initialize Git repository, publish public repo on GitHub (`SawanTeja/proofr-cold-outreach`), and scaffold Next.js + TypeScript + Tailwind v4 with strict linting, Zod validation, and clean folder architecture.

#### Deliverables
- [x] Git repository initialized and published publicly on GitHub (`SawanTeja/proofr-cold-outreach`)
- [x] `README.md`, `.gitignore`, `.env.example`, and `docs/PLAN.md` committed
- [x] Next.js App Router scaffolded (`src/app`, `src/components`, `src/lib`, `data/`) with TypeScript, Zod v4 domain schemas, and verified production build
- [x] Design tokens configured in `src/app/globals.css` (Inter + JetBrains Mono, refined light palette, semantic status tokens) and Mapped-inspired `AppShell` built
- [ ] Optional: Add personal walkthrough notes after clicking through `https://mpped.com`

#### Planned Folder Structure
```text
├── data/
│   ├── startups.json              # 35-40 curated Indian startups (verified public metadata)
│   ├── founders.json              # 50+ founders linked to startups (education, past cos, hooks)
│   ├── embeddings.json            # Precomputed MiniLM-L6-v2 founder+startup vectors
│   └── email-audit-report.json    # Real empirical DNS/MX/SPF audit across curated domains
├── scripts/
│   ├── validate-data.ts           # Zod schema integrity + dedup + link check
│   ├── audit-domains.ts           # Real DNS MX/SPF/DMARC audit across all curated startups
│   └── precompute-embeddings.ts   # Generates offline open-source MiniLM embeddings
├── src/
│   ├── app/
│   │   ├── page.tsx               # Main app shell (workspace tabs / onboarding gate)
│   │   └── api/
│   │       ├── parse-cv/route.ts        # PDF/DOCX/TXT text + structured fact extraction
│   │       ├── verify-email/route.ts    # Live pattern inference + DNS MX/SPF/DMARC verifier
│   │       ├── draft-email/route.ts     # Grounded composer + Ollama open-source LLM bridge
│   │       └── send-test-email/route.ts # Safety-locked test-send (Ethereal / self-SMTP)
│   ├── components/
│   │   ├── layout/                # Sidebar/TopNav, Workspace Switcher, Safety Mode Banner
│   │   ├── onboarding/            # CV dropzone, Guided Q&A, Editable Fact Chips
│   │   ├── discovery/             # Ranked Founder Cards, Filters, Match Rationale Badges
│   │   ├── profile/               # Slide-over Founder & Startup Drawer, Commonality Matrix
│   │   ├── composer/              # Split Email Editor, Angle Selector, Anti-Slop Linter, Test-Send
│   │   ├── tracker/               # Outreach Pipeline CRM (Table + Status Pills + Follow-up)
│   │   └── email-lab/             # Live Email Discovery Inspector + Cost-per-1,000 Calculator
│   └── lib/
│       ├── schemas.ts             # Zod types for Candidate, Startup, Founder, Match, Outreach
│       ├── cv-extractor.ts        # Indian-context CV parser & structured fact ontology
│       ├── matcher.ts             # Hybrid Semantic + Commonality Graph ranking engine
│       ├── email-finder.ts        # Pattern generator, DNS/MX/SPF checker & confidence scorer
│       ├── email-composer.ts      # Fact-grounded NLG, anti-fluff linter & Ollama adapter
│       └── storage.ts             # Client persistence (localStorage/IndexedDB + JSON export)
└── docs/
    ├── PLAN.md                    # This plan
    └── METHODOLOGY.md             # Full 9-section Methodology Doc (ready for Google Docs)
```

---

### Phase 1: Curated Indian Startups Database & Real Email Verification Engine
**Target Window**: Sunday, Dec 6 — 7:45 PM to 10:15 PM IST (~2.5 hrs)

#### Objectives
Build a high-conviction, hand-curated dataset of **35–40 real Indian startups** (covering **50+ founders**) that a founding full-stack/AI engineer would genuinely want to work at, plus a real, working, ToS-compliant email discovery & verification engine.

#### 1A. Database Selection Thesis (How We Pick Startups)
Instead of dumping 500 random companies from a scraped CSV, we apply an intentional **Founding Engineer Selection Filter**:
1. **Product-Led & Technical Depth**: Building real consumer AI, developer tools, agentic workflows, infra, vertical AI, fintech, or career-tech.
2. **High-Agency Team Stage**: Primarily Pre-seed to Series B (plus select standout high-craft bootstrapped/growth-stage companies) where a cold email to a founder actually lands on the decision-maker's desk.
3. **Strong Backing or Traction Signals**: YC India batches, Peak XV Surge, Accel Atoms, Lightspeed, Blume Ventures, Matrix/Z47, Elevation, or visible open-source/community traction.
4. **Geographic Spread Across India**: Bengaluru, Delhi NCR (Gurugram/Noida), Mumbai, Hyderabad, Pune, and India-remote.
5. **100% ToS-Compliant Public Sourcing**: Official company sites, YC public company directory, official press announcements (Inc42/Entrackr/TechCrunch headlines), public GitHub organizations, founder blogs/podcasts, and public profiles — every record carries a `source_urls` provenance array.

#### Target Vertical Mix (~36–40 Startups, ~50–55 Founders)
- **AI, Agents & DevTools (~12 startups)**: e.g., Sarvam AI, Composio, Smallest.ai, Portkey, Maxim AI, TrueFoundry, Emergent, Neysa, Rocket/DhiWise, Supermemory, TestSprite/QA-AI, Requestly/Hoppscotch-style Indian devtools.
- **Consumer AI, Creator & Career-Tech (~8 startups)**: e.g., Peerlist, Topmate, Weekday, Proofr-adjacent/hiring-tech, Kula, Cutshort, Leap Scholar, Seekho/Kuku.
- **Fintech, Payments & Infra (~8 startups)**: e.g., Setu, Decentro, Hyperface, Jar, Plum, Jupiter, Fi, Razorpay-alumni infra startups, Karbon/Kodo.
- **SaaS, Data & Automation (~8–10 startups)**: e.g., Postman-alumni / Freshworks-alumni SaaS, Rocketlane, Sprinto, Spendflo, DevRev (India engineering), Appsmith, ToolJet, Atomicwork, Hevo Data.

*(Every startup & founder entry will be manually fact-checked during Phase 1 so there are zero hallucinated founders, wrong degrees, or stale/shut-down companies.)*

#### 1B. Data Schema (`Startup` & `Founder`)
- **Startup**: `id`, `name`, `domain`, `website`, `tagline`, `description`, `sector`, `subSectors[]`, `stage`, `city`, `remoteFriendly`, `foundedYear`, `teamSizeBand`, `investors[]`, `techStack[]`, `hiringRoles[]`, `whyWorkHere` (authentic personal thesis), `recentMilestone`, `sourceUrls[]`.
- **Founder**: `id`, `startupId`, `name`, `role`, `isTechnical`, `education[]` (`institution`, `degree`, `field`, `gradYear`), `pastCompanies[]` (`company`, `role`), `skills[]`, `domains[]`, `interests[]`, `bio`, `notableHooks[]` (public podcast, blog post, GitHub repo, launch thread), `links` (`linkedin`, `twitter`, `github`, `website`), `emailDiscovery` (`inferredPattern`, `candidateEmails[]`, `publicEmailFound?`, `mxProvider`, `mxValid`, `spfValid`, `dmarcPolicy`, `confidenceScore`, `verificationTier`).

#### 1C. Email Discovery & Verification Waterfall (`lib/email-finder.ts`)
1. **Domain Hygiene**: Normalize company domain, validate non-parked domain.
2. **Public OSINT Layer (Zero-Cost, ToS-Safe)**:
   - Public GitHub commit author metadata for technical founders (via public GitHub API).
   - Company public pages (`/contact`, `/about`, `/team`, `/careers`, `/.well-known/security.txt`).
3. **Pattern Inference**: Rank top 6 startup email patterns (`first@`, `first.last@`, `flast@`, `firstlast@`, `first_last@`, `last@`) weighted by company size & observed domain pattern.
4. **Live Free DNS Verification (`dns/promises`)**:
   - `resolveMx(domain)` → verifies mail server exists and identifies provider (`Google Workspace`, `Microsoft 365`, `Zoho Mail`, `Proton`, `Fastmail`, `Custom`).
   - `resolveTxt(domain)` & `_dmarc.{domain}` → checks SPF (`v=spf1`) and DMARC (`v=DMARC1`) policies to validate domain email legitimacy.
5. **Catch-All Awareness & Honest Confidence Scoring**:
   - Explicitly flags Google Workspace / Cloudflare-routed catch-all behavior instead of faking "100% verified".
   - Computes transparent 0–100 confidence score + tier (`Publicly Confirmed`, `High-Confidence Pattern + Valid MX`, `Pattern Inferred (Catch-All Likely)`, `Needs SMTP/API Check`).
6. **Empirical Benchmark Script (`scripts/audit-domains.ts`)**:
   - Runs live DNS MX/SPF/DMARC verification across all 35–40 curated startups and writes `data/email-audit-report.json` with real empirical metrics to cite directly in the Methodology Doc!

#### Deliverables
- [x] `data/startups.json` (38 fact-checked Indian startups across 7 sectors)
- [x] `data/founders.json` (70 verified founders with rich matching hooks & live DNS telemetry)
- [x] `scripts/validate-data.ts` passing with 0 errors
- [x] `lib/email-finder.ts` + `POST /api/verify-email` + `scripts/audit-domains.ts` producing real `data/email-audit-report.json` (38/38 valid MX, 89.5% Google Workspace, 92.1% SPF, 97.4% DMARC)

---

### Phase 2: Candidate Onboarding, CV Parser & Structured Fact Extraction
**Target Window**: Sunday, Dec 6 — 10:15 PM to 12:15 AM IST (~2 hrs)

#### Objectives
Deliver a frictionless Mapped-style onboarding flow where a user uploads their CV (PDF, DOCX, or plain text) OR pastes a LinkedIn/bio summary, answers 4 high-signal preference questions, and immediately sees the **exact structured facts** the system will use for matching and email grounding.

#### Features
1. **Multi-Format CV Upload (`POST /api/parse-cv`)**:
   - Drag-and-drop PDF (`.pdf`), Word (`.docx`), or text (`.txt` / `.md`) upload (max 5MB, parsed purely in memory — zero file storage cost, privacy-first!).
   - Also supports pasting raw resume/bio text directly.
2. **1-Click Demo Candidate Profiles** (Huge UX win for evaluators!):
   - *"Full-Stack AI Builder (Final-Year B.Tech)"* — so an evaluator can test the entire app in 3 seconds without uploading their own resume, while still being able to upload any real PDF CV!
   - *"Backend & Fintech Engineer (1 yr exp)"* — lets evaluators immediately see rankings shift dynamically when the candidate's background changes!
3. **Structured Fact Extraction (`lib/cv-extractor.ts`)**:
   - Extracts:
     - **Education**: College/University (normalized Indian college aliases: IITs, NITs, IIITs, BITS, DTU, NSUT, VIT, SRM, Manipal, DU, Tier-1/2 aliases), degree, branch, graduation year.
     - **Past Companies & Internships**: Organization names, roles, durations.
     - **Technical & Product Skills**: Matched against a curated 250+ skill ontology (TypeScript, Next.js, React, Python, Go, Rust, PyTorch, LangChain, Postgres, Redis, Docker, AWS, Product Design, Growth, etc.).
     - **Domain Interests**: AI/Agents, DevTools, Fintech, Consumer, SaaS, Infra, Hiring/Career-Tech.
     - **Proof-of-Work Highlights**: Top 2–3 concrete shipped projects/metrics extracted from bullet points (used directly as the "hook" in cold emails!).
4. **Guided Calibration Answers (4 Fast Inputs)**:
   - Target Role (e.g., *Founding Full-Stack Intern*, *AI Engineer*, *Product Engineer*, *Backend Engineer*)
   - Preferred Startup Stage (Pre-seed / Seed / Series A / Any)
   - Preferred Cities / Remote
   - One-Line Proof-of-Work ("What's the coolest thing you've shipped?")
5. **Transparent Editable Fact Chips**:
   - Users can add, edit, or delete any extracted skill, college, past company, or project before matching — making AI extraction transparent and controllable.

#### Deliverables
- [x] `POST /api/parse-cv` working reliably on real PDFs (`unpdf`), DOCXs (`mammoth`), and pasted text
- [x] `lib/cv-extractor.ts` with automated Indian resume unit tests (`pnpm test:cv`)
- [x] Polished `BackgroundWorkspace` onboarding view + 2 one-click demo candidate presets + client persistence (`lib/storage.ts`)

---

### Phase 3: Hybrid Semantic Matching Engine, Ranked Feed & Founder Profile Drawer
**Target Window**: Monday, Dec 7 — 8:00 AM to 10:30 AM IST (~2.5 hrs)

#### Objectives
Compute transparent, accurate, explainable founder rankings and present them in a clean, fast Mapped-inspired discovery workspace with a rich Founder & Startup Profile Drawer.

#### 3A. Explainable Hybrid Ranking Formula (`lib/matcher.ts`)
Every `(Candidate, Founder + Startup)` pair gets a composite score out of **100** composed of **6 auditable signals**:

| Signal | Weight | How It's Computed |
| :--- | :---: | :--- |
| **1. Semantic Alignment** | **30%** | Cosine similarity between candidate profile embedding & founder+startup embedding (`Xenova/all-MiniLM-L6-v2` 384-dim open-source vectors, precomputed for founders; instant TF-IDF+cosine fallback while model warms up). |
| **2. Tech Stack & Role Fit** | **25%** | Overlap between candidate's extracted skills & startup's `techStack` + target role alignment with `hiringRoles`. |
| **3. Domain & Thesis Overlap** | **20%** | Match between candidate's projects/interests and startup's `sector` / `subSectors` / founder `domains`. |
| **4. Shared Background / Network** | **15%** | Exact or tier/ecosystem matches: same alma mater (strong boost!), same city/region, shared past company/alumni network (e.g., ex-Flipkart/Razorpay/Postman/IIT ecosystem), or similar builder trajectory. |
| **5. Stage & Location Preference** | **10%** | Exact match on user's preferred startup stage (Pre-seed/Seed/Series A) and city/remote preference. |
| **Explainability Guarantee** | — | Outputs an ordered array of **`CommonalityEdge` objects**: `{ category, label, candidateFact, founderFact, weight, emailHook }` so both the UI and the email composer know *exact* shared facts. |

#### 3B. Ranked People Discovery UI
- Ranked list/cards sorted by Match Score (with score ring/pill, e.g., `92% Match`).
- Each row/card displays:
  - Founder Name, Role, Company Name, Stage & Investor pill (e.g., `YC W24 · Seed · Bengaluru`)
  - Top 2–3 **Shared Commonality Badges** (e.g., `Shared Stack: Next.js + TS`, `Domain: Consumer AI`, `Same Ecosystem: NIT/IIT`)
  - Concise 1-sentence **"Why Relevant"** summary
  - Email Verification confidence pill + Outreach status badge
  - Quick actions: `View Profile` | `Draft Email`
- Fast client-side filters: Search, Sector, Stage, City, Technical Founder only, Outreach Status, Sort by Match Score / Stage / Verification Confidence.

#### 3C. Founder & Startup Profile Drawer (Mapped-Inspired Slide-Over)
- Clean right-hand slide-over drawer (keeps user context in the ranked list without harsh page reloads):
  - **Founder Header**: Name, role, startup, verified public links (LinkedIn, X/Twitter, GitHub, Website), Match Score breakdown bar.
  - **"What You Have in Common" Matrix**: Side-by-side evidence cards (`Your Background` ↔ `Founder / Startup Signal`).
  - **Experience & Education Timeline**: Education, past companies, notable public work/podcasts/repos.
  - **Company Brief**: Mission, funding/investors, tech stack, recent milestone, *"Why work here"* thesis, source links.
  - **Live Email Discovery Panel**: Inferred email pattern (masked for safety, e.g., `a***@company.ai`), clickable **"Run Live DNS/MX Check"** button calling `POST /api/verify-email` to inspect live MX provider, SPF, DMARC, and confidence rationale.
  - Primary CTA: **"Draft Personalized Email →"**.

#### Deliverables
- [x] `lib/semantic.ts` — 0ms corpus-IDF + domain-concept semantic vector engine (zero API keys, zero serverless cold-start bloat)
- [x] `lib/matcher.ts` + `scripts/test-matcher.ts` (`pnpm test:matcher`) returning deterministic, explainable `RankedFounder[]` in ~26ms with zero top-5 overlap across contrasting candidate presets
- [x] Ranked Discovery View (`FounderDiscoveryFeed.tsx`) + Multi-Facet Filter Bar + Mapped-inspired Slide-Over Profile Drawer (`FounderProfileDrawer.tsx`) with live DNS verification

---

### Phase 4: Grounded Cold-Email Composer, Open-Source LLM Adapters & Safe Test-Send
**Target Window**: Monday, Dec 7 — 10:30 AM to 1:00 PM IST (~2.5 hrs)

#### Objectives
Build the signature experience of the product: drafting short, hyper-specific, zero-fluff cold emails strictly grounded in shared facts, letting the user inspect/edit/regenerate with different angles or open-source LLMs, and safely sending a real test email.

#### 4A. Anti-Hallucination Grounded Email Composer (`lib/email-composer.ts`)
- **Strict Fact-Grounding**: The composer receives ONLY verified `CommonalityEdge[]` + candidate's concrete proof-of-work + founder's real milestone/hook. It never invents fake funding rounds, fake alumni ties, or generic praise.
- **3 Selectable Outreach Angles**:
  1. **Builder / Proof-of-Work** (lead with something relevant you built + tie directly to their product/stack)
  2. **Shared Background / Warm Hook** (lead with shared college, past company, or domain overlap)
  3. **Concise Product Observation** (specific observation about their recent milestone + low-friction 10-min ask)
- **3 Zero-API-Key Generation Engines**:
  - **Grounded Engine (Instant, Default)**: Fact-driven NLG with natural sentence variation, 0 API keys, <50ms latency, 100% deterministic factuality.
  - **Local Ollama (Open-Source LLM)**: Auto-detects `http://127.0.0.1:11434` (`qwen2.5:7b` / `llama3.2:3b` / `gemma3:4b`) via `POST /api/draft-email` with a tight system prompt enforcing <=115 words and fact-only citations.
  - **In-Browser WebLLM (Optional Open-Source WebGPU Toggle)**: Lets users with WebGPU optionally refine emails right in the browser with an open-source model at $0 server cost.
- **Built-In Cold-Email Quality Linter (Live Feedback)**:
  - **Word Count Meter**: Green `60–115 words`, Amber `116–145`, Red `>145`.
  - **AI-Slop Detector**: Flags banned phrases (*"I hope this email finds you well"*, *"passionate"*, *"synergy"*, *"thrilled to"*, *"esteemed organization"*, *"leverage my skills"*).
  - **Fact Grounding Pills**: Highlights which exact facts from your CV and the founder's profile appear in the draft.
  - **Low-Friction CTA Check**: Checks that the closing ask is short and concrete.

#### 4B. Safety-First Test-Send Architecture (`POST /api/send-test-email`)
- **Hard Safety Guardrail (Non-Negotiable)**:
  - Persistent subtle banner in the Composer: *"Test Mode Locked — Real founder addresses are blocked. Emails are only sent to your own test address or the live preview sandbox."*
  - Server-side validation **strictly rejects** any attempt to dispatch to a curated startup domain.
- **3 Delivery Options for Seamless Testing**:
  1. **Zero-Key Live SMTP Sandbox (Ethereal Email — Default on Hosted Demo)**: Uses `nodemailer.createTestAccount()` + real SMTP transmission, returning a real clickable **`ethereal.email/message/...` preview URL** so any evaluator can inspect the delivered MIME email (headers, subject, body) with zero setup!
  2. **Real Test-Send to Your Own Inbox**: User enters their own email address + optional local `.env.local` SMTP credentials (e.g., Gmail App Password) → sends a real email straight to their own Gmail so they can verify end-to-end delivery!
  3. **Copy / Open in Default Mail Client (`mailto:`)**: Instant one-click fallback.
- Sending automatically logs a snapshot into the **Outreach Tracker CRM** (`Sent (Test)` + timestamp + preview URL).

#### Deliverables
- [x] `lib/email-composer.ts` + `POST /api/draft-email` (Zero-Key Grounded Engine + Local Ollama auto-detect + anti-slop linter + `pnpm test:composer`)
- [x] `POST /api/send-test-email` (Hard server-side 38-domain safety block + Zero-Key Ethereal SMTP sandbox + optional local self-SMTP)
- [x] Split-pane `EmailComposerModal.tsx` with Angle Selector, Word/Slop Linter, 1-click Fact Weaving, Safe Test-Send receipt & auto-logging to Outreach Tracker

---

### Phase 5: Outreach Tracker CRM, Email Economics Lab & UI/UX Polish
**Target Window**: Monday, Dec 7 — 1:00 PM to 3:00 PM IST (~2 hrs)

#### Objectives
Close the full Mapped workflow loop with a crisp Outreach Tracker CRM, expose our email-finding & per-1,000 cost analysis interactively in the UI, and elevate the overall visual craft.

#### 5A. Outreach Tracker CRM
- **KPI Funnel Strip**: `Tracked` | `Draft Ready` | `Test Sent` | `Follow-Up Due` | `Replied` | `Call Booked`.
- **Interactive Pipeline Table & Status Pills**:
  - One-click status progression (`Draft` → `Sent (Test)` → `Follow-Up Due` → `Replied` → `Call Booked` → `Archived`).
  - Inline editable **Notes** (e.g., *"Founder replied on X, asked for GitHub link"*).
  - **Next Follow-Up Date** (auto-suggested +4 days after send) + **1-Click Follow-Up Bump Draft** (generates a crisp 35-word reply bump referencing the original thread).
  - **Sent Snapshot Viewer**: Click any row to inspect the exact subject/body sent + Ethereal preview link.
  - **Export CSV**: Clean download of the outreach pipeline.

#### 5B. Email Discovery & Unit Economics Lab (High-Signal Bonus View)
- A dedicated tab/modal inside the app where evaluators can:
  - Enter any domain + founder name (or pick a startup from the curated DB) and run a **Live DNS MX + SPF + DMARC + Pattern Inference Check** in real time.
  - View the **Empirical Audit Summary** of our curated Indian startups database (actual % Google Workspace vs M365 vs Zoho, % valid MX, % SPF/DMARC configured).
  - Interact with a **Cost per 1,000 Founders Calculator** comparing:
    - *Tier A (Frugal Open-Source / DIY Waterfall)*: ~$0.50–$2.00 / 1,000 founders
    - *Tier B (Hybrid Production: DIY DNS/OSINT + Selective Bulk Verification)*: ~$3.50–$11.00 / 1,000 founders
    - *Tier C (Commercial All-in-One SaaS: Apollo/Hunter/ZeroBounce)*: ~$50–$120 / 1,000 founders

#### 5C. UI/UX Polish Pass (Mapped Spirit)
- Clean, calm typography (`Inter` + `JetBrains Mono`), generous whitespace, crisp `1px` borders, subtle hover states.
- Smooth responsive layout (desktop-first 2-pane productivity feel, clean mobile/tablet fallback).
- Clear empty states, skeleton loaders, toast confirmations, and keyboard polish (`Esc` to close drawer, `/` to focus search).

#### Deliverables
- [x] Outreach Tracker CRM (`OutreachTrackerWorkspace.tsx`) with 6-stage clickable KPI funnel, reply-rate metric, status transitions, follow-up bump sender, sent archive, sample pipeline seeder & CSV export
- [x] Interactive Email Discovery & Per-1,000 Economics Lab (`EmailDiscoveryLab.tsx`)
- [x] Full visual polish pass across all 4 core workspace tabs, semantic status pills, and seamless Composer → Tracker transitions

---

### Phase 6: Methodology Doc (All 9 Headings) & Repository Documentation
**Target Window**: Monday, Dec 7 — 3:00 PM to 4:30 PM IST (~1.5 hrs)

#### Objectives
Write a crisp, high-judgment **Methodology Doc** (`docs/METHODOLOGY.md`, then copied to a clean **public Google Doc**) using the **exact 9 required headings in exact order**:

1. **Approach**: Problem framing (why cold outreach fails for candidates & founders), what we built, key insights from Mapped (`mpped.com`), and how we went from a minimal brief to an evidence-grounded product.
2. **Data sourcing**: Selection thesis for Indian startups we genuinely want to work at, exact count & vertical breakdown, ToS-compliant public sourcing workflow, and schema provenance.
3. **Email-finding method**: Step-by-step waterfall (domain hygiene → public OSINT/GitHub → pattern inference → DNS MX/SPF/DMARC → catch-all detection → selective verification), **real empirical results from running our script on our curated dataset**, and transparent **cost per 1,000 founders** across DIY, Hybrid, and Commercial tiers (including honest port-25 & catch-all realities).
4. **Matching and personalisation**: Hybrid ranking formula (semantic `all-MiniLM-L6-v2` + commonality graph weights), bipartite fact-grounding to prevent hallucinations, anti-slop linter, and how emails stay genuinely short & personal.
5. **Tools and AI used**: Open-source models (`all-MiniLM-L6-v2`, Ollama/WebLLM), coding tools used during build, free libraries (`unpdf`, `mammoth`, `nodemailer`, Ethereal, Node `dns`), and how each was used.
6. **Tech stack and architecture**: Stack diagram, why Next.js + JSON/Zod + client persistence + stateless API routes hits the sweet spot of $0 cost and instant evaluator UX.
7. **Costs**: Current run cost (**$0/month** on Vercel Hobby + zero API keys) AND realistic cost projections at **1,000 active users / 50,000 outreach emails/month** (compute, Postgres/pgvector, email verification waterfall, open-source LLM inference via self-hosted/Groq/Together, Gmail/Outlook OAuth).
8. **Limitations and trade-offs**: Brutally honest assessment — static curated dataset vs live refresh pipeline, port-25 / catch-all verification ceiling without paid probes, client-side persistence vs multi-device auth, no real Gmail OAuth send yet, heuristic CV edge cases — and *why* each trade-off was deliberately made for this build.
9. **Beyond the product (brownie points)**: Founding-engineer product vision:
   - *Warm-Path Graph & Hiring Intent Signals* (GitHub commits, fresh funding news, founder hiring tweets, recent product launches as live triggers)
   - *Native Gmail/Outlook OAuth + Automated Thread & Reply Detection* (auto-updating CRM status when a founder replies!)
   - *Interactive Proof-of-Work Micro-Pitches* (attaching a 60-sec Loom or mini product teardown tailored to the startup)
   - *Deliverability Guardrails* (sender domain health, daily ramp-up throttling, spam-word scoring, bounce feedback loops)
   - *Engineering for Scale* (pgvector + event-driven refresh workers + multi-tenant rate-limited verification queue + reply-rate RLHF loop learning which hooks actually win calls)
   - *Distribution & Wedge for India* (campus + builder-community wedge, viral "share your curated startup list" mechanic).

#### Deliverables
- [x] `docs/METHODOLOGY.md` complete with exact 9 required headings, tables, real empirical DNS audit numbers & architecture diagram
- [x] `docs/SUBMISSION_NOTES.md` prepared with copy-paste Tally form summaries & Google Docs Markdown-paste instructions
- [x] `README.md` finalized with architecture summary, verification commands, zero-key guarantee, and 3-command local setup
- [ ] Copy `docs/METHODOLOGY.md` into a public Google Doc ("Anyone with the link can view") before Phase 7 Tally submission

---

### Phase 7: Deployment, End-to-End QA & Final Submission
**Target Window**: Monday, Dec 7 — 4:30 PM to 5:30 PM IST (Submit 30 mins early before 6:00 PM IST deadline!)

#### Verification & QA Checklist
- [x] **Automated Live E2E Production QA (`pnpm test:e2e` / `pnpm test:all`)**:
  1. `GET /` renders FoundrPath + Safety Guardrail cleanly (`200 OK`).
  2. `POST /api/parse-cv` parses real uploaded CV file in memory & extracts structured Indian facts.
  3. `POST /api/verify-email` resolves real live DNS MX/SPF/DMARC (`Google Workspace`, masked pattern).
  4. `POST /api/draft-email` drafts crisp 99-word grounded email with 0 AI clichés.
  5. `POST /api/send-test-email` **Safety Lock blocks `@composio.dev` with `403 Forbidden`**.
  6. `POST /api/send-test-email` delivers via **Zero-Key Ethereal SMTP** returning a live clickable MIME preview URL.
- [x] **Security & Compliance Audit**:
  - Secret scan across repo → **0 secrets in repository**, only `.env.example` tracked.
  - All 70 founder emails strictly masked (`0` unmasked emails in `data/founders.json`).
  - Confirmed **0 real emails** sent to any real founder.
  - Verified GitHub repo (`https://github.com/SawanTeja/proofr-cold-outreach`) is **PUBLIC** with topics & `vercel.json` ready.
- [ ] **Final User Submission Steps (5 mins)**:
  1. Click **Deploy** on Vercel (`https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FSawanTeja%2Fproofr-cold-outreach`) to get your live hosted URL.
  2. Paste `docs/METHODOLOGY.md` into a new Google Doc (using **Paste from Markdown**) and set sharing to **"Anyone with the link — Viewer"**.
  3. Submit hosted URL, GitHub URL, Google Doc URL, and notes from `docs/SUBMISSION_NOTES.md` at `https://tally.so/r/KplXXz` before **Monday, 7 Dec 2026, 6:00 PM IST**.

---

## 3. Risks & Mitigations

| Risk | Likelihood | Mitigation |
| :--- | :---: | :--- |
| **Time crunch before 6 PM IST Monday** | High | Lock core MVP E2E flow (Phases 1–4) by Monday 1:00 PM IST; treat WebLLM toggle & Email Economics Calculator as clean modular add-ons after core works end-to-end. |
| **Serverless cold-start / ONNX bundle size on Vercel** | Medium | Precompute all founder embeddings at build time (`data/embeddings.json`); run instant TF-IDF + commonality-graph scoring server-free and load `all-MiniLM-L6-v2` lazily in browser Web Worker (or pure deterministic hybrid fallback). |
| **PDF parsing quirks on complex LaTeX/Canva resumes** | Medium | Use robust text extraction (`unpdf` / `pdf-parse`) + always show raw extracted text fallback + editable structured fact chips so users can fix any missed item in 2 clicks. |
| **Outbound SMTP port restrictions on hosted demo** | High | Ethereal Email uses standard TLS port 587 (works on Vercel/cloud!) for instant zero-key live previews; also provide `mailto:` + copy fallback so test-send never dead-ends. |
| **Stale or inaccurate startup/founder data** | Medium | Manually verify every startup's live domain, current founders, and recent milestone; run automated Zod + live DNS MX validation script (`scripts/audit-domains.ts`) to catch dead domains immediately. |
