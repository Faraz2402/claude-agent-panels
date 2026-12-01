# How these agent panels work (and how to make your own)

An "agent" here isn't magic. It's **one Claude call with one job**. A panel is a few of those calls run in a smart order. Five ideas make it work.

## 1. One agent = role + data + strict format

Every prompt has the same three parts:

```text
ROLE     You are the Tech Lead who will interview this candidate. Spot buzzwords…
DATA     === JOB DESCRIPTION === …   === CANDIDATE RESUME === …
FORMAT   Reply in exactly this format, with nothing before it:
         VERDICT: SHORTLIST or REJECT
         SCORE: <0-10>
         ## Claims I'd break in the interview
         - 3 to 5 bullets…
         Keep it under 170 words.
```

- The **role** gives the agent a point of view. The CEO and the Tech Lead notice different things in the same resume.
- The **data** is pasted in full every time. Claude doesn't remember earlier calls.
- The **format** makes answers short, comparable and easy for code to read.

## 2. Separate calls = honest, independent opinions

Each agent runs in its own call (or its own chat), so the Rival Applicant can't copy the CEO's opinion. That's why 7 judges give 7 different angles instead of one long answer.

## 3. Machine-readable first lines

The first lines of each answer are fields like `VERDICT: REJECT`, `SCORE: 4`, `CHANCE: 34%` or `WEEKS: 14`. The page reads them with a tiny parser:

```js
// "VERDICT: REJECT\nSCORE: 4\n## Why…" → { VERDICT: "REJECT", SCORE: "4" }
function parseHead(text, keys) {
  const fields = {};
  for (const line of text.split("\n").slice(0, 6)) {
    const m = line.match(/^\s*\**([A-Z]+)\**\s*:\s*(.+)$/);
    if (m && keys.includes(m[1])) fields[m[1]] = m[2].trim();
  }
  return fields;
}
```

Those fields drive the stamps (REJECTED / SHORTLISTED), the scoreboard and the before → after comparison.

## 4. Chain the agents: judges first, then a "fixer"

```
JOB:    ATS → Hiring Manager → [5 judges, 2 at a time] → Fixer (gets all 7 reports) → re-test
ROAST:  [Senior Dev + CTO in parallel] → Interviewer (gets both reviews) → grades each answer
GAP:    [Recruiter + Tech Lead in parallel] → Mentor (gets both reports) → roadmap
```

The last agent always gets the earlier answers pasted into its prompt. That's what "agents talking to each other" really means.

## 5. Guardrails in the prompt

- "Never invent jobs, projects or numbers. Write `[X%]` where a number is missing." This stops the Fixer from faking your resume.
- Word limits ("under 170 words") keep every card readable and fast.
- "Only well-known free resources, no URLs" stops the Mentor from making up links.

## How the page calls Claude

Inside a claude.ai artifact, the page asks the viewer's own Claude account:

```js
const sample = await window.claude.use("sample");      // null if not allowed or not on claude.ai
const { text } = await sample(prompt, {
  onText: ({ text }) => (card.textContent = text),   // stream the answer live
  signal: controller.signal,                          // a Stop button can abort it
});
```

The artifact has to be published with the `sample` capability (Claude Code does this when you ask). Outside claude.ai there's no `window.claude`, so the page falls back to showing the prompts for copy-paste.

## Make your own panel in 4 steps

1. **Pick a decision people are scared of.** Examples: "Will my startup idea work?", "Is my LinkedIn profile good?", "Will my DSA solution pass the interview?"
2. **List 3–7 judges who would really judge it**, each with a different lens (investor, customer, competitor, mentor…), and one final agent who fixes or plans.
3. **Write each judge as ROLE + DATA + FORMAT** (idea 1). Put a score or verdict on the first line.
4. **Test in plain chat first** (one chat per agent). Once the answers look good, give `MASTER-PROMPT.md` to Claude Code to turn them into a page.
