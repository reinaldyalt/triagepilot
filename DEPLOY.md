# TriagePilot — deploy checklist (human steps)

The code is complete, tested and manifest-validated. The steps below need
a browser / an Atlassian account, so they are for the human (or a
browser-capable session). Nothing here costs money: Forge has a free tier,
the Atlassian Cloud developer site is free, and the app makes no LLM calls.

## 0. Prerequisites

- Node.js 18+ and the Forge CLI: `npm install -g @forge/cli`
- A free Atlassian account + a free Jira Cloud developer site
  (https://developer.atlassian.com/ — "Get started", free)
- This repo checked out: `git clone https://github.com/reinaldyalt/triagepilot`

## 1. Log in and register (one time)

```bash
cd triagepilot
npm install
forge login                 # browser login with the Atlassian account
forge register              # assigns the real app ID (replaces the placeholder in manifest.yml)
```

## 2. Deploy and install

```bash
forge deploy
forge install               # choose the Jira dev site when asked
forge lint                  # should pass; fix anything it flags
```

## 3. Create the installation link for judges

Forge → Distribute your app → "Start sharing your app", or:

```bash
forge install --help
```

Copy the installation link into `SUBMISSION.md` and the Devpost form.

## 4. Smoke-test (2 minutes)

1. In Jira, create an issue: summary `App crashes on login for all users`,
   description `Production is down, customers cannot sign in.`
2. Wait a few seconds, refresh: the issue should have the `auth` label and
   a TriagePilot triage comment (Highest priority bug).
3. Open the issue: the **TriagePilot** panel shows the triage. Press
   "Re-run triage".
4. In Rovo Chat: `Triage PROJ-123`, `Find duplicates of PROJ-123`,
   `Who should work on PROJ-123?`

## 5. Record the demo video (under 5 minutes, public YouTube)

Script (screen recording, no facecam needed):

1. (0:00–0:30) The problem: an untriaged backlog; show a Jira board with
   new unlabelled issues.
2. (0:30–1:30) Create the crash-on-login issue live; show the label and
   triage comment appearing, then the issue panel with reasons and
   confidence.
3. (1:30–3:00) Rovo Chat: triage, duplicates, assignee — three questions,
   three grounded answers.
4. (3:00–4:00) Show the code briefly: `src/rules.js` (transparent scoring)
   and `manifest.yml` (`rovo:agent` + `rovo:mcp` modules); run `npm test`.
5. (4:00–4:30) Close: what it is, who it is for, installation link in the
   description.

Upload to YouTube as **public**, copy the link into the Devpost form.

## 6. Submit on Devpost

1. Open https://codegeist2026.devpost.com/ and click **Join Hackathon**
   (free Devpost account, or log in).
2. **Enter a Submission** — paste everything from `SUBMISSION.md`:
   title, tagline, description, category (Apps for Software Teams),
   bonus prizes (Best Agents, Best app with Atlassian MCP), repo link,
   installation link, YouTube link, testing instructions.
3. Submit before **22 December 2026, 12:00 PM PT (23 December, 03:00 WIB)**.

## Notes

- The `app.id` in `manifest.yml` is a placeholder UUID. `forge register`
  replaces it with the real ID — commit the change before deploying.
- The app never calls Forge LLMs and has no external dependencies, so
  there is nothing to pay for and no API key to configure.
- If `forge deploy` complains about scopes, accept the permission prompt
  in the browser: `read:jira-work`, `write:jira-work`, `read:jira-user`,
  `storage:app`.
