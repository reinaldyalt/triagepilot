/**
 * TriagePilot — Jira API layer.
 *
 * Talks to Jira through the Forge `asApp` client (the app's own identity, so
 * it works for Rovo actions, the issue-created trigger and the issue panel
 * alike) and stores the latest triage per issue in Forge app storage so the
 * panel can show it without re-running the analysis.
 */

import api, { route } from '@forge/api';
import { kvs as storage } from '@forge/kvs';
import { buildTriage, extractKeywords } from './rules.js';

const ISSUE_FIELDS = 'summary,description,issuetype,priority,status,labels,components,assignee,project';

function storageKey(issueKey) {
  return `triage:${issueKey}`;
}

async function requestJira(path, options) {
  const response = await api.asApp().requestJira(route([path]), options);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Jira API ${response.status} on ${path}: ${body.slice(0, 300)}`);
  }
  return response.text().then((t)=> (t ? JSON.parse(t) : null));
}

function toIssueInput(issue) {
  const fields = issue.fields || {};
  const description = (fields.description?.content || [])
    .flatMap((block) => block.content || [])
    .map((node) => node.text || '')
    .join(' ');
  return {
    key: issue.key,
    summary: fields.summary || '',
    description,
    issueType: fields.issuetype?.name || '',
    projectKey: fields.project?.key || '',
    components: (fields.components || []).map((c) => c.name),
  };
}

export async function fetchIssue(issueKey) {
  const issue = await requestJira(`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS}`);
  return toIssueInput(issue);
}

/** Run the full triage for one issue and remember the result. */
export async function triageIssueByKey(issueKey) {
  const issue = await fetchIssue(issueKey);
  const triage = buildTriage(issue);
  await storage.set(storageKey(issueKey), triage);
  return triage;
}

export async function getStoredTriage(issueKey) {
  return storage.get(storageKey(issueKey));
}

/** Find existing issues in the same project with a similar summary. */
export async function findDuplicates(issueKey) {
  const issue = await fetchIssue(issueKey);
  const keywords = extractKeywords(issue.summary);
  if (keywords.length === 0) {
    return { issueKey, keywords, duplicates: [] };
  }

  const summaryClause = keywords.map((w) => `summary ~ "${w}"`).join(' OR ');
  const jql = `project = ${issue.projectKey} AND key != ${issueKey} AND (${summaryClause}) ORDER BY updated DESC`;
  const result = await requestJira(
    `/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&maxResults=5&fields=summary,status`,
  );

  const duplicates = (result.issues || []).map((dup) => ({
    key: dup.key,
    summary: dup.fields?.summary || '',
    status: dup.fields?.status?.name || '',
  }));
  return { issueKey, keywords, duplicates };
}

/**
 * Suggest an assignee: whoever most recently worked on issues in the same
 * project (and component, when the issue has one). Real project history,
 * not a round-robin guess.
 */
export async function suggestAssignee(issueKey) {
  const issue = await fetchIssue(issueKey);
  const componentClause = issue.components.length
    ? ` AND component = "${issue.components[0]}"`
    : '';
  const jql = `project = ${issue.projectKey}${componentClause} AND assignee IS NOT EMPTY ORDER BY updated DESC`;
  const result = await requestJira(
    `/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&maxResults=20&fields=assignee`,
  );

  const counts = new Map();
  for (const hit of result.issues || []) {
    const assignee = hit.fields?.assignee;
    if (!assignee?.accountId) continue;
    const entry = counts.get(assignee.accountId) || {
      accountId: assignee.accountId,
      displayName: assignee.displayName || 'Unknown',
      recentIssues: 0,
    };
    entry.recentIssues += 1;
    counts.set(assignee.accountId, entry);
  }

  const ranked = [...counts.values()].sort((a, b) => b.recentIssues - a.recentIssues);
  const best = ranked[0];
  if (!best) {
    return {
      issueKey,
      assignee: null,
      rationale: 'No one in this project has a recent track record on similar work yet — the issue is unassigned by data, not by default.',
    };
  }
  return {
    issueKey,
    assignee: best,
    rationale: `${best.displayName} worked on ${best.recentIssues} recently updated issue(s) in ${issue.projectKey}${issue.components.length ? ` (${issue.components[0]})` : ''}, more than anyone else on the team.`,
  };
}

/** Apply a triage: add the suggested labels and leave a comment. */
export async function applyTriage(issueKey, triage) {
  if (triage.labels.length) {
    await requestJira(`/rest/api/3/issue/${issueKey}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ update: { labels: triage.labels.map((label) => ({ add: label })) } }),
    });
  }

  const comment = {
    body: {
      type: 'doc',
      version: 1,
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: `TriagePilot triage: ${triage.summary} Confidence ${Math.round(triage.confidence * 100)}%. Suggested labels: ${triage.labels.join(', ') || 'none'}.`,
            },
          ],
        },
      ],
    },
  };
  await requestJira(`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(comment),
  });
  return triage;
}
return response.text().then((t) => (t ? 
