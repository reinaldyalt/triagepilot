# TriagePilot — Codegeist 2026 submission package

Everything below is ready to paste into the Devpost submission form at
https://codegeist2026.devpost.com/ — except the two items marked TODO, which
need a browser session (Forge deploy + demo video).

## Title

**TriagePilot — a Rovo agent that triages Jira issues in seconds**

## Tagline

Backlogs triage themselves: priority, labels, duplicates and the right
assignee for every Jira issue, explained, not guessed.

## Category

**Apps for Software Teams** — smarter issue triage that understands what
matters, so dev teams ship with confidence.

## Bonus prizes entered

1. **Best Agents — Rovo/Assignable agents** ($1,500): the app ships a
   `rovo:agent` module with three reusable `action` modules
   (`triage-issue`, `find-duplicates`, `suggest-assignee`).
2. **Best app with Atlassian MCP** ($1,500): the same three actions are
   exposed through a `rovo:mcp` module (`triagepilot-mcp`).

## Description (paste into Devpost)

TriagePilot is a Forge app that clears Jira backlogs the moment issues are
created. A Rovo agent answers plain-language requests — "Triage the newest
bugs", "Find duplicates of PROJ-123", "Who should work on this?" — by
calling three Forge actions that read the project's own data. A trigger
triages every new issue automatically (labels applied, triage comment
posted), and a Jira issue panel shows the latest triage with its reasoning
and a re-run button. The same actions are exposed over MCP, so any
MCP-compatible agent can use them too.

What makes it different: every suggestion is explainable. Priority comes
from a transparent 0–100 score (data loss, security, crashes, blockers and
production impact push it up; cosmetic wording pulls it down). Duplicates
come from a JQL search on the summary's keywords. The suggested assignee is
whoever most recently worked on similar issues in the same project and
component — real history, not round-robin. Confidence is highest when
several independent signals agree. The rules are pure functions with unit
tests (`npm test`); there are no paid services, no external APIs and no
LLM calls.

## How it meets the technology requirement

Built entirely on Atlassian Forge (`manifest.yml`): `rovo:agent` +
`action` modules for the agent, `rovo:mcp` for the MCP server,
`jira:issuePanel` (UI Kit) for the in-issue view, a `trigger` on
`avi:jira:created:issue` for automatic triage, and Forge storage for the
latest triage per issue. It integrates with Jira through the Forge `asApp`
client (`read:jira-work`, `write:jira-work`, `read:jira-user`) and calls no
third-party service.

## Links

- Source code: https://github.com/reinaldyalt/triagepilot
- Installation link for judges: TODO — generate after `forge deploy`
  (Forge → Distribute → Share app → copy installation link)
- Demo video (YouTube, public, under 5 minutes): TODO — record after
  install (script in DEPLOY.md)

## Testing instructions for judges

1. Open the installation link and install TriagePilot on a Jira Cloud site
   (free developer site works).
2. Create a new issue, for example: summary "App crashes on login for all
   users", description "Production is down, customers cannot sign in."
   Within seconds it gets the `auth` label and a triage comment
   (Highest priority bug).
3. Open the issue — the **TriagePilot** panel shows the triage, its
   reasons and confidence. Press "Re-run triage" to run it again.
4. In Rovo Chat ask: "Triage PROJ-123", "Find duplicates of PROJ-123",
   "Who should work on PROJ-123?" — the agent answers with the data.
5. (MCP) Connect any MCP client to the TriagePilot MCP server and call
   `triage-issue`, `find-duplicates` or `suggest-assignee`.

## Built with

Forge, Jira, Rovo, MCP. Node.js 22 runtime. MIT licensed.
