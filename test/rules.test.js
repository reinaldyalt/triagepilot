import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTriage,
  classifyIssue,
  extractKeywords,
  scorePriority,
  suggestLabels,
} from '../src/rules.js';

test('a production crash is Highest priority with reasons', () => {
  const result = scorePriority({
    summary: 'App crashes on login for all users',
    description: 'Production is down, customers cannot sign in.',
    issueType: 'Bug',
  });
  assert.equal(result.priority, 'Highest');
  assert.ok(result.score >= 70);
  assert.ok(result.reasons.includes('reports a crash or outage'));
  assert.ok(result.reasons.includes('affects production or customers'));
});

test('a typo fix is Low priority', () => {
  const result = scorePriority({
    summary: 'Typo in the settings page copy',
    description: 'The word "recieve" should be "receive".',
    issueType: 'Bug',
  });
  assert.equal(result.priority, 'Low');
});

test('classifyIssue distinguishes bugs, features and questions', () => {
  assert.equal(classifyIssue({ summary: 'Login button does not work', description: '' }), 'bug');
  assert.equal(classifyIssue({ summary: 'Add dark mode support', description: '' }), 'feature');
  assert.equal(classifyIssue({ summary: 'How do I export a report?', description: '' }), 'question');
});

test('suggestLabels picks up security and performance signals', () => {
  const labels = suggestLabels({
    summary: 'Slow API endpoint leaks user data',
    description: 'The search endpoint is slow and exposes emails.',
  });
  assert.ok(labels.includes('performance'));
  assert.ok(labels.includes('api'));
});

test('extractKeywords drops stopwords and duplicates', () => {
  const keywords = extractKeywords('The login page crashes when the user clicks the login button');
  assert.deepEqual(keywords, ['login', 'page', 'crashes', 'user']);
  assert.ok(keywords.length <= 4);
});

test('buildTriage returns a complete, explainable report', () => {
  const triage = buildTriage({
    key: 'PROJ-42',
    summary: 'Checkout fails with a payment error',
    description: 'Customers cannot complete payment since yesterday, urgent.',
    issueType: 'Bug',
  });
  assert.equal(triage.issueKey, 'PROJ-42');
  assert.equal(triage.priority, 'Highest');
  assert.equal(triage.issueType, 'bug');
  assert.ok(triage.labels.includes('billing'));
  assert.ok(triage.confidence >= 0.35 && triage.confidence <= 1);
  assert.ok(triage.reasons.length > 0);
  assert.ok(triage.summary.length > 0);
  assert.ok(!Number.isNaN(Date.parse(triage.triagedAt)));
});
