# Claude Agent Panels by @fullstackmodiji: start here

Three AI "panels". Each one is a team of Claude agents. Every agent gets its own role prompt and judges you on its own.

| Panel | What it does | Agents |
|---|---|---|
| **JOB**: Hiring Panel | 7 agents try to reject your resume, then an 8th rewrites it to beat all 7 | ATS, Hiring Manager (skim), Hiring Manager (deep read), Rival Applicant, CEO, Tech Lead, HR → the Fixer |
| **ROAST**: Project Roast | Roasts your project, lists production upgrades, then interviews you on it | Senior Developer, CTO, Interviewer |
| **GAP**: Skill Gap | Compares you with your dream job and gives you a week-by-week roadmap | Recruiter, Tech Lead, Career Mentor |

There are four ways to use this. Pick one.

| Way | You need | Cost | Time |
|---|---|---|---|
| **1. Open my live links** | A claude.ai account | Your own Claude usage | 1 min |
| **2. Copy-paste prompts into Claude chat** | A claude.ai account (the Free plan works) | Free | 5–10 min |
| **3. Publish your own copy** | Claude Code (Claude Pro or higher) | Your plan | 10 min |
| **4. Build your own panel from scratch** | Claude Code, or the master prompt in a normal chat | Your plan | 30–60 min |

---

## Way 1: open the live links

- JOB: https://claude.ai/artifact/Wmrbc7WZgBLCC6SwUkGLAL
- ROAST: https://claude.ai/artifact/AREBJ1GY1ouHQ5s7mfUM35
- GAP: https://claude.ai/artifact/21JonE7G8foWZciY7sCgBu

1. Sign in to claude.ai, then open a link.
2. The sample data is already filled in. Press the big button once to see how it works.
3. The first time, Claude asks whether the page may use your account. Press **Allow**.
4. Replace the sample with your own resume, project or skills. You can upload a PDF or DOCX, or paste text.
5. Watch each agent card go *Thinking… → Writing… → stamp*. The dark bar at the top keeps score.

**Good to know**
- The agents run on **your** Claude account, so they use your usage, not mine. A full Hiring run is 8 Claude messages; Roast and Gap are about 3 each.
- If you see "usage limit", it resets after a few hours.
- **Fast mode** gives quicker, shorter answers. **Feedback language** switches the feedback to Hinglish.
- Nothing is saved on any server. Your text stays in your browser as a draft.
- If a link doesn't run for you, use Way 2. It always works.

## Way 2: copy-paste prompts into Claude chat (free, always works)

Open the `prompts/` folder:

- `1-JOB-hiring-panel.md`
- `2-ROAST-project-roast.md`
- `3-GAP-skill-gap.md`

1. Open a **new chat for every agent** on claude.ai, so no agent sees the others' opinions.
2. Copy an agent's prompt and replace the `[SQUARE BRACKET]` parts with your details.
3. Send it. Each file says which answers to paste into the last agent (the Fixer, the Interviewer or the Mentor).

Every live page also has a **"Run it free in Claude chat"** tab. It fills these prompts in with your text automatically, so you only press Copy.

## Way 3: publish your own copy

The ready-to-publish pages are in `apps/`: `hiring.html`, `roast.html`, `gap.html`. Each one is a single file with everything inside it.

**A. With Claude Code (agents fully working)**

Claude Code is Anthropic's coding agent. It's in the Claude desktop app (the Code tab) or in the terminal, and it needs Claude Pro or higher.

1. Install the Claude desktop app, sign in and open the **Code** tab. The terminal version also works: `npm install -g @anthropic-ai/claude-code`, then run `claude`.
2. Open this folder (`fullstackmodiji-claude-agents`) as the project.
3. Type this:
   > Publish apps/hiring.html as a claude.ai artifact. It calls Claude through the artifact runtime, so declare the `sample` capability (and `downloads`, because it saves the fixed resume).
4. Claude gives you a `claude.ai/artifact/...` link. Open it, then use **Share** to make it viewable by anyone with the link.
5. Repeat for `roast.html` and `gap.html`, which need the `sample` capability only.

**B. Host it anywhere for free (GitHub Pages, Netlify Drop, Vercel)**

Drag the `apps/` folder onto https://app.netlify.com/drop, or push it to a GitHub repo with Pages turned on. The page opens anywhere, but the live agents only run inside claude.ai. On your own host it works as a **prompt generator**: fill the form, open the "Run it free in Claude chat" tab and copy the prompts into Claude (Way 2).

**Want to change it?** Edit the files in `source/` (`core.css` and `core.js` are shared, plus one HTML file per panel), run `python3 build.py`, and the new pages appear in `source/dist/`. The agent prompts are plain text inside each HTML file (search for `PERSONA` or `PROMPT`).

## Way 4: build your own panel

Read `build-your-own/HOW-IT-WORKS.md` first. It explains the 5 ideas behind every panel in about 5 minutes. Then open `build-your-own/MASTER-PROMPT.md`, change the agent list to your idea (an interview panel, startup-idea judges, a code-review panel…), and give it to Claude Code. You can also give it to a normal claude.ai chat and ask for an artifact.

---

## What's in this folder

```
fullstackmodiji-claude-agents/
  setup/Claude-Agent-Panels-Guide.pdf  ← the same guide as a PDF (moved into setup/)
  START-HERE.md            ← this file
  prompts/                 ← Way 2: copy-paste prompts for all 14 agents
  apps/                    ← Way 3: ready single-file pages (hiring, roast, gap)
  source/                  ← editable source + build.py
  build-your-own/          ← Way 4: how it works + master prompt
```

Made by @fullstackmodiji. Share it, remix it, build your own. Tag me when you do.
