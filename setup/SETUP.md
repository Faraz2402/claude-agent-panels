# Setup guide

This folder has everything you need to set the panels up from scratch.

| File | What it is |
|---|---|
| `Claude-Agent-Panels-Guide.pdf` | The original guide by @fullstackmodiji: what the panels are and the four ways to use them. |
| `fullstackmodiji-claude-agents.zip` | The original pack, unchanged: ready pages, source, copy-paste prompts and the "build your own" kit. Its pages run **only inside claude.ai** (or as prompt generators elsewhere). |
| `SETUP.md` | This file. |

> **Original pack vs. this repo.** The pages in this repo's `apps/` folder are an updated version of the ones in the zip. They add a "bring your own AI key" engine (OpenRouter, Google Gemini, Anthropic, OpenAI, Groq or any OpenAI-compatible API), so they work on any website, not only on claude.ai. Use the repo's `apps/` for hosting. Use the zip and the PDF as the original reference.

Pick one route below. Route 1 needs nothing; Route 2 is the recommended way to get your own copy.

---

## Before you start: get a free AI key (Routes 1–4)

The agents need an AI model to run on. OpenRouter is the easiest free option.

1. Go to https://openrouter.ai and sign in (Google or GitHub account works).
2. Open https://openrouter.ai/keys and press **Create Key**. Name it something like `agent-panels`.
3. Copy the key. You'll paste it into a panel in a later step.

On the page you'll use the model **`openrouter/free`**, which picks a free model for you. Any model ending in `:free` is also free.

Other providers work the same way. Pick them in the panel's provider menu:

| Provider | Get a key | Cost |
|---|---|---|
| OpenRouter | https://openrouter.ai/keys | Free models available |
| Google Gemini | https://aistudio.google.com/apikey | Free tier |
| Groq | https://console.groq.com/keys | Free tier |
| Anthropic (Claude API) | https://console.anthropic.com/settings/keys | Pay per use |
| OpenAI | https://platform.openai.com/api-keys | Pay per use |
| Other (OpenAI-compatible) | your provider | depends |

Never put your key in the repo, a README, an issue or a chat. It belongs only in the panel's **Add your AI key** box, which saves it in your own browser.

---

## Route 1: use the live links (no setup, 1 minute)

1. Open the hub: https://faraz2402.github.io/claude-agent-panels/
2. Open a panel, press **Add your AI key**, pick **OpenRouter**, paste your key, keep the model `openrouter/free`, press **Save**.
3. Press the big Run button to try the sample, then replace it with your own resume, project or skills.

Your key and your text stay in your browser. The site owner never sees them.

---

## Route 2: your own copy on GitHub Pages (recommended, about 5 minutes)

You need a free GitHub account.

1. Open https://github.com/Faraz2402/claude-agent-panels and press **Fork** (top right), then **Create fork**.
2. In your fork, go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, **Branch** to **main**, and the folder to **/ (root)**. Press **Save**.
4. Wait about a minute and refresh the page. GitHub shows your site address, for example:
   `https://<your-username>.github.io/claude-agent-panels/`
5. Your panel links are:
   - `https://<your-username>.github.io/claude-agent-panels/apps/hiring.html`
   - `https://<your-username>.github.io/claude-agent-panels/apps/roast.html`
   - `https://<your-username>.github.io/claude-agent-panels/apps/gap.html`
6. Open one, press **Add your AI key**, and save your key (see "Before you start").

**With the GitHub command line instead** (if you have `git` and `gh` installed and signed in):

```bash
gh repo fork Faraz2402/claude-agent-panels --clone
cd claude-agent-panels
gh api -X POST repos/<your-username>/claude-agent-panels/pages -f "source[branch]=main" -f "source[path]=/"
```

---

## Route 3: host it anywhere without GitHub (Netlify Drop, about 3 minutes)

1. Download the repo: on https://github.com/Faraz2402/claude-agent-panels press **Code → Download ZIP**, and unzip it.
   (Don't use `setup/fullstackmodiji-claude-agents.zip` for this. That's the original pack without the key picker.)
2. Go to https://app.netlify.com/drop and drag the unzipped folder onto the page.
3. Netlify gives you a link. Add `/apps/hiring.html`, `/apps/roast.html` or `/apps/gap.html` to it for each panel.
4. Open a panel and add your AI key.

Any static web host works the same way (Vercel, Cloudflare Pages, your own server): upload the folder as-is.

---

## Route 4: run it on your own computer

1. Download and unzip the repo (**Code → Download ZIP**), or `git clone https://github.com/Faraz2402/claude-agent-panels.git`.
2. In that folder, start a small local web server. Python is the easiest:
   ```bash
   python -m http.server 8000
   ```
3. Open http://localhost:8000 in your browser and pick a panel.
4. Add your AI key the same way as above.

Use a local server rather than double-clicking the HTML file, so the browser treats the page as a normal website.

---

## Route 5: run it on Claude through claude.ai

The same pages run on Claude when they're published as claude.ai artifacts. Each viewer's own claude.ai account (Free plan works) runs the agents, so no API key is needed. Each run uses that account's Claude usage.

You need Claude Code (in the Claude desktop app's **Code** tab, or `npm install -g @anthropic-ai/claude-code`, then `claude`).

1. Open the repo folder in Claude Code.
2. Ask:
   > Publish apps/hiring.html as a claude.ai artifact with the `sample` and `downloads` capabilities.
3. Repeat for `apps/roast.html` and `apps/gap.html` with the `sample` capability only.
4. Open each link Claude gives you, run the panel once and press **Allow** when Claude asks.
5. To let others use them, open **Share** on each page and choose who can open it.

---

## Route 6: no website and no key (copy-paste)

1. Open the `prompts/` folder (also inside the zip):
   - `1-JOB-hiring-panel.md`
   - `2-ROAST-project-roast.md`
   - `3-GAP-skill-gap.md`
2. Start a **new chat for each agent** in any AI chat app (Claude, ChatGPT, Gemini…), so no agent sees the others' opinions.
3. Copy an agent's prompt, replace the `[SQUARE BRACKET]` parts with your details, and send it.
4. Paste the judges' answers into the final agent (the Fixer, the Interviewer or the Mentor), as each file explains.

Every panel page also has a **"Run it free in Claude chat"** tab that fills these prompts with your text, so you only press Copy.

---

## Changing the panels

The editable source is in `source/src/`: `core.css` and `core.js` are the shared engine, plus one HTML file per panel. Agent prompts are plain text in each panel file (search for `PERSONA` or `PROMPT`).

```bash
python source/build.py      # rebuilds apps/*.html (and source/dist/)
git add -A && git commit -m "Tune prompts" && git push
```

GitHub Pages updates about a minute after the push.

To design a new panel (interview panel, startup-idea judges, code review…), read `build-your-own/HOW-IT-WORKS.md`, then give `build-your-own/MASTER-PROMPT.md` to Claude Code.

---

## Troubleshooting

| You see | Do this |
|---|---|
| "Add your AI key first" | Press **Add your AI key** above the Run button and save a key. |
| "… rejected that key" | Copy the key again from the provider's site. Check the provider menu matches the key. |
| "… doesn't offer that model" | Open **Change provider or key** and pick a model from the list. |
| "… has no credits for this model" | On OpenRouter, use `openrouter/free` or a model ending in `:free`, or add credits. |
| "… rate limit" | Free models allow a few requests per minute. Wait a minute and run again. A Hiring run is 8 requests; Roast and Gap are about 3. |
| Scores or stamps stay empty | That model didn't follow the answer format. Try another model. |
| Your key is gone on another device | Keys are saved per browser. Add it once on each device. |
