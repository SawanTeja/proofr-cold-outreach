# FoundrPath — Methodology

**Repo:** https://github.com/SawanTeja/proofr-cold-outreach

## Approach

Most cold emails from students and engineers to startup founders get ignored for predictable reasons. People either send generic ChatGPT paragraphs ("I hope this email finds you well, I am deeply passionate about your mission...") or guess emails blindly and forget to follow up.

Taking `mpped.com` as the reference flow, I built **FoundrPath** for Indian startups. A user uploads a CV (PDF, DOCX, or TXT) or pastes their bio, reviews and edits the extracted facts, gets a ranked list of founders with clear reasons for each match, inspects each founder in a slide-over drawer, edits a short email grounded strictly in what they have in common, sends a safe test email to themselves, and tracks everything in a lightweight CRM.

My main rule while building from this minimal brief was to make every single step genuinely work with **zero API keys** and **$0 hosting cost**, without faking results or risking accidental emails to real founders. I started by locking the data schemas in Zod (`src/lib/schemas.ts`), curated and fact-checked the startup dataset, ran real DNS lookups against all startup domains, and wrote quick test scripts for CV parsing, ranking contrast, and email quality so bugs showed up early.

## Data sourcing

Instead of scraping a huge noisy list of random companies, I curated **38 Indian startups and 70 founders** that I would genuinely want to work at as an early full-stack/AI engineer.

My filter was simple:
- Strong product or technical depth (AI/agents, developer tools, consumer AI, career/hiring tech, fintech infra, B2B SaaS, and data/cloud infra).
- Mostly Pre-Seed to Series A plus a few high-craft bootstrapped or growth-stage engineering teams (like Setu, Appsmith, Ultrahuman, Atlan, and Sprinto) where engineering culture is strong.
- Real proof of traction: YC batches (S20–S24), Lightspeed, Peak XV/Surge, Elevation, Accel, Khosla, or active open-source communities on GitHub.
- Spread across Bengaluru, Delhi NCR, Mumbai, Pune, Chennai, Kochi, and remote teams, covering a mix of IIT, NIT, IIIT, BITS, DTU, PICT, and other backgrounds.

**Breakdown:** 9 AI & Agents (Sarvam AI, Composio, Smallest.ai, Portkey, Maxim AI, TrueFoundry, Emergent, Supermemory, Bolna), 6 Developer Tools (Appsmith, ToolJet, Hoppscotch, Requestly, Keploy, SigNoz), 5 Consumer AI (Ultrahuman, Kuku FM, Seekho, Dashtoon, Gan.ai), 5 Career & Hiring Tech (Peerlist, Topmate, Weekday, Cutshort, Kula), 5 Fintech & Infra (Setu, Decentro, Jar, Plum, Hyperface), 4 B2B SaaS (Atomicwork, Sprinto, Rocketlane, Clueso), and 4 Data & Cloud Infra (Neysa, Hevo Data, Atlan, Last9).

Everything was sourced manually from public pages (official company websites, public YC directory pages, public GitHub repos, funding announcements, and founder interviews). No LinkedIn scraping behind logins and no bought lists. Each startup keeps its `sourceUrls` and a short note on why it is worth working there, validated by `pnpm data:validate`. Fact-checking caught a few real mistakes early (for example, verifying exact co-founder lists instead of relying on memory and skipping graduation years when they were not public).

## Email-finding method

Commercial outreach tools usually hit paid APIs first and spend $50–$120 per 1,000 contacts. A much cheaper way is to run free public and DNS checks first, and only pay for verification on the tricky leftovers:

1. **Public OSINT ($0):** Check company `/contact` or `/about` pages and public GitHub commit metadata. For technical Indian founders, public GitHub profiles alone confirm roughly 15–22% of email formats for free.
2. **Team-size pattern priors ($0):** Early Indian startups (<50 people) mostly use `{first}@domain` (~64% prior) followed by `{first}.{last}@domain` (~20%). Larger teams (50+) flip to `{first}.{last}@domain` (~52%) and `{first}@domain` (~28%).
3. **Live DNS verification ($0, built into the app):** `POST /api/verify-email` uses Node's `dns/promises` to check MX records, identify the mail provider, and read SPF (`v=spf1`) and DMARC (`v=DMARC1`) policies.
4. **Catch-all awareness & selective probing:** Outbound port 25 is blocked on Vercel and most home networks, and many Google Workspace / Cloudflare domains act as catch-alls (they accept `RCPT TO` for any random mailbox). Because of that, FoundrPath caps DNS+pattern confidence at 96/100 and explicitly labels catch-all risk instead of pretending addresses are 100% verified. All founder addresses are also masked in the UI (like `s•••m@composio.dev`).

**Real audit on my 38 curated domains (`pnpm data:audit`):**
- **38/38 (100%)** resolved valid MX records
- **34/38 (89.5%)** run on **Google Workspace**, 2 on Microsoft 365, 1 on an enterprise gateway (`portkey.ai`), and 1 on Cloudflare Email Routing (`supermemory.ai`, flagged high catch-all risk)
- **35/38 (92.1%)** had valid SPF and **37/38 (97.4%)** had active DMARC

**Estimated cost per 1,000 founders:**

| Approach | How it works | Cost / 1k | Deliverable | Bounce risk |
| :--- | :--- | :---: | :---: | :--- |
| **DIY Open-Source** | Free OSINT + DNS + self-hosted SMTP `RCPT` check on a $5/mo VPS with port 25 | ~$1.25 | 62–72% | 4–7% (catch-alls) |
| **Hybrid (Recommended)** | Free OSINT + DNS cuts ~25% up front → MillionVerifier/Reoon bulk verify on ~750 founders × 2 patterns (~$1.50) → BounceBan/Hunter only on ~200 high-priority misses (~$4.90) | **~$6.40** | **88–93%** | **<1.8%** |
| **All-Commercial SaaS** | Apollo/Hunter credits (~$68) + ZeroBounce (~$10) | ~$78.00 | 90–94% | <1.5% |

The hybrid waterfall is roughly 90% cheaper than standard commercial tools while keeping bounce rates under 2%.

## Matching and personalisation

Every founder is scored out of 100 in ~25ms (`src/lib/matcher.ts`) using five clear buckets:
- **Semantic similarity (30 pts):** A lightweight corpus TF-IDF + concept-expansion cosine score (`src/lib/semantic.ts`) that connects related terms like `Next.js` ↔ `frontend/fullstack`, `OpenTelemetry` ↔ `observability`, or `UPI` ↔ `payments`.
- **Tech stack & role fit (25 pts):** Normalized overlap between the candidate's skills/projects and the startup's stack and open roles.
- **Domain overlap (20 pts):** Matches stated interests against startup sectors and founder domains.
- **Shared background (15 pts):** Exact college match (+11 pts), shared college ecosystem like IIT↔IIT (+4 pts, labeled honestly as ecosystem rather than same campus), shared past company (+9 pts), or shared open-source activity (+4 pts).
- **Stage & location (10 pts):** Preferred startup stage and city/remote match.

To verify the ranking actually moves when the candidate changes, `pnpm test:matcher` tests two demo profiles: a Full-Stack AI student from NIT Surathkal ranks Composio (85%), Bolna (79%), and ToolJet (78%) at the top, while a Go/ClickHouse backend engineer from IIT Madras ranks SigNoz (93%, 92%), Setu (86%), Hevo Data (81%), and Last9 (79%) with zero overlap in the top 5.

**Keeping emails personal and truthful:** The matcher outputs explicit `Your Fact ↔ Founder Fact` pairs and picks the candidate's single most relevant project for that startup. Both the default instant composer and the optional local Ollama prompt only receive those verified facts. Users can switch across three angles (*Proof-of-Work*, *Shared Background*, *Product & Milestone*), weave in extra verified hooks with one click, and get live feedback from a quality linter that checks word count (targeting 60–115 words), clear ask, and 16 banned AI clichés.

## Tools and AI used

**Runtime (all free, zero API keys):**
- `unpdf` and `mammoth` for stateless in-memory PDF and DOCX resume parsing, paired with a custom Indian-context fact extractor (`src/lib/cv-extractor.ts`).
- Pure TypeScript TF-IDF/concept scorer for matching and a fact-grounded NLG engine for drafting, plus an optional **Ollama** route (`/api/draft-email`) that auto-detects local open-source models like `qwen2.5:7b` or `llama3.2:3b` on `127.0.0.1:11434`.
- Node's built-in `dns/promises` for live MX/SPF/DMARC verification.
- `nodemailer` with **Ethereal Email**, which spins up a disposable test SMTP inbox with zero setup and returns a real preview link so anyone testing the hosted app can inspect the sent email.

**During development:** I used Antigravity as my AI coding assistant across phased milestones—fact-checking startup/founder details via web search, building the UI and API routes, and writing automated tests. Those tests caught several real bugs, such as `"Google Cloud"` falsely matching `"Google"` as a past employer, long GitHub URLs breaking project title parsing, and mid-word trimming in email drafts.

## Tech stack and architecture

I used **Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, and Zod v4** in one repo.

- **Four stateless API routes:** `/api/parse-cv` (file parsing), `/api/verify-email` (live DNS), `/api/draft-email` (grounded + Ollama), and `/api/send-test-email` (Ethereal / optional local self-SMTP with a hard `403` blocklist covering all 38 startup domains).
- **Curated data in versioned JSON (`data/*.json`):** Easy to audit in Git, instant reads, and no free-tier database spin-down delays.
- **User state in browser `localStorage`:** Evaluators can open the hosted link and test the full flow immediately without creating an account, and concurrent testers don't overwrite each other's CRM tracker.

## Costs

**Right now:** **$0/month.** Vercel Hobby free tier, GitHub public repo, local/client storage, Node DNS, zero-key drafting, and Ethereal test SMTP.

**At scale (1,000 monthly active users, ~30,000 emails/month):**

| Item | Setup | Est. / month |
| :--- | :--- | :---: |
| Hosting & workers | Vercel Pro or small VPS (Fly.io / Hetzner) | ~$20 |
| Database + vectors | Neon / Supabase Postgres with `pgvector` | ~$25 |
| Open-source LLM inference | Llama-3.3-70B / Qwen-2.5 via Groq/Together (~40M tokens) | ~$8 |
| Founder email verification | 5,000 new/refreshed founders via Hybrid Waterfall ($6.40/1k), cached globally across users | ~$32 |
| Sending emails | User's own Gmail/Outlook OAuth (better deliverability, $0 fee) | $0 |
| Redis queue & monitoring | Upstash + Sentry starter | ~$10 |
| **Total** | | **~$95/mo (~$0.10/user)** |

The nice thing about unit economics here is caching: hundreds of Indian students reach out to overlapping startups, so verifying a founder's email once amortizes the cost to pennies per candidate.

## Limitations and trade-offs

- **Small static dataset (38 startups / 70 founders):** Milestones and roles do not auto-refresh yet. I chose a smaller, manually fact-checked list with verified DNS records over a big stale scrape.
- **No port-25 SMTP mailbox probing in the hosted app:** Serverless hosts block port 25 and 89.5% of these startups use Google Workspace (often catch-all). Showing honest DNS telemetry and catch-all likelihood felt much better than faking mailbox checks.
- **Client-side `localStorage` instead of login + cloud DB:** Profiles and outreach history stay in one browser (though you can export CSV). This kept hosting at $0 and removed signup friction for demoing.
- **No OCR for scanned image PDFs:** Text-based PDFs and DOCXs parse cleanly, while image-only CVs need OCR. To handle edge cases, users can inspect raw extracted text, paste text directly, and edit any extracted chip.
- **Test-send only & manual CRM updates:** Outbound sends are locked to test addresses so no real founder is ever emailed, and status changes (`Replied`, `Call Booked`) are manual until Gmail OAuth is added.
- **TF-IDF + concept bridge instead of neural embeddings:** A 180MB ONNX runtime on Vercel's free serverless tier causes cold-start headaches for a 70-founder corpus. Once the pool grows past ~500 founders, swapping to `pgvector` + `bge-small-en-v1.5` is straightforward.

## Beyond the product (brownie points)

If I were building this for real as a founder (especially alongside Proofr's community), here is where I would take it beyond Mapped:

- **Timing triggers ("Why now?"):** Cold emails work way better when timed right. Watching public funding news (Inc42, Entrackr, YC launches), GitHub releases, and founder hiring posts on X lets the tool surface timely openers within 48 hours of an event.
- **1-link proof-of-work pitch instead of PDF attachments:** Founders hate opening resumes on their phones. Generate a clean shareable link per startup bundling the candidate's 2 most relevant repos, a 60-second walkthrough, and 3 concrete observations about the startup's product.
- **Native Gmail/Outlook OAuth + auto reply tracking:** Sending from the user's real inbox avoids spam folders, and Gmail webhooks can automatically mark a founder as `Replied` and cancel scheduled follow-ups the moment they respond.
- **Anti-spam and inbox-saturation caps:** If thousands of candidates blast the same 50 popular founders, reply rates die for everyone. Cap daily sends (say 8–10 high-effort emails/day), block emails that fail the cliché/grounding check, and warn users when too many people on the platform emailed the same founder that week.
- **Scaling & reply-rate learning:** Move the startup pool to Postgres + `pgvector` with weekly background refresh workers, and anonymously track which hooks (alumni tie vs GitHub project vs recent launch) actually convert to calls so the ranker learns from real replies.
- **India distribution wedge:** Let users publish shareable lists like *"My Top 20 Indian AI Startups"* to drive organic signups, and once founders notice consistently sharp 90-word pitches coming from the platform, let startups opt in directly with open founding roles—turning cold outbound into a warm hiring channel for Proofr.
