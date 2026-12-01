# Master prompt: build your own Claude agent panel

Give this to **Claude Code** (best) or a normal **claude.ai chat**. In a chat, ask for an artifact at the end. Change only the parts in `[brackets]`. The example below is filled in for a "Startup Idea Panel" so you can see how it looks.

```text
Build me a single-file web app called "[Startup Idea Panel]": a panel of Claude agents that judge [a student's startup idea] one by one, then a final agent that [rewrites it into a stronger pitch].

Who uses it: [Indian college students]. They paste [their idea, target customer and how they'll make money].

AGENTS (each one is a SEPARATE Claude call with its own role prompt, so no agent sees another's opinion):
1. [Investor]: judges [market size, why now, can it make money]
2. [Customer]: judges [would I pay for this, what would stop me]
3. [Competitor founder]: judges [how I'd beat you, what already exists]
4. [Mentor]: judges [can a student team actually build this in 3 months]
5. FINAL [Pitch Fixer]: gets all the answers above pasted in and [rewrites the idea as a 5-line pitch plus the 3 riskiest assumptions to test this week]. Never invents facts; writes [placeholders] where a number is missing.

PROMPT RULES (every agent):
- Prompt = ROLE (who you are, what you care about) + DATA (the user's full input, pasted every time) + FORMAT.
- First lines of every answer are machine-readable fields, e.g. "VERDICT: INVEST or PASS" and "SCORE: 0-10". Then short markdown sections. Hard word limit (under 170 words).
- Blunt but fair, simple English for Indian students. Add a language switch (English / Hinglish) that appends a LANGUAGE line to every prompt.

FLOW:
- Run agents 1-4 (at most 2 at a time), then the final agent with their answers.
- Stream every answer live into its own card: Queued → Thinking → Writing → a stamp from the VERDICT field.
- A dark scoreboard at the top: how many agents said yes, average score, total time.
- Stop button, plus a "Re-test" button that runs the judges again on the fixed version and shows before → after.
- Preload a realistic sample input (tagged "Sample") so the page works in one click.
- A second tab, "Run it free in Claude chat", that shows every agent's prompt filled with the user's input, with a Copy button.

TECH:
- One HTML file, no build step, no backend, no API key.
- Call Claude through the claude.ai artifact runtime: `const sample = await window.claude.use("sample")`, then `await sample(prompt, { onText: ({text}) => ..., signal })`. Publish it as a claude.ai artifact with the `sample` capability. If `window.claude` is missing, show a banner and keep the copy-paste tab working.
- Never put model output into innerHTML without escaping it.
- Clean, high-contrast design that reads well in a phone screen recording; works on mobile.

Before writing code, show me the agent list and every prompt so I can tweak them.
```

## Ideas you can swap in

| Panel | Judges | Final agent |
|---|---|---|
| LinkedIn Profile Panel | Recruiter, Hiring Manager, Peer, Brand Expert | Rewrites headline + About |
| DSA Interview Panel | Interviewer, Optimiser, Edge-case Hunter, Code Reviewer | Model answer + complexity |
| Internship Email Panel | Founder, HR, Spam filter | Rewrites the cold email |
| Portfolio Panel | Designer, Recruiter, Senior Dev | Top 5 fixes in order |
| College Fest Pitch | Sponsor, Student, Principal | Final sponsorship deck outline |

## Test it properly

1. First run every agent prompt in a **separate normal chat**. Tweak until the answers are sharp.
2. Then build the page. Try the sample, then a really weak input (it should get rejected), then a strong one (it should pass).
3. Check on your phone and in light and dark mode.
