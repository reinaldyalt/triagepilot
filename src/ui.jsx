/**
 * TriagePilot — Jira issue panel (UI Kit).
 *
 * Shows the latest triage for the open issue and lets anyone re-run it.
 * Data work happens in `useAction` updaters, which run in the Forge
 * function runtime, so the panel can call the Jira API directly.
 */

import ForgeUI, {
  Button,
  Fragment,
  render,
  SectionMessage,
  StatusLozenge,
  Tag,
  TagGroup,
  Text,
  useAction,
  useProductContext,
} from '@forge/ui';
import { getStoredTriage, triageIssueByKey } from './jira.js';

const LOZENGE_BY_PRIORITY = {
  Highest: 'removed',
  High: 'moved',
  Medium: 'new',
  Low: 'success',
};

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key || '';

  const [triage, runTriage] = useAction(
    async (previous, payload) => {
      if (payload?.run) return triageIssueByKey(issueKey);
      return previous;
    },
    async () => (issueKey ? getStoredTriage(issueKey) : null),
  );

  return (
    <Fragment>
      <Text>
        TriagePilot reads the summary and description, then suggests a
        priority, a type, labels and — via Rovo — duplicates and an assignee.
      </Text>

      {!triage && (
        <SectionMessage title="Not triaged yet" appearance="info">
          <Text>
            No triage has been stored for {issueKey || 'this issue'} yet. New
            issues are triaged automatically on creation — or run it now.
          </Text>
        </SectionMessage>
      )}

      {triage && (
        <Fragment>
          <Text>
            <StatusLozenge
              text={`${triage.priority} priority`}
              appearance={LOZENGE_BY_PRIORITY[triage.priority] || 'default'}
            />
            {'  '}
            {triage.issueType} · confidence {Math.round(triage.confidence * 100)}%
          </Text>
          <Text>{triage.summary}</Text>
          {triage.reasons.length > 0 && (
            <Text>Why: {triage.reasons.join('; ')}.</Text>
          )}
          {triage.labels.length > 0 && (
            <TagGroup>
              {triage.labels.map((label) => (
                <Tag key={label} text={label} />
              ))}
            </TagGroup>
          )}
          <Text>
            Triaged {new Date(triage.triagedAt).toLocaleString()}. Ask the
            TriagePilot agent in Rovo to check duplicates or suggest an
            assignee for this issue.
          </Text>
        </Fragment>
      )}

      <Button
        text={triage ? 'Re-run triage' : 'Run triage now'}
        onClick={() => runTriage({ run: true })}
      />
    </Fragment>
  );
};

export const run = render(<App />);
