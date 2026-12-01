# Claude Agent Panels

Teams of AI agents that each judge your work from their own point of view. A final agent then fixes the work or plans your next step.

Each agent is one AI call with one job: a role, your data, and a strict answer format. Because every agent runs separately, no agent copies another's opinion, so you get 3 to 7 independent angles instead of one long answer.

| Panel | What it does | Agents | AI calls per run |
|---|---|---|---|
| **JOB**: Hiring Panel | 7 agents try to reject your resume for one real job, then a Fixer rewrites it to beat all 7, and the resume maker puts it back into your own Word format | 8 | 8 (+7 for a re-test, +1 for the resume maker) |
| **ROAST**: Project Roast | Reviews your project, lists production upgrades, then interviews you on it | 3 | 3 (+1 per answer graded) |
| **GAP**: Skill Gap | Compares you with your dream job and builds a week-by-week roadmap | 3 | 3 |

## Run it (separate link for each panel)

**Hub:** https://faraz2402.github.io/claude-agent-panels/

Every panel has two links. They're the same page; only the AI that runs it differs.

| Panel | Run with your own AI key (free option) | Run on Claude only (claude.ai) |
|---|---|---|
| JOB: Hiring Panel | [hiring.html](https://faraz2402.github.io/claude-agent-panels/apps/hiring.html) | [Open on claude.ai](https://claude.ai/artifact/9wjz5Qd4czz2fn3ECwSyny) |
| ROAST: Project Roast | [roast.html](https://faraz2402.github.io/claude-agent-panels/apps/roast.html) | [Open on claude.ai](https://claude.ai/artifact/9TRSeSnwdVJehEperbu3fd) |
| GAP: Skill Gap | [gap.html](https://faraz2402.github.io/claude-agent-panels/apps/gap.html) | [Open on claude.ai](https://claude.ai/artifact/7VeWxN1yYWkZaEukqMzBc9) |

| | Your own AI key (GitHub Pages) | Claude only (claude.ai) |
|---|---|---|
| AI that runs the agents | The provider you pick: OpenRouter, Gemini, Groq, Claude API, OpenAI… | Claude, on the signed-in claude.ai account |
| Cost | Free with free models | Uses that account's Claude usage (the Free plan works) |
| Setup | Add a key once per browser | Sign in to claude.ai and press **Allow** on first run |
| Who can open it | Anyone | Only accounts the owner has shared it with (**Share** menu on the page) |

### Your own AI key

First time on a device: open a panel → **Add your AI key** → pick a provider → paste your key → pick a model → **Save**. All three panels share the key. It's saved only in your browser and sent only to the provider you picked.

| Provider | Get a key | Cost |
|---|---|---|
| **OpenRouter** (default) | https://openrouter.ai/keys | Free with model `openrouter/free` or any model ending in `:free`; other models use credits |
| Google Gemini | https://aistudio.google.com/apikey | Free tier with daily limits |
| Groq | https://console.groq.com/keys | Free tier with rate limits |
| Anthropic (Claude API) | https://console.anthropic.com/settings/keys | Pay per use; separate from any claude.ai plan |
| OpenAI | https://platform.openai.com/api-keys | Pay per use |
| Other (OpenAI-compatible) | your provider | Any `/chat/completions` API: Together, Mistral, DeepSeek, a local LM Studio or Ollama server… |

### Claude only (claude.ai)

- JOB: https://claude.ai/artifact/9wjz5Qd4czz2fn3ECwSyny
- ROAST: https://claude.ai/artifact/9TRSeSnwdVJehEperbu3fd
- GAP: https://claude.ai/artifact/7VeWxN1yYWkZaEukqMzBc9

1. Sign in to claude.ai and open a link.
2. Press the Run button. When Claude asks whether the page may use your account, press **Allow**.
3. The chip above the Run button reads **"AI engine: Claude (your claude.ai account)"**. No key is needed.

Each run counts against the signed-in account's Claude usage: a Hiring run is 8 messages, Roast and Gap about 3. If you can't open a link, the owner hasn't shared it with you yet. Use the GitHub link for that panel instead, or publish your own Claude copy (Route 5 in [`setup/SETUP.md`](setup/SETUP.md)).

---

## What every agent does

### JOB: Hiring Panel (8 agents)

You paste your resume (or upload a PDF/DOCX) and one real job description.

```
ATS Gatekeeper → Hiring Manager (skim) → 5 judges (2 at a time) → Fixer → optional re-test by all 7
```

| # | Agent | What it does | What you get |
|---|---|---|---|
| 1 | **ATS Gatekeeper** | Acts like an applicant tracking system plus a recruiter's knockout filters. Checks exact JD keyword matches, must-have requirements (degree, year, location, experience), whether software can read the resume (headings, no tables or icons), and whether it's tailored to this role. | **PASS / REJECT** and an ATS match score out of 100 (PASS needs 70+ and no failed knockout), matched and missing keywords, why you'd be filtered, the 3 fixes to make first. |
| 2 | **Hiring Manager, first look** | Gives your resume the real 7-second skim: where the eye lands first, second and third, and what it assumes from that. | **SHORTLIST / REJECT**, score out of 10, what it saw in 7 seconds, its gut feeling in one line, what to fix so a manager keeps reading. |
| 3 | **Hiring Manager, deep read** | Reads every bullet and asks whether there's proof you can do this job in your first 90 days (scope, ownership, tools, results). | Verdict and score, the exact lines it would reject you for (quoted), 3 fixes you can make today. |
| 4 | **Rival Applicant** | Plays a stronger but realistic candidate applying for the same job, and compares itself with you point by point, in the first person. | Verdict and score, "why the recruiter picks me over you", and what would change its mind. |
| 5 | **The CEO** | Ignores tool lists. Judges every line by "so what for the business?": users served, money or time saved, things shipped, problems owned end to end. | Verdict and score, lines with no business value, fixes. |
| 6 | **Tech Lead** | Hunts buzzwords, skills with no project behind them, vague claims ("worked on ML") and tutorial-clone projects. | Verdict and score, "claims I'd break in the interview", with the exact question it would ask to break each one. |
| 7 | **HR Red-flag Check** | Looks for duty-style bullets ("responsible for"), inflated claims, date gaps, a generic objective, typos, wrong length, missing LinkedIn/GitHub links, an unprofessional email, and personal details that don't belong (photo, DOB, father's name, marital status, "Declaration"). | Verdict and score, red flags found, fixes. |
| 8 | **The Fixer** | Gets all 7 reports and rewrites the resume to survive every one of them. It never invents jobs, projects, skills or numbers. It copies every date exactly (job months and years, graduation and certification years), keeps your section order and the order of your jobs, and keeps every title, employer, client and location as written; only the bullets and summary change. Where a number would help, it leaves a placeholder like `[X%]`. Uses the JD's exact keywords where they're true, and removes personal details. | "What I fixed" (each fix tagged with the reviewer it answers), a list of placeholders to fill in, and the full rewritten resume (1 page under 5 years of experience, up to 2 pages otherwise). |

After you fill in the placeholders, **Re-test with all 7 judges** shows the before → after: judges survived and average score.

#### Resume maker (below "Your fixed resume")

Turns the fixed text into a finished resume in **your own format**.

1. Upload your base resume: **Word (.docx) for an exact match**, or PDF for a close match.
2. Press **Make my resume**. One more AI call matches each new line to the line in your original that plays the same role (name, contact line, section heading, job title with dates, location line, bullet…). The maker then copies that line's formatting: font, size, bold/italic, colour, spacing, indentation, bullets, tab-aligned dates and clickable links. Page size and margins stay the same.
3. Gaps are filled from your base resume: a `[Mon YYYY]` or a missing date, location, link or certification year is taken from the original. Anything still open is listed for you to fill in.
4. Check the preview, then **Download .docx**. For a PDF: on the GitHub page press **Download PDF** (your browser's print window opens; choose *Save as PDF*); on claude.ai, open the .docx in Word → *File → Save as PDF*.

Notes: a Word file is edited in place, so its styles, fonts and numbering stay exactly as they were. A PDF is rebuilt as a Word layout from the fonts, sizes, positions and links it contains; scanned (image-only) PDFs can't be read. Table-based layouts become normal lines. The on-page preview is approximate (for example, right-aligned dates may sit closer); the downloaded .docx is the real result.

### ROAST: Project Roast (3 agents)

You describe your project: what it does, the tech stack, how it works, and optionally paste a README or code.

```
Senior Developer + CTO (in parallel) → Interviewer → grades each of your answers
```

| # | Agent | What it does | What you get |
|---|---|---|---|
| 1 | **Senior Developer** | 10+ years at product companies. A brutal-but-fair review of architecture, code organisation, data model, API design, auth and security (passwords, tokens, secrets, validation), error handling, performance (fetching everything, no pagination, no indexes) and "tutorial clone" smell. | Engineering score out of 10, a one-line roast, 4–6 weak spots each with a **Better:** approach, better design choices you could have made, and what's actually good. |
| 2 | **The CTO** | Decides what it would take for 10,000 real users: roles and server-side authorisation, validation, tests, CI/CD, secrets, logging and monitoring, indexes and backups, pagination, caching, rate limiting, scaling, cost. | Production-readiness %, upgrades in order ("Ship first", "Ship next", "When you hit 10,000 users"), each with the resume line it unlocks, plus the one upgrade that impresses interviewers most. |
| 3 | **The Interviewer** | Reads both reviews and prepares the 6 toughest questions about **your** project: 2 design choices, 2 scaling or failure, 1 security or testing, 1 "what was hard / what would you change". | Each question with what it really tests and the trap answer. You type your answer (or press **I'm blank**), and it grades it out of 10: what worked, what it heard as the interviewer, a stronger 70–110 word answer to say instead, and the follow-up question it would ask next. |

### GAP: Skill Gap (3 agents)

You enter your current skills (or upload your resume), a dream-job description, and how many hours a week you can study.

```
Recruiter + Tech Lead (in parallel) → Career Mentor
```

| # | Agent | What it does | What you get |
|---|---|---|---|
| 1 | **The Recruiter** | Goes through the JD requirement by requirement and marks each one ✅ Have (with proof), ⚠️ Weak, or ❌ Missing. Also checks non-skill gaps: projects, internships, GitHub, keywords, degree and year fit. | Your shortlist chance today (%), a must/nice-to-have table, why you'd be filtered today, and quick wins this week that need no new learning. |
| 2 | **The Tech Lead** | Separates the skills the team really uses from JD wishlist items, and says how deep you need to go in each. | How many skills to **learn now** and how many to **skip**, a table (daily / weekly / rare / JD-only; basics / working / deep; 🔥 Learn now / 🕒 Later / 🗑️ Skip), time-wasters students over-study, and what the interview will actually test. |
| 3 | **The Career Mentor** | Turns both reports into one roadmap that fits your hours per week. Orders skills by dependency and shortlist impact, drops the "Skip" items, and makes every phase end with something you build, using only well-known free resources. | Weeks until job-ready, a week-by-week plan (learn / free resource / proof to build), one capstone project that closes 3+ gaps, resume lines to add when done, and when to start applying. |

### Options on every panel

- **Feedback language:** English, or Hinglish (Roman-script Hindi mixed with English). Headings and scores stay in English.
- **Fast mode:** quicker, lighter answers.
- **Upload:** PDF, DOCX or TXT; or paste the text.
- **Your text is kept as a draft in your browser**, and nothing is stored on a server.
- **Run it free in Claude chat** tab: the same prompts filled with your text, to copy into any AI chat app one agent per chat.

---

## Set it up yourself

Full step-by-step guide: **[`setup/SETUP.md`](setup/SETUP.md)**. The `setup/` folder also holds the original guide PDF and the original pack zip from @fullstackmodiji.

**Quickest way to get your own copy (GitHub Pages, about 5 minutes):**

1. Get a free AI key: sign in at https://openrouter.ai, open https://openrouter.ai/keys, press **Create Key**, and copy it.
2. On this repo, press **Fork** → **Create fork**.
3. In your fork: **Settings → Pages** → Source **Deploy from a branch** → Branch **main**, folder **/ (root)** → **Save**.
4. After about a minute your links are:
   - `https://<your-username>.github.io/claude-agent-panels/`
   - `https://<your-username>.github.io/claude-agent-panels/apps/hiring.html`
   - `https://<your-username>.github.io/claude-agent-panels/apps/roast.html`
   - `https://<your-username>.github.io/claude-agent-panels/apps/gap.html`
5. Open a panel → **Add your AI key** → **OpenRouter** → paste the key → model `openrouter/free` → **Save** → run.

Other routes in [`setup/SETUP.md`](setup/SETUP.md): host on Netlify Drop without GitHub, run on your own computer, publish on claude.ai so it runs on Claude, or copy-paste the prompts with no website and no key.

Never commit an API key to the repo. Keys belong only in the panel's **Add your AI key** box.

---

## Repo layout

```
index.html          hub page (GitHub Pages root)
apps/               the three built panel pages that get served
source/src/         editable source: core.css + core.js (shared engine) and one HTML file per panel
source/build.py     python source/build.py → rebuilds apps/ (and source/dist/)
prompts/            copy-paste prompts for every agent
build-your-own/     how the panels work + a master prompt to design your own panel
setup/              SETUP.md, the original guide PDF and the original pack zip
START-HERE.md       the original pack's readme
```

To change an agent, edit `PERSONA` / `PROMPT` in `source/src/<panel>.html`, run `python source/build.py`, then commit and push. GitHub Pages updates in about a minute.

## Credits

Panels, prompts and the original design by @fullstackmodiji (see `START-HERE.md` and `setup/Claude-Agent-Panels-Guide.pdf`). Multi-provider engine, hub page and build tweaks added for personal use.
