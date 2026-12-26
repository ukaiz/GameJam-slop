# Winter Jam Official Rules & Fact-Check Checklist

- **Source:** `https://policy.run.world/winterjam-rules.html` (synced `2026-12-26`)
- **Event Page:** `https://events.run.world/events/winterjam/`
- **Sponsor:** Series Entertainment Inc. (Rocklin, CA, USA)
- **Prize Pool:** `$20,000` USD (11 winners; Tipalti payouts)

## 1. Deadlines & Windows
- **Entry Period:** `2026-12-17 12:00 PM PT` → **`2027-01-11 12:00 PM PT`** (**`2027-01-12 03:00 AM ICT`**)
- **Voting & Viewing Period:** `2027-01-11 12:00 PM PT` → `2027-01-15 12:00 PM PT` (`2027-01-16 03:00 AM ICT`)
- **Winner Announcement:** On or after `2027-01-15` (winners must respond within **7 days**).

## 2. Eligibility (Section 4)
- No purchase necessary; void where prohibited.
- Never banned/suspended for hacking or ToS/EULA violations on Sponsor services.
- Age ≥ 18 (or age of majority) at start of Entry Period.
- Resident of a country where **Tipalti** can legally issue payouts.
- Valid email address; automated entries/devices prohibited.
- Sponsor employees/affiliates/immediate family ineligible.

## 3. Participation Rules (Section 7)
- Build in **Game Studio** or with **`rundot` CLI**.
- Theme: **Snow Surprise**.
- New game built during Entry Period, OR existing game with a substantial new themed event/mode (no reskin/title-screen-only updates).
- Must publish **Public** AND submit via **Enter the jam** in **RUN Creator Hub** before deadline. *(Public alone does NOT enter.)*
- Solo or team (no size cap); credit every team member.

## 4. Content & IP Rules (Section 8)
- Original themed content only; **no 1:1 clones**, **no copyrighted character names or art**.
- **Audit Guard:** Never include inspiration names (`Baki`, `Deltarune`, `Giga Queen`, `Punch-Out`) in in-game UI/text, store metadata, or thumbnail.
- No obscene, hateful, defamatory, threatening, discriminatory, unlawful, or spam content; no real-life third parties without permission.
- No bots, sockpuppet/duplicate accounts, vote trading, click-farms, proxies, or incentivized voting.

## 5. Scoring & Prizes (Sections 9 & 10)
- **Editor's Choice (10 winners · `$19,500`):** `40%` metrics (player base & retention) · `40%` editorial judgment (fun, polish, originality, hook, hit potential) · `20%` creative use of theme.
  - `1st: $10,000` · `2nd: $3,000` · `3rd: $2,000` · `4th: $1,000` · `5th: $850` · `6th: $700` · `7th: $600` · `8th: $500` · `9th: $450` · `10th: $400`
- **Community Choice Vote (1 winner · `$500`):** Max `1 vote / Entry / calendar day (UTC)`, `10 votes/day` total per user (resets `12:00 AM UTC`). Tie-breaker: earliest published.
- One entry can win **both** Editor's Choice and Community Choice.

## 6. Repo Fact-Check Audit Checklist
- [ ] `DEV_TEST_FINAL_PHASE = false` and `DEV_ONE_HIT_KILL = false` (`src/game/boxingScene.ts`)
- [ ] `npm run build` + `rundot predeploy` (`0` critical)
- [ ] Grep `src/`, `public/`, `index.html` for forbidden third-party IP names before release
- [ ] All sprites, domains, thumbnail (`512×512`), and SFX verified original
- [ ] `RundotGameAPI.appStorage` used (no raw `localStorage`)
- [ ] Tested Private on desktop & mobile → Public → **Enter the jam** before `2027-01-12 03:00 AM ICT`
