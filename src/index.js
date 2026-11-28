/**
 * TriagePilot — Forge function entry points.
 *
 * Three Rovo actions (each one is also exposed through the MCP server),
 * plus the automatic triage that runs when a Jira issue is created.
 */

import {
  applyTriage,
  findDuplicates as findDuplicatesInJira,
  suggestAssignee as suggestAssigneeInJira,
  triageIssueByKey,
} from './jira.js';

function requireIssueKey(payload) {
  const issueKey = (payload?.issueKey || '').trim().toUpperCase();
  if (!issueKey || !/^[A-Z][A-Z0-9]+-\d+$/.test(issueKey)) {
    throw new Error('Provide a valid Jira issue key, for example PROJ-123.');
  }
  return issueKey;
}

function jsonResult(value) {
  return { result: JSON.stringify(value) };
}

export async function triageIssue(payload) {
  const triage = await triageIssueByKey(requireIssueKey(payload));
  return jsonResult(triage);
}

export async function findDuplicates(payload) {
  const result = await findDuplicatesInJira(requireIssueKey(payload));
  return jsonResult(result);
}

export async function suggestAssignee(payload) {
  const result = await suggestAssigneeInJira(requireIssueKey(payload));
  return jsonResult(result);
}

/**
 * Trigger: avi:jira:created:issue. Every new issue gets triaged the moment
 * it is created — labels applied, triage comment posted, result stored for
 * the issue panel. Failures are logged, never thrown: a triage hiccup must
 * not break issue creation.
 */
export async function autoTriage(event) {
  try {
    const issueKey = event?.issue?.key;
    if (!issueKey) {
      console.log('autoTriage: event carried no issue key, skipping.');
      return;
    }
    const triage = await triageIssueByKey(issueKey);
    await applyTriage(issueKey, triage);
    console.log(`autoTriage: ${issueKey} triaged as ${triage.priority} ${triage.issueType}.`);
  } catch (error) {
    console.error(`autoTriage failed: ${error.message}`);
  }
}
