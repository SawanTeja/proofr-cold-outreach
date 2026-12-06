# Tally Submission Prep Notes (`https://tally.so/r/KplXXz`)

> Ready-to-paste summaries for the Proofr submission form. Fill in your live Vercel URL (Phase 7) and public Google Doc URL before submitting!

---

## 1. Links to Submit

- **Hosted Tool URL**: `https://<your-vercel-deployment>.vercel.app` *(update in Phase 7)*
- **Public GitHub Repository**: https://github.com/SawanTeja/proofr-cold-outreach
- **Methodology Doc (Public Google Doc)**: *(Paste `docs/METHODOLOGY.md` into a new Google Doc → Share → "Anyone with the link" → Viewer → paste link here)*

---

## 2. Short Note: Your Database & Founder-Email Approach (Form Field)

> **Database**: Hand-curated **38 real Indian startups** and **70 verified founders** across 7 verticals (`AI & Agents`: 9, `Developer Tools`: 6, `Consumer AI`: 5, `Career & Hiring Tech`: 5, `Fintech & Infra`: 5, `B2B SaaS`: 4, `Data & Cloud Infra`: 4) — chosen using a Founding Engineer filter (high product/technical craft, accessible Pre-Seed to Series B + elite bootstrapped teams, credible backing/OSS traction). Sourced 100% ToS-compliantly from official sites, public YC directory pages, public GitHub orgs, and press announcements, with provenance URLs and Zod validation (`pnpm data:validate`).
>
> **Founder Emails & Verification**: Built a live, zero-cost verification engine (`POST /api/verify-email` + `pnpm data:audit`) using Node `dns/promises` (MX, SPF, DMARC) + mail-provider fingerprinting + team-size-weighted pattern priors (`{first}@` 64% prior for <50 teams; `{first}.{last}@` 52% for 50+ teams). Live empirical audit across all 38 domains confirmed **38/38 (100%) valid MX**, **89.5% Google Workspace**, **92.1% SPF**, and **97.4% DMARC**, while honestly flagging catch-all risks instead of faking 100% mailbox verification. At scale, a **Hybrid Production Waterfall** (free OSINT/GitHub + free DNS filtering → bulk verification on ~750 unresolved patterns → catch-all/enrichment credits only on ~200 high-match misses) costs **~$6.40 per 1,000 founders** (88–93% deliverable, <1.8% bounce) — **~91% cheaper** than commercial SaaS baselines (~$78/1k).

---

## 3. Optional: Beyond the Product (Form Field)

> Beyond Mapped, I would evolve FoundrPath in four directions:
> 1. **Live "Why Now" Timing Triggers**: Monitor funding announcements, YC/Peerlist launches, and founder hiring posts to trigger outreach within 48 hours of high-intent moments.
> 2. **Proof-of-Work Micro-Pitches**: Replace PDF resume attachments with a 1-link startup-specific mini-dossier (relevant GitHub repos + 60-sec walkthrough + 3-bullet product observation).
> 3. **Native Gmail/Outlook OAuth + Auto Reply Sync**: Land in founders' Primary inbox, auto-advance CRM statuses on reply, and auto-cancel pending follow-ups immediately.
> 4. **Ecosystem Anti-Spam Guardrails**: Hard daily send caps (8–10 high-craft emails/day) + cross-platform founder inbox-saturation throttling so reply rates stay high and founders eventually opt in directly (creating a B2B reverse hiring loop for Proofr).

---

## 4. Quick Checklist for Publishing `docs/METHODOLOGY.md` to Google Docs

1. Open [Google Docs](https://docs.google.com) → **Blank document** (or **File → Import** / paste rendered Markdown).
   - *Pro tip*: Google Docs natively supports **"Paste from Markdown"**! Enable it in **Tools → Preferences → Enable Markdown**, copy the raw contents of `docs/METHODOLOGY.md`, right-click → **Paste from Markdown** — every heading (`H1`/`H2`/`H3`), table, code block, and bullet list formats instantaneously!
2. Double-check the **exact 9 H2 headings in exact order**:
   1. `Approach`
   2. `Data sourcing`
   3. `Email-finding method`
   4. `Matching and personalisation`
   5. `Tools and AI used`
   6. `Tech stack and architecture`
   7. `Costs`
   8. `Limitations and trade-offs`
   9. `Beyond the product (brownie points)`
3. Click **Share → General access → Anyone with the link (Viewer)** and verify the link opens cleanly in an **Incognito window**!
