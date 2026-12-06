# FoundrPath — Methodology

**Repo:** https://github.com/SawanTeja/proofr-cold-outreach

## Approach

Most cold emails from students to startup founders get ignored for two reasons: generic ChatGPT paragraphs ("I hope this email finds you well, I am deeply passionate...") and blind email guessing with no follow-up system.

Using `mpped.com` as the reference flow, I built **FoundrPath** for Indian startups. A user uploads a CV (PDF, DOCX, or TXT) or pastes a bio, edits the extracted facts, sees a ranked list of founders with clear match reasons, opens a slide-over profile drawer, edits a short email grounded in shared facts, sends a safe test email to themselves, and tracks follow-ups in a small CRM.

My goal was to make the entire flow work with **zero API keys** and **$0 hosting cost**, without faking DNS checks or risking real emails to founders. I defined strict Zod schemas first, curated and fact-checked the startup dataset, audited all domains via live DNS, and added test scripts for CV extraction, ranking contrast, and email quality so edge cases showed up early.

## Data sourcing

Rather than scraping hundreds of noisy companies, I hand-picked **38 Indian startups and 70 founders** I would genuinely want to work with.

My filter was simple:
- High product/engineering craft across 7 sectors: **AI & Agents (9)** (Sarvam AI, Composio, Smallest.ai, Portkey, Maxim AI, TrueFoundry, Emergent, Supermemory, Bolna), **Developer Tools (6)** (Appsmith, ToolJet, Hoppscotch, Requestly, Keploy, SigNoz), **Consumer AI (5)** (Ultrahuman, Kuku FM, Seekho, Dashtoon, Gan.ai), **Career & Hiring Tech (5)** (Peerlist, Topmate, Weekday, Cutshort, Kula), **Fintech & Infra (5)** (Setu, Decentro, Jar, Plum, Hyperface), **B2B SaaS (4)** (Atomicwork, Sprinto, Rocketlane, Clueso), and **Data & Cloud Infra (4)** (Neysa, Hevo Data, Atlan, Last9).
- Mostly Pre-Seed to Series A plus a few strong bootstrapped/growth teams, backed by YC (S20–S24), Lightspeed, Peak XV/Surge, Elevation, Accel, Khosla, or active open-source communities.
- Spread across Bengaluru, Delhi NCR, Mumbai, Pune, Chennai, Kochi, and remote teams, covering varied Indian college and company networks.

All data came from public sources: official startup sites, public YC company pages, public GitHub repos, press announcements, and founder interviews. No scraping behind logins and no bought lists. Every startup stores `sourceUrls` and a short note on why it is worth joining, checked by `pnpm data:validate`.

## Email-finding method

Most outreach stacks burn $50–$120 per 1,000 leads by calling paid APIs first. Flipping that order saves roughly 90%:

1. **Public OSINT ($0):** Check company `/contact` pages and public GitHub commit metadata. For technical Indian founders, public GitHub profiles confirm ~15–22% of patterns for free.
2. **Team-size pattern priors ($0):** Small Indian startups (<50 people) mostly use `{first}@domain` (~64% prior) then `{first}.{last}@domain` (~20%). Larger teams (50+) shift to `{first}.{last}@domain` (~52%) and `{first}@domain` (~28%).
3. **Live DNS verification ($0, live in FoundrPath):** `POST /api/verify-email` uses Node `dns/promises` to check MX records, identify the mail provider, and inspect SPF (`v=spf1`) and DMARC (`v=DMARC1`).
4. **Honest catch-all handling:** Serverless hosts and home ISPs block outbound port 25, and many Google Workspace / Cloudflare domains are catch-all (accepting `RCPT TO` for any address). So the app caps DNS+pattern confidence at 96/100, flags catch-all risk honestly, and masks every founder address in the UI (`s•••m@composio.dev`).

**Live DNS audit across my 38 startups (`pnpm data:audit`):** 38/38 (100%) valid MX, 34/38 (89.5%) Google Workspace, 2 Microsoft 365, 1 enterprise gateway (`portkey.ai`), 1 Cloudflare Email Routing (`supermemory.ai`, flagged high catch-all risk), 92.1% valid SPF, and 97.4% active DMARC.

**Cost per 1,000 founders:**

| Tier | Method | Cost / 1k | Deliverable | Bounce risk |
| :--- | :--- | :---: | :---: | :--- |
| **DIY Open-Source** | Free OSINT + DNS + self-hosted SMTP `RCPT` check on a $5/mo VPS w/ port 25 | ~$1.25 | 62–72% | 4–7% (catch-alls) |
| **Hybrid (Recommended)** | Free OSINT + DNS first → MillionVerifier/Reoon on ~750 unresolved × 2 patterns (~$1.50) → BounceBan/Hunter only on ~200 high-match misses (~$4.90) | **~$6.40** | **88–93%** | **<1.8%** |
| **Commercial SaaS** | Apollo/Hunter (~$68) + ZeroBounce (~$10) | ~$78.00 | 90–94% | <1.5% |

## Matching and personalisation

Each founder is scored out of 100 in ~25ms (`src/lib/matcher.ts`) across five transparent signals:
- **Semantic similarity (30 pts):** Corpus TF-IDF + concept expansion (`src/lib/semantic.ts`) connecting related concepts (`Next.js` ↔ `frontend/fullstack`, `OpenTelemetry` ↔ `observability`, `UPI` ↔ `payments`).
- **Stack & role fit (25 pts):** Overlap between candidate skills/projects and the startup's stack + hiring roles.
- **Domain overlap (20 pts):** Interests vs startup sector and founder domains.
- **Shared background (15 pts):** Exact college (+11), shared ecosystem tier like IIT↔IIT (+4, clearly labeled as ecosystem, not same campus), shared past company (+9), or shared open-source work (+4).
- **Stage & location (10 pts):** Preferred stage and city/remote fit.

Running `pnpm test:matcher` on two contrasting presets confirms zero top-5 overlap: an NIT Surathkal Full-Stack AI student gets Composio (85%), Bolna (79%), and ToolJet (78%), while an IIT Madras Go/ClickHouse backend engineer gets SigNoz (93%, 92%), Setu (86%), Hevo Data (81%), and Last9 (79%).

To keep emails short and true, the matcher emits explicit `Your Fact ↔ Founder Fact` edges and selects the candidate's single best-matching project for that startup. Both the instant composer and the optional local Ollama prompt only see those verified facts. Users can switch between three angles (*Proof-of-Work*, *Shared Background*, *Product & Milestone*), click to weave extra verified hooks, and rely on a live linter targeting 60–115 words, a clear ask, and 0 of 16 banned AI clichés.

## Tools and AI used

**Runtime (zero API keys):** `unpdf` + `mammoth` for PDF/DOCX parsing, a custom Indian-context CV extractor, pure TypeScript TF-IDF matching, a fact-grounded email composer, an optional local **Ollama** adapter (`/api/draft-email` auto-detecting `qwen2.5:7b` / `llama3.2:3b` on `127.0.0.1:11434`), Node `dns/promises`, and `nodemailer` + **Ethereal Email** for zero-setup live test-email previews.

**Build process:** I used Antigravity as an AI coding assistant across phased milestones—fact-checking startups via web search, scaffolding components/APIs, and writing automated tests. Those tests caught real issues like `"Google Cloud"` falsely matching `"Google"` as an employer, long URLs breaking project headings, and mid-word trimming in email drafts.

## Tech stack and architecture

Built in one **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Zod v4** repo:
- **4 stateless API routes:** `/api/parse-cv`, `/api/verify-email` (live DNS), `/api/draft-email` (grounded + Ollama), and `/api/send-test-email` (Ethereal / optional local self-SMTP with a hard `403` blocklist across all 38 startup domains).
- **Versioned JSON (`data/*.json`):** Easy to review in Git, zero cold-start or free-DB sleep issues.
- **Browser `localStorage` for user state:** Zero signup wall for reviewers and isolated sessions automatically when multiple people test the hosted link.

## Costs

**Now:** **$0/month** on Vercel Hobby free tier, GitHub, Node DNS, zero-key drafting, and Ethereal test SMTP.

**At scale (1,000 MAU, ~30,000 emails/month):**

| Line item | Setup | Est. / month |
| :--- | :--- | :---: |
| Hosting & workers | Vercel Pro or Fly.io / Hetzner | ~$20 |
| Database + vectors | Neon / Supabase Postgres (`pgvector`) | ~$25 |
| Open-source LLM | Llama-3.3-70B / Qwen-2.5 via Groq/Together (~40M tokens) | ~$8 |
| Email verification | 5,000 new/refreshed founders via Hybrid Waterfall ($6.40/1k), cached across users | ~$32 |
| Email sending | User's own Gmail/Outlook OAuth ($0 fee, better inbox placement) | $0 |
| Queue & monitoring | Upstash Redis + Sentry starter | ~$10 |
| **Total** | | **~$95/mo (~$0.10/user)** |

Caching founder emails globally is the biggest lever: verifying a startup once serves hundreds of applicants.

## Limitations and trade-offs

- **Static 38-startup dataset:** Doesn't auto-refresh milestones yet. I preferred a smaller, fact-checked, DNS-verified pool over a big stale scrape.
- **No port-25 SMTP mailbox check on hosted tier:** Cloud hosts block port 25 and 89.5% of these domains run Google Workspace (often catch-all). Honest DNS + catch-all signals beat fake "100% verified" green checkmarks.
- **`localStorage` instead of auth + DB:** Data stays in one browser (CSV export supported). Traded cross-device sync for $0 hosting and instant zero-login demoing.
- **No OCR on scanned image PDFs:** Text PDFs/DOCXs parse cleanly; scanned images need OCR. Users can inspect raw text, paste text, and edit every chip directly.
- **Test-send only & manual CRM updates:** Sending is locked to test addresses per the brief, and replies are logged manually until Gmail OAuth is added.
- **TF-IDF instead of local ONNX neural embeddings:** Avoids shipping a ~180MB runtime on Vercel's free tier for 70 founders; easy to move to `pgvector` + `bge-small-en-v1.5` past ~500 founders.

## Beyond the product (brownie points)

If I were building this as a real product (especially inside Proofr's community), I'd push past Mapped in five ways:

- **Timing triggers ("Why now?"):** Watch public funding news (Inc42, Entrackr, YC launches), GitHub releases, and founder hiring posts so candidates reach out within 48 hours of an actual event.
- **1-link proof-of-work pitch instead of PDF attachments:** Founders hate opening resumes on mobile. Generate a clean per-startup link bundling the candidate's 2 best repos, a 60-second demo, and 3 concrete product observations.
- **Gmail/Outlook OAuth + auto reply tracking:** Send from the user's real inbox for Primary-tab deliverability, auto-mark `Replied` via thread webhooks, and cancel pending follow-ups automatically.
- **Anti-spam & inbox-saturation limits:** Cap sends at ~8–10 thoughtful emails/day, block cliché-heavy drafts, and warn users when too many candidates on the platform emailed the same founder that week—protecting reply rates for everyone.
- **Closed-loop learning & reverse wedge:** Move to Postgres + `pgvector` and learn anonymously which hooks actually convert to calls across Seed vs Series B Indian founders. Pair shareable lists (*"My Top 20 Indian AI Startups"*) for organic user growth with an opt-in founder portal where startups directly invite high-signal community builders.
