import ForgeUI, { Button, Fragment, render, SectionMessage, StatusLozenge, Tag, TagGroup, Text, useAction, useProductContext } from '@forge/ui';
import { getStoredTriage, triageIssueByKey } from './jira.js';

const h = ForgeUI.createElement;
const LOZENGE_BY_PRIORITY = { Highest: 'removed', High: 'moved', Medium: 'new', Low: 'success' };

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key || '';
  const [triage, runTriage] = useAction(async (previous, payload) => {
    if (!issueKey) return null;
    if (payload?.rerun) return triageIssueByKey(issueKey, { postComment: true, applyLabels: true });
    return (await getStoredTriage(issueKey)) || triageIssueByKey(issueKey, { postComment: false, applyLabels: true });
  });
  const result = triage?.result || triage;
  const children = [
    h(Text, null, 'TriagePilot reads the summary and description, then suggests a priority, a type, labels and \u2014 via Rovo \u2014 duplicates and an assignee.'),
  ];
  if (result && result.priority) {
    children.push(h(Text, null, 'Priority: ', h(StatusLozenge, { text: result.priority, appearance: LOZENGE_BY_PRIORITY[result.priority] || 'default' })));
    children.push(h(Text, null, 'Type: ' + (result.issueType || 'Task')));
    children.push(h(Text, null, 'Confidence: ' + Math.round((result.confidence || 0) * 100) + '%'));
    if (result.reason) children.push(h(Text, null, result.reason));
    if (Array.isArray(result.labels) && result.labels.length) {
      children.push(h(TagGroup, null, ...result.labels.map((label) => h(Tag, { text: label }))));
    }
    if (result.assigneeSuggestion) children.push(h(Text, null, 'Suggested assignee: ' + result.assigneeSuggestion));
    if (Array.isArray(result.duplicates) && result.duplicates.length) {
      children.push(h(SectionMessage, { title: 'Possible duplicates', appearance: 'warning' }, h(Text, null, result.duplicates.map((d) => d.key).join(', '))));
    }
  } else {
    children.push(h(Text, null, 'No triage stored for this issue yet. Run triage to analyse it now.'));
  }
  children.push(h(Button, { text: 'Run triage', onClick: () => runTriage({ rerun: true }) }));
  return h(Fragment, null, ...children);
};

export const run = render(h(App));
