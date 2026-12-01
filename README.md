# Claude Agent Panels

Teams of AI agents that each judge your work from their own point of view, then a final agent fixes it or plans your next step.

| Panel | What it does | Agents |
|---|---|---|
| **JOB** · Hiring Panel | 7 agents try to reject your resume for one job, then a Fixer rewrites it to beat all 7 | ATS, Hiring Manager (skim), Hiring Manager (deep read), Rival Applicant, CEO, Tech Lead, HR → Fixer |
| **ROAST** · Project Roast | Reviews a project, lists production upgrades, then interviews you on it | Senior Developer, CTO → Interviewer |
| **GAP** · Skill Gap | Compares you with a dream job and builds a week-by-week roadmap | Recruiter, Tech Lead → Career Mentor |

## Run it daily (bring your own AI key)

**Hub:** https://faraz2402.github.io/claude-agent-panels/

- JOB: https://faraz2402.github.io/claude-agent-panels/apps/hiring.html
- ROAST: https://faraz2402.github.io/claude-agent-panels/apps/roast.html
- GAP: https://faraz2402.github.io/claude-agent-panels/apps/gap.html

On these links the agents run on the AI provider you choose, with your own key:

| Provider | Key from | Cost |
|---|---|---|
| **OpenRouter** (default) | https://openrouter.ai/keys | Free with model `openrouter/free` or any model ending in `:free`; other models use credits |
| Google Gemini | https://aistudio.google.com/apikey | Free tier with daily limits |
| Anthropic (Claude API) | https://console.anthropic.com/settings/keys | Pay per use; separate from any claude.ai plan |
| OpenAI | https://platform.openai.com/api-keys | Pay per use |
| Groq | https://console.groq.com/keys | Free tier with rate limits |
| Other (OpenAI-compatible) | your provider | Any `/chat/completions` API: Together, Mistral, DeepSeek, a local LM Studio or Ollama server… |

1. Open any panel → **Add your AI key** → pick the provider → paste the key → pick a model (the list loads by itself; free OpenRouter models are listed first) → **Save**.
2. The key is saved only in that browser (localStorage) and sent only to the provider you picked. Do it once per device.

Free models have rate limits. A Hiring run is 8 requests; Roast and Gap are about 3 each. If you hit a limit, wait a minute or switch model.

## The same panels on claude.ai (uses Claude usage)

Private to the owner unless shared from the page's **Share** menu:

- JOB: https://claude.ai/artifact/9wjz5Qd4czz2fn3ECwSyny
- ROAST: https://claude.ai/artifact/9TRSeSnwdVJehEperbu3fd
- GAP: https://claude.ai/artifact/7VeWxN1yYWkZaEukqMzBc9

There the same page runs on your Claude account instead of Gemini.

## Without any API at all

Every panel has a **Run it free in Claude chat** tab that fills the prompts with your text. Paste them one per chat into any AI chat app. Plain prompt files are in [`prompts/`](prompts/).

## Repo layout

```
index.html          hub page (GitHub Pages root)
apps/               built single-file pages that get served
source/src/         editable source: core.css + core.js (shared engine) and one HTML per panel
source/build.py     python source/build.py → rebuilds apps/ (and source/dist/)
prompts/            copy-paste prompts for every agent
build-your-own/     how the panels work + a master prompt to make your own
```

To change an agent's prompt, edit `PERSONA` / `PROMPT` in `source/src/<panel>.html`, run `python source/build.py`, commit and push. GitHub Pages updates in about a minute.

## Credits

Panels, prompts and the original design by @fullstackmodiji (see `START-HERE.md` and `Claude-Agent-Panels-Guide.pdf`). Multi-provider engine, hub page and build tweaks added for personal use.
