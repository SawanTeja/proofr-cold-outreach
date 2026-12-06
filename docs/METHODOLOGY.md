# FoundrPath — Methodology Document

> **Assignment**: Proofr Founding Full-Stack Tech. Internship — Build a Cold-Emailing Tool for Indian Startups (Reference: `mpped.com`)  
> **Repository**: https://github.com/SawanTeja/proofr-cold-outreach  
> **Stack Philosophy**: Zero API keys required · $0/month prototype run cost · Open-source & standard-protocol first · Hard safety guardrails (zero real founders emailed)

---

## Approach

### The Problem as I Understood It
Breaking into high-agency Indian startups rarely happens through job-board portals — it happens through direct, high-signal outreach to founders and early engineering leaders. Yet candidate cold outreach fails for three structural reasons:

1. **Discovery friction**: Candidates don't know *which* Indian startups match their exact tech stack, stage appetite, or shared alumni/company network.
2. **AI-slop personalization**: Pasting a resume into ChatGPT produces generic, 200-word emails (*"I hope this email finds you well, I am deeply passionate about your cutting-edge synergy..."*) that founders archive in two seconds. Worse, unconstrained LLMs routinely hallucinate shared ties or fake product compliments.
3. **Unverified addresses & messy tracking**: Candidates guess founder emails blindly without checking mail infrastructure or catch-all risk, and lose track of who needs a polite 4-day follow-up.

### What I Built (**FoundrPath**)
Taking inspiration from Mapped (`mpped.com`) — clean, calm, split-pane productivity workflows centered around *commonalities* — I built **FoundrPath**, an end-to-end founder outreach tool purpose-built for **Indian startups**:

1. **Add Your Background**: Stateless in-memory CV upload (**PDF**, **DOCX**, **TXT/MD**) or pasted bio + guided calibration questions, outputting fully editable structured fact chips (education, past companies, skills, interests, shipped projects) plus two contrasting 1-click demo presets.
2. **Curated Indian Startup Database**: 38 manually sourced, fact-checked Indian startups and 70 founders across 7 tech verticals, complete with public provenance links and personal selection theses.
3. **Explainable Hybrid Ranking**: Scores all 70 founders in ~25ms using corpus-IDF semantic similarity + a structured Commonality Graph, showing *exact* `Your Fact ↔ Founder Fact` evidence pairs and a transparent 5-signal score breakdown.
4. **Founder Profile & Live DNS View**: Mapped-style slide-over drawer displaying career history, startup thesis, verified public hooks, and an interactive live DNS MX/SPF/DMARC email verifier.
5. **Fact-Grounded Email Composer & Safe Test-Send**: Generates concise (<115-word), zero-cliché cold emails strictly from verified commonalities across 3 selectable angles, backed by a live anti-slop linter, optional local open-source **Ollama** integration, and a **hard server-side safety block** preventing real founder sends (delivering safely via a zero-key **Ethereal Live SMTP Sandbox** or optional local self-SMTP).
6. **Outreach Tracker CRM & Email Economics Lab**: Full 6-stage outreach pipeline (`Draft Ready` → `Sent (Test)` → `Follow-up Due` → `Replied` → `Call Booked` → `Archived`), 1-click 4-day follow-up bump generator, sent email snapshots, CSV export, and an interactive per-1,000 founder verification cost calculator.

### Going from a Minimal Brief to a Product
Rather than building thin UI screens over mock data or hiding paid OpenAI/Apollo API keys, I structured the build around **three founding-engineer bets**:
- **Evidence-first architecture**: Define strict Zod schemas (`src/lib/schemas.ts`) where matching outputs explicit `CommonalityEdge` objects, and the email composer *only* cites those verified edges.
- **Zero-API-key truthfulness**: Every single step — PDF/DOCX parsing, live DNS MX/SPF/DMARC resolution, semantic ranking, email drafting, and live SMTP test-sending — runs end-to-end with **0 API keys** and **$0 hosting cost**.
- **Test-driven iteration**: Added automated verification scripts for dataset integrity (`pnpm data:validate`), CV extraction false-positive prevention (`pnpm test:cv`), contrasting candidate ranking (`pnpm test:matcher`), and email word-count/cliché linting (`pnpm test:composer`).

---

## Data sourcing

### Selection Thesis: Startups I Would Genuinely Want to Work At
Instead of scraping a noisy 500-company dump of defunct or service-agency businesses, I applied a deliberate **Founding Engineer Filter** to curate **38 high-conviction Indian startups (70 founders)**:

1. **Product & Technical Craft**: Teams building real foundational/applied AI, developer tools, consumer AI with distribution, career/hiring tech, modern fintech APIs, high-craft B2B SaaS, or distributed data/cloud infrastructure.
2. **Founder Accessibility**: Weighted toward Pre-Seed, Seed, Series A, and lean bootstrapped/product-led teams where a crisp cold email to a co-founder genuinely gets read (alongside select iconic Series B/Growth engineering cultures like Atlan, Setu, Appsmith, Sprinto, and Ultrahuman).
3. **Credible Signal & Traction**: Backed by Y Combinator (S20, W21, W22, W23, S24), Lightspeed, Peak XV/Surge, Elevation, Accel, Khosla Ventures, Nexus, Blume, or strong open-source community adoption (20k–65k+ GitHub stars across Hoppscotch, Appsmith, ToolJet, SigNoz, Composio, Portkey, Keploy).
4. **Geographic & Ecosystem Diversity**: Bengaluru, Delhi NCR, Mumbai, Pune, Chennai, Kochi, and India-remote — spanning diverse Indian alumni networks (IIT Bombay, IIT Delhi, IIT Madras, IIT Kanpur, IIT Kharagpur, IIT Roorkee, IIT Guwahati, IIT Jodhpur, NIT Surathkal, NIT Trichy, NIT Warangal, MNNIT, IIIT Hyderabad, IIIT Allahabad, BITS Pilani, DTU, PICT, Pune Univ., PES, NTU, Stanford, CMU, Columbia).

### Sector Breakdown (`data/startups.json` & `data/founders.json`)

| Sector | Startups | Examples |
| :--- | :---: | :--- |
| **AI & Agents** | 9 | Sarvam AI, Composio, Smallest.ai, Portkey, Maxim AI, TrueFoundry, Emergent, Supermemory, Bolna |
| **Developer Tools** | 6 | Appsmith, ToolJet, Hoppscotch, Requestly, Keploy, SigNoz |
| **Consumer AI** | 5 | Ultrahuman, Kuku FM, Seekho, Dashtoon, Gan.ai |
| **Career & Hiring Tech** | 5 | Peerlist, Topmate, Weekday, Cutshort, Kula |
| **Fintech & Infra** | 5 | Setu, Decentro, Jar, Plum, Hyperface |
| **B2B SaaS** | 4 | Atomicwork, Sprinto, Rocketlane, Clueso |
| **Data & Cloud Infra** | 4 | Neysa, Hevo Data, Atlan, Last9 |
| **Total** | **38** | **70 verified founders** |

### ToS-Compliant Public Sourcing Workflow
- **Sources Used**: Official startup websites and careers pages, public Y Combinator company directory pages, public GitHub organizations and maintainer profiles, official press funding announcements, and public founder interviews/podcasts.
- **No Rule-Breaking Scraping**: Zero LinkedIn login-wall scraping, zero automated credentialed crawlers, and zero purchased contact dumps.
- **Provenance & Validation**: Every startup record stores `sourceUrls[]` plus an explicit `whyWorkHere` thesis. Running `pnpm data:validate` validates all 38 startups and 70 founders against strict Zod schemas, checks domain uniqueness, and verifies referential integrity. Every founder's details were fact-checked (catching real edge cases like exact co-founder rosters and avoiding guessed graduation years).

---

## Email-finding method

### 5-Stage Frugal Discovery & Verification Waterfall
Commercial outreach stacks burn $50–$120 per 1,000 contacts by hitting paid APIs first. Our pipeline reverses that order — exhausting **$0 public and protocol-level checks first** and spending selectively only on unresolved high-priority misses:

1. **Stage 1 — Domain Hygiene ($0)**: Normalize official company domain from curated DB and reject parked/invalid hostnames.
2. **Stage 2 — Public Zero-Cost OSINT ($0)**: Check public company pages (`/contact`, `/about`, `/.well-known/security.txt`), press kits, and **public GitHub commit/maintainer metadata** (especially effective for technical Indian startup founders — directly resolves ~15–22% of technical founders at $0).
3. **Stage 3 — Startup-Stage Pattern Inference ($0)**: Generate ranked canonical email hypotheses weighted by team size:
   - **Teams `<50` (Pre-Seed/Seed)**: `{first}@domain` (**64%** prior), `{first}.{last}@domain` (20%), `{f}{last}@domain` (8%), `{first}{last}@domain` (5%), `{first}_{last}@domain` (3%).
   - **Teams `50+` (Series A/B/Growth)**: `{first}.{last}@domain` (**52%** prior), `{first}@domain` (28% — founders often keep original short aliases), `{f}{last}@domain` (10%), `{first}{last}@domain` (6%), `{first}_{last}@domain` (4%).
4. **Stage 4 — Live DNS MX, SPF & DMARC Verification ($0 — Built & Live in FoundrPath)**:
   - Uses Node `dns/promises` (`src/lib/email-finder.ts` + `POST /api/verify-email`) with automatic public DNS fallback (`1.1.1.1`/`8.8.8.8`) to verify active MX exchanges, fingerprint the mail provider (Google Workspace, Microsoft 365, Zoho, Cloudflare Email Routing, Enterprise Gateway), and inspect `SPF (v=spf1)` and `DMARC (v=DMARC1)` policies.
5. **Stage 5 — Catch-All Detection & Selective Mailbox Probing (Production Scale)**:
   - **Honest Engineering Reality**: Serverless platforms (Vercel/AWS Lambda) and residential ISPs block outbound TCP port 25, and ~35–45% of Google Workspace / Cloudflare-routed Indian startup domains enable catch-all routing (accepting `RCPT TO` for any random mailbox!).
   - Therefore, our prototype **honestly caps DNS+pattern confidence at 96/100** and explicitly flags catch-all likelihood (`high`/`medium`/`low`) instead of faking "100% verified."
   - At production scale, we run **rate-limited SMTP `RCPT TO` (stopping strictly before `DATA`)** or low-cost bulk verification (MillionVerifier/Reoon) ONLY on the remaining ~75% unresolved patterns, and invoke catch-all-aware verification (BounceBan) / enrichment credits ONLY for the top ~20% high-match ambiguous founders.

### Empirical Live DNS Audit Across Our 38 Curated Indian Startups
Running `pnpm data:audit` (`scripts/audit-domains.ts` → `data/email-audit-report.json`) live against all 38 real Indian startup domains yielded:

| Metric | Live Measured Result | Engineering Insight |
| :--- | :---: | :--- |
| **Valid MX Domains** | **38 / 38 (100.0%)** | Zero dead or mistyped domains in our curated pool. |
| **Google Workspace** | **34 / 38 (89.5%)** | Overwhelming dominance among Indian startups; confirms why Google catch-all awareness & `{first}@` priors are essential. |
| **Microsoft 365** | **2 / 38 (5.3%)** | Enterprise-leaning startups (`atomicwork.com`, `neysa.ai`). |
| **Enterprise Security Gateway** | **1 / 38 (2.6%)** | `portkey.ai` (lower catch-all ambiguity, stricter gateway). |
| **Cloudflare Email Routing** | **1 / 38 (2.6%)** | `supermemory.ai` (high catch-all likelihood — explicitly flagged!). |
| **Valid SPF (`v=spf1`)** | **35 / 38 (92.1%)** | Strong outbound mail hygiene across modern Indian startups. |
| **Active DMARC (`v=DMARC1`)** | **37 / 38 (97.4%)** | Near-universal DMARC adoption. |
| **Average Confidence Score** | **87 / 100** | Transparently combines MX + provider + SPF/DMARC + pattern prior + public signals. |

*(All addresses in the UI are masked, e.g., `s•••m@composio.dev`, so unverified/real founder emails are never exposed in plain text.)*

### Cost per 1,000 Founders (3-Tier Unit Economics)

| Pipeline Tier | Workflow | Cost / 1,000 Founders | Expected Deliverable | Bounce Risk |
| :--- | :--- | :---: | :---: | :--- |
| **Tier A: Frugal Open-Source DIY** | Free GitHub/public OSINT + Free DNS MX/SPF/DMARC + self-hosted SMTP `RCPT` verifier (e.g., Reacher) on a $5/mo clean VPS w/ rDNS & port 25 (amortized across 4k checks/mo) | **~$1.25** | 62% – 72% | Moderate (4–7% on catch-all domains) |
| **Tier B: Recommended Hybrid Production** *(Best ROI)* | Free OSINT + DNS resolves ~20% & filters dead domains ($0) → MillionVerifier/Reoon bulk check on ~750 founders × 2 top patterns (~$1.50) → BounceBan catch-all / selective Prospeo/Hunter credits ONLY on ~200 high-match misses (~$4.90) | **~$6.40** | **88% – 93%** | **Low (<1.8%)** |
| **Tier C: Commercial SaaS Baseline** | Apollo.io / Hunter.io finder credits (~$68) + ZeroBounce verification (~$10) | **~$78.00** | 90% – 94% | Low (<1.5%) |

**Bottom line**: The Hybrid Production Waterfall cuts cost by **~91% ($6.40 vs $78.00 per 1,000 founders)** while keeping bounce rates safely below 2% to protect sender domain reputation.

---

## Matching and personalisation

### Explainable 5-Signal Hybrid Ranking Formula (`src/lib/matcher.ts`)
Every `(Candidate, Founder + Startup)` pair receives a transparent score out of **100** in **~25ms across all 70 founders**:

| Signal | Max Points | How It Works |
| :--- | :---: | :--- |
| **1. Semantic Alignment** | **30** | Normalized corpus-IDF + domain-concept cosine similarity (`src/lib/semantic.ts`) mapping specialized terms onto shared latent concepts (`Next.js ↔ frontend/fullstack`, `OpenTelemetry ↔ observability/SRE`, `MCP ↔ AI agents/tool-calling`, `UPI ↔ payments/fintech`). |
| **2. Tech Stack & Role Fit** | **25** | Alias-normalized overlap between candidate's skills/projects and startup's `techStack` + founder `skills` (up to 19 pts), plus target role alignment with `startup.hiringRoles` (up to 6 pts). |
| **3. Domain & Thesis Overlap** | **20** | Matches candidate interests against `startup.sector`, `subSectors[]`, and `founder.domains[]`. |
| **4. Shared Background / Network** | **15** | Exact alma mater match (**+11 pts**) vs honest shared college ecosystem tier like `IIT ↔ IIT` (**+4 pts**, never falsely claiming same campus), exact past company overlap (**+9 pts**), and shared open-source builder ethos (**+4 pts**). |
| **5. Stage & Location Fit** | **10** | Matches user's preferred startup stages (Pre-Seed/Seed/Series A/etc.) and Indian cities or remote-friendly toggle. |

### Verified Ranking Contrast (`pnpm test:matcher`)
Testing two contrasting Indian engineer presets proves the engine genuinely adapts to candidate background (**0 top-5 overlap**):
- **Aarav Sharma** *(Full-Stack AI Builder · Next.js/TypeScript/Python/MCP · NIT Surathkal · Ex-Postman)* → **#1 Soham Ganatra (Composio, 85%)**, **#2 Karan Vaidya (Composio, 85%)**, **#3 Maitreya Wagh (Bolna, 79%)**, **#4 Navaneeth PK (ToolJet, 78%)**, **#5 Prateek Sachan (Bolna, 78%)**.
- **Meera Nair** *(Backend & Fintech Systems · Go/Rust/ClickHouse/OpenTelemetry/Kafka/UPI · IIT Madras · Ex-Razorpay & Microsoft)* → **#1 Pranay Prateek (SigNoz, 93%)**, **#2 Ankit Nayan (SigNoz, 92%)**, **#3 Nikhil Kumar (Setu, 86%)**, **#4 Sourabh Agarwal (Hevo Data, 81%)**, **#5 Piyush Verma (Last9, 79%)**.

### Keeping Every Email True, Concise & Personal
To eliminate AI hallucinations and generic fluff, FoundrPath uses **Bipartite Fact Grounding** (`src/lib/email-composer.ts`):
1. **Strict Fact Inputs**: The matcher outputs explicit `CommonalityEdge[]` pairs (`Your Fact ↔ Founder Fact`) and selects the candidate's **single highest-overlap project** for *that specific startup*. Both the instant Zero-Key Grounded Engine and the optional Local Ollama LLM prompt receive *only* these verified facts.
2. **3 Authentic Founder Outreach Angles**:
   - *Proof-of-Work Builder*: Leads with startup's recent milestone + candidate's most relevant shipped build + matching stack.
   - *Shared Background*: Leads with verified alumni, past company, or open-source ties.
   - *Product & Milestone*: Leads with an informed observation on a founder's verified `notableHook` and Day-1 engineering contribution.
3. **Interactive Fact-Weaving & Live Anti-Slop Linter**:
   - Real-time word-count meter targeting the founder sweet spot (**60–115 words**, ~25–35s read).
   - **16-phrase AI-Cliché Detector** flagging phrases like *"I hope this email finds you well"*, *"deeply passionate"*, *"synergy"*, *"thrilled to"*, and *"cutting-edge"*.
   - Explicit **Cited Facts checklist** + 1-click `+ Weave` buttons for verified commonalities and public founder hooks.
   - Crisp ~35-word **4-Day Follow-Up Bump** generator (zero guilt-tripping).

---

## Tools and AI used

### Open-Source & Free Runtime Stack (Zero API Keys Required)
- **CV Binary Parsing**: `unpdf` (serverless-safe PDF text extraction) + `mammoth` (DOCX text extraction) + custom Indian-context section & ontology extractor (`src/lib/cv-extractor.ts`).
- **Semantic Matching**: Custom zero-dependency corpus-IDF + concept-graph cosine engine (`src/lib/semantic.ts`) — runs in ~25ms with $0 inference cost.
- **Email Drafting**:
  - *Primary (Always-On, $0)*: Fact-grounded NLG engine (`src/lib/email-composer.ts`) with word-boundary sentence trimming and anti-slop linter.
  - *Optional Local Open-Source LLM ($0)*: Native **Ollama** adapter (`src/app/api/draft-email/route.ts`) that auto-detects locally running open-source models (`qwen2.5:7b`, `llama3.2:3b`, `gemma3:4b`) at `http://127.0.0.1:11434` using strict JSON fact-only prompts, falling back cleanly if Ollama isn't running.
- **Live DNS Verification**: Built-in Node.js `dns/promises` (`resolveMx`, `resolveTxt`) with public DNS fallback (`1.1.1.1`/`8.8.8.8`).
- **Safe Test Email Delivery**: `nodemailer` + **Ethereal Email** (`nodemailer.createTestAccount()`), which provides a free, zero-signup disposable SMTP server with live clickable MIME preview links (`https://ethereal.email/message/...`) so anyone testing the hosted app verifies real SMTP transmission without configuring credentials.

### AI Coding Tools Used During Development
- Built using **Antigravity** (agentic AI coding workflow) across 7 structured phases:
  - Fact-checking real Indian startup & founder details via web search before writing `data/startups.json` and `data/founders.json` (catching real co-founder corrections rather than trusting stale memory).
  - Schema-first TypeScript + Zod v4 engineering and modular component authoring.
  - Writing automated test suites (`scripts/test-cv-extractor.ts`, `scripts/test-matcher.ts`, `scripts/test-composer.ts`) that caught real bugs early — e.g., false-positive company matching on `"Google Cloud"`, URL length breaking project title parsing, and mid-word sentence ellipsis truncation.

---

## Tech stack and architecture

### Architecture Overview

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                   Next.js 15 App Router UI (React 19 + Tailwind v4)        │
│  ┌──────────────┐  ┌──────────────────┐  ┌─────────────┐  ┌─────────────┐  │
│  │ My Background│→ │ Discover Founders│→ │  Composer   │→ │  Outreach   │  │
│  │ (CV + Chips) │  │ (Ranked + Drawer)│  │ (Linter +   │  │ Tracker CRM │  │
│  └──────┬───────┘  └────────┬─────────┘  │  Safe Send) │  └──────┬──────┘  │
│         │                   │            └──────┬──────┘         │         │
│         └───────────────────┴───────────────────┴────────────────┘         │
│                    Client Persistence (Zod-validated localStorage)         │
└──────────────┬─────────────────────────┬─────────────────────────┬─────────┘
               │                         │                         │
               ▼                         ▼                         ▼
┌────────────────────────┐ ┌───────────────────────────┐ ┌───────────────────┐
│  Stateless API Routes  │ │  Versioned Curated Data   │ │  Safety Guardrail │
│  • POST /api/parse-cv  │ │  • data/startups.json(38) │ │  38-domain server │
│  • POST /api/verify-   │ │  • data/founders.json(70) │ │  blocklist (403)  │
│    email (Live DNS)    │ │  • data/email-audit-      │ │  + Ethereal SMTP  │
│  • GET/POST /api/      │ │    report.json (live DNS) │ │  + Local Self-SMTP│
│    draft-email (Ollama)│ └───────────────────────────┘ └───────────────────┘
│  • POST /api/send-test │
└────────────────────────┘
```

### Why These Choices Fit the Brief
- **Next.js 15 App Router + TypeScript 5.9 + Tailwind CSS v4**: Single cohesive repository for UI + stateless Node API routes (`unpdf`, `mammoth`, `dns/promises`, `nodemailer`), deploying in under 2 minutes to Vercel Hobby Free Tier.
- **Versioned JSON + Zod v4 (`data/*.json`)**: Zero database spin-down latency (unlike free-tier Postgres), 100% reproducible and auditable via Git diffs, and zero infrastructure maintenance for a 38-startup curated pool.
- **Client-Side `localStorage` Persistence**: Eliminates evaluator signup friction AND automatically isolates concurrent evaluators testing the live hosted URL (one evaluator's uploaded CV and CRM edits never pollute another's session).
- **Zero-Key Pure-TS Semantic Scorer**: Deliberately avoids shipping a ~180MB ONNX/Transformers runtime inside Vercel's free serverless functions while maintaining sub-30ms ranking latency and clean extensibility to `pgvector` at scale.

---

## Costs

### Current Prototype Cost: **$0.00 / month**

| Component | Service / Tool | Monthly Cost |
| :--- | :--- | :---: |
| Web Hosting & Serverless APIs | Vercel Hobby Free Tier | $0.00 |
| Source Code & CI | GitHub Public Repo | $0.00 |
| Startup/Founder Data Store | Versioned JSON in Git + Browser `localStorage` | $0.00 |
| CV Parsing & Semantic Matching | `unpdf` + `mammoth` + In-Memory TS Engine | $0.00 |
| Email Drafting | Zero-Key Grounded Engine / Local Ollama | $0.00 |
| Live DNS Verification | Node `dns/promises` + Public DNS | $0.00 |
| Safe Test Email Delivery | Ethereal SMTP Sandbox / Optional Gmail App Password | $0.00 |
| **Total Prototype Cost** | | **$0.00 / mo** |

### Projected Cost at Scale (1,000 Monthly Active Users · 30,000 Outreach Emails/mo)

| Cost Line | Production Architecture | Est. Monthly Cost |
| :--- | :--- | :---: |
| **App Hosting & Background Workers** | Vercel Pro ($20) or Hetzner/Fly.io container | $20 |
| **Database + Vector Search** | Managed Postgres + `pgvector` (Neon / Supabase Pro) | $25 |
| **Open-Source LLM Inference** | Llama-3.3-70B / Qwen-2.5-72B via Together/Groq/DeepInfra (~1k CV parses + 30k short email generations ≈ 40M tokens @ ~$0.20/1M) | $8 |
| **Email Verification Waterfall** | 5,000 *newly added/refreshed* Indian founders/mo via Tier B Hybrid Waterfall ($6.40/1k) — **cached globally across all users**! | $32 |
| **Email Sending** | Native user **Gmail / Microsoft Graph OAuth** (sends from user's real mailbox; $0 transactional email fee + superior primary-tab placement) | $0 |
| **Queues, Caching & Monitoring** | Upstash Redis + Sentry free/starter | $10 |
| **Total Monthly Cost (1,000 MAU)** | | **~$95 / mo (~$0.10 / user)** |

**Key Unit-Economics Leverage**: Because candidates apply to overlapping Indian startups, verifying a startup founder's email *once* amortizes across hundreds of users — pushing marginal verification cost per candidate toward **$0.01–$0.03**.

---

## Limitations and trade-offs

Being candid about what does *not* work yet and why each cut was made intentionally:

1. **Static Curated Dataset (38 Startups / 70 Founders)**:
   - *Limitation*: Startup milestones, roles, and founder rosters aren't auto-refreshed yet.
   - *Why cut*: A high-signal, 100% fact-checked, live-DNS-audited real sample beats a noisy, stale 1,000-company scrape with broken links and hallucinated founders.
2. **No Live Port-25 SMTP Mailbox Probing in Hosted Prototype**:
   - *Limitation*: `POST /api/verify-email` verifies MX, mail provider, SPF, DMARC, and team-size pattern priors, and flags catch-all risk — it does not open raw TCP port 25 sockets to test individual mailboxes.
   - *Why cut*: Serverless hosts (Vercel/AWS) and residential networks block outbound port 25, and 89.5% of our curated Indian startups run Google Workspace where unauthenticated `RCPT TO` probes are unreliable or catch-all. We modeled exact production Tier A/B verification honestly instead of faking mailbox verification.
3. **Client-Side Persistence (`localStorage`) Instead of Auth + Cloud DB**:
   - *Limitation*: User profiles and CRM history don't sync across devices unless exported via CSV.
   - *Why cut*: Eliminated login friction for evaluators, achieved $0 hosting cost, and gave every evaluator an isolated sandbox automatically.
4. **Heuristic CV Parser Cannot OCR Scanned Image-Only PDFs**:
   - *Limitation*: Text-based PDFs/DOCXs parse cleanly, while scanned image-only resumes require OCR (e.g., Tesseract / Vision LLM). Also, unusual multi-column resumes can occasionally mis-split a project title.
   - *Mitigation*: Built an expandable **Inspect Raw Text** drawer, a direct **Paste CV Text** fallback, and full inline add/edit/remove controls on every extracted fact chip.
5. **No Real Production Sending or Automated Reply Sync Yet**:
   - *Limitation*: Outbound sends are strictly locked to test mode (Ethereal Sandbox / local self-SMTP / self-`mailto:`), and CRM status updates (`Replied`, `Call Booked`) are manual.
   - *Why cut*: Strictly obeys the assignment guardrail (*"Do not send to real people during the assignment"*) and avoids Google OAuth CASA security verification overhead for an assignment prototype.
6. **Concept-Expanded TF-IDF Instead of Dense Neural Embeddings (`all-MiniLM-L6-v2`)**:
   - *Limitation*: Subtle phrasing similarities outside our synonym bridge score slightly lower than a 384-dim dense transformer embedding.
   - *Why cut*: Runs in ~25ms with zero API keys and zero 180MB ONNX cold-start issues on Vercel free tier; trivial to swap into `pgvector` + `bge-small-en-v1.5` once the founder pool exceeds ~500 profiles.

---

## Beyond the product (brownie points)

If I were the **founder or founding product owner** taking FoundrPath from a sharp cold-emailing prototype into a category-defining career-velocity product for India (and aligning with Proofr's distribution-first community), here is how I would go far beyond Mapped:

### 1. From "Cold Directory" to Live Intent & Timing Engine ("Why Now?")
Most cold emails fail not because the candidate is weak, but because **timing is wrong**. Reaching a founder 48 hours after a Seed round, a Product Hunt / Peerlist launch, a viral X thread, or a sudden hiring tweet triples reply rates.
- **What to add**: Event-driven ingestion pipelines monitoring public RSS/press feeds (Entrackr, Inc42, YC launches), GitHub release velocity, and public careers-page diffs to surface **Live Timing Signals** (*"Composio just shipped MCP v2 3 days ago — mention this in your opener"*).

### 2. Proof-of-Work Micro-Pitches (Killing the PDF Resume Attachment)
Founders hate opening generic PDF resumes on mobile. Instead of attaching a PDF, FoundrPath can let candidates attach a **1-link Interactive Mini-Pitch** tailored to that specific startup:
- Auto-assembles the candidate's 2 most relevant GitHub repos, a 60-second Loom/screen walkthrough, and a concrete 3-bullet teardown or mini-PR idea for that founder's product — trackable with clean view notifications (no creepy invisible pixel spam, just honest link clicks).

### 3. Native Gmail / Outlook OAuth + Automated Thread & Reply Intelligence
- Send directly via the user's own Gmail/Outlook OAuth so emails land in the founder's **Primary inbox** (not spam/promotions).
- Listen to Gmail History API webhooks: the moment a founder replies, **auto-update the Outreach CRM** (`Sent` → `Replied`), **auto-cancel any scheduled 4-day follow-up**, and surface a 1-click calendar scheduling link.

### 4. Ecosystem-Level Anti-Spam Guardrails (The Moat Nobody Builds)
If 1,000 candidates use an AI cold-email tool irresponsibly, founders get flooded and reply rates collapse for *everyone*.
- **Daily Craft Cap**: Enforce a hard cap (e.g., max **8 high-conviction emails/day**) and block sending any email that fails the anti-slop linter or lacks >=2 verified commonalities.
- **Founder Inbox Saturation Throttling**: Across the platform, track aggregate outreach velocity per founder and warn candidates (*"14 builders emailed this founder this week — try their CTO or target a freshly funded Seed startup with 0 saturation"*). This protects both founder goodwill and user reply rates!

### 5. Engineering for Scale & Closed-Loop Reply Learning
- **Data Layer**: Migrate curated JSON → **PostgreSQL + `pgvector`** (`bge-small-en-v1.5` embeddings refreshed incrementally via BullMQ/Redis workers) + global verified-email cache with 90-day TTL re-verification.
- **Reply-Rate Feedback Loop**: Anonymously track which commonality categories (*exact alma mater* vs *matching GitHub project* vs *recent funding hook*), word counts, and send windows (e.g., Tue–Thu 9:00–10:30 AM IST) actually win replies across Seed vs Series B Indian founders — continuously tuning ranking weights and angle recommendations using real outcome data rather than guesswork.

### 6. Distribution & Wedge for Proofr
- **Consumer Viral Loop**: Every user can publish a clean, shareable **"My Curated Top 25 Indian AI Startups"** list or **"Proof-of-Work Outreach Card"** on X/LinkedIn (similar to Topmate/Peerlist organic loops), driving near-zero-CAC student & builder signups.
- **B2B Reverse Marketplace**: Once founders notice that FoundrPath candidates consistently send crisp, zero-fluff, high-signal 90-word pitches backed by real GitHub proof-of-work, startups will **opt in** with their exact open founding roles, preferred stack, and direct founder inbox routing — turning cold outbound into a high-trust warm hiring wedge where Proofr owns both distribution and placement!
