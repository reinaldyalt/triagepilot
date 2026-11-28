# TriagePilot

A Rovo agent for Jira that triages issues in seconds — suggested priority,
issue type, labels, likely duplicates and the best assignee, all grounded in
your project's own data. Built with Atlassian Forge for Codegeist 2026.

## The problem

Backlogs grow faster than anyone can triage them. New issues sit untriaged,
urgent bugs hide behind vague titles, the same bug gets reported three times,
and the person who could fix it fastest never hears about it. Triage is
important, repetitive, and almost always late.

## What TriagePilot does

- **Rovo agent** — Ask in plain language: *"Triage the newest bugs in this
  project"*, *"Find duplicates of PROJ-123"*, *"Who should work on this?"*
  The agent calls three Forge actions and explains every suggestion with its
  reasons, never inventing a priority.
- **Automatic triage on creation** — A trigger runs on every new Jira issue:
  it scores the issue, applies the suggested labels, and posts a triage
  comment, so nothing ever sits untriaged.
- **Jira issue panel** — Open any issue and see its latest triage: priority,
  type, labels, confidence and the reasoning behind it, with a button to
  re-run the triage at any time.
- **MCP server** — The same three actions are exposed through a Forge
  `rovo:mcp` module, so any MCP-compatible agent can triage, find duplicates
  and suggest assignees too.

## How the triage works

No black box. Every suggestion is explainable:

- **Priority (0–100 score → Highest/High/Medium/Low)** from transparent
  keyword signals: data loss, security, crashes, blockers, production impact
  and regressions push the score up; cosmetic wording pulls it down.
- **Issue type** (bug / feature / question / task) from the language of the
  summary and description.
- **Labels** from the issue's topic: `security`, `performance`, `regression`,
  `ux`, `api`, `mobile`, `billing`, `auth`, `docs`.
- **Duplicates** — JQL search over the same project using the summary's
  meaningful keywords, ranked by recency.
- **Assignee** — whoever most recently worked on similar issues in the same
  project and component. Real project history, not a round-robin guess.
- **Confidence** — highest when several independent signals agree and the
  reporter wrote a real description.

The pure rules live in `src/rules.js` and are unit-tested (`npm test`);
the Jira calls live in `src/jira.js`. No paid services, no external APIs,
no LLM calls — the app runs entirely on Forge and the Jira REST API.

## Project layout

```
manifest.yml            Forge modules, permissions and runtime
src/
  index.js              Rovo action handlers + issue-created trigger
  jira.js               Jira REST calls + Forge storage
  rules.js              Pure, tested triage rules
  ui.jsx                Jira issue panel (UI Kit)
static/
  triagepilot-icon.svg  App icon
test/
  rules.test.js         Unit tests for the triage rules
```

## Install

Requires the [Forge CLI](https://developer.atlassian.com/platform/forge/getting-started/)
and a free Atlassian Cloud developer site.

```bash
npm install
forge login
forge register        # assigns the app ID in manifest.yml
forge deploy
forge install         # pick your Jira site, then open any issue
```

To let judges try it, create an installation link:

```bash
forge install --help  # see sharing options
```

## Use it

- In Rovo Chat: *"Triage PROJ-123"* or *"Who should work on PROJ-123?"*
- Open any Jira issue: the **TriagePilot** panel shows the latest triage.
- Create a new issue: it is triaged automatically within seconds.

## Tests

```bash
npm test
```

## License

MIT — see `LICENSE`.
