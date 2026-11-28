/**
 * TriagePilot — pure triage rules.
 *
 * No Forge imports here on purpose: every function in this module is a pure
 * function of its inputs, so it can be unit-tested with plain `node --test`
 * and reused by the Rovo actions, the issue trigger and the issue panel.
 *
 * The scoring is deliberately transparent: every suggestion carries the
 * reasons behind it, so a human can disagree with the agent and the agent
 * can explain itself.
 */

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with',
  'when', 'after', 'before', 'is', 'are', 'was', 'were', 'it', 'its',
  'this', 'that', 'please', 'not', 'no', 'yes', 'we', 'i', 'you', 'they',
  'he', 'she', 'our', 'your', 'their', 'from', 'by', 'at', 'as', 'be',
  'have', 'has', 'had', 'do', 'does', 'did', 'can', 'could', 'should',
  'will', 'would', 'there', 'here', 'what', 'how', 'why', 'which', 'who',
  'but', 'if', 'then', 'than', 'so', 'such', 'into', 'about', 'over',
  'under', 'up', 'down', 'out', 'off', 'again', 'also', 'just', 'only',
  'very', 'more', 'most', 'some', 'any', 'all', 'each', 'other', 'new',
  'old', 'get', 'got', 'make', 'made', 'use', 'used', 'using', 'via',
]);

// [regex, weight, reason] — matched against summary + description.
const PRIORITY_SIGNALS = [
  [/data loss|losing data|deleted data|corrupt/i, 40, 'mentions data loss'],
  [/security|vulnerab|exploit|breach|injection|xss|csrf/i, 40, 'mentions a security concern'],
  [/crash|crashes|crashing|fatal|unusable|completely broken|down\b/i, 35, 'reports a crash or outage'],
  [/blocker|blocked|blocking|can.?not (work|proceed|continue|deploy|ship)/i, 30, 'blocks other work'],
  [/production|prod\b|live site|customers? (can.?not|unable|affected)|affecting (all|every|most)/i, 25, 'affects production or customers'],
  [/regression|broke|broken|stopped working|no longer works/i, 20, 'reports a regression'],
  [/urgent|asap|immediately|critical|emergency|sev[- ]?1|p0\b/i, 20, 'marked urgent by the reporter'],
  [/payment|billing|checkout|login|sign.?in|auth/i, 15, 'touches login, billing or checkout'],
  [/slow|performance|timeout|latency|memory leak/i, 10, 'reports a performance problem'],
  [/typo|copy|wording|translation|color|spacing|alignment/i, -15, 'looks cosmetic'],
  [/nice to have|nice-to-have|polish|enhancement|wishlist|someday|low priority/i, -15, 'reads as low urgency'],
];

const TYPE_SIGNALS = [
  [/crash|error|exception|fail|bug|broken|does ?n'?t work|does not work|not working|wrong|incorrect|unexpected/i, 'bug'],
  [/add|implement|support|feature|request|enhancement|allow|enable|introduce/i, 'feature'],
  [/how (do|can|to)|question|why does|what is|clarif|document|docs|guide|explain/i, 'question'],
  [/refactor|cleanup|tech.?debt|upgrade|migrate|chore|dependency/i, 'task'],
];

const LABEL_SIGNALS = [
  [/security|vulnerab|exploit/i, 'security'],
  [/performance|slow|latency|timeout/i, 'performance'],
  [/regression/i, 'regression'],
  [/ux|ui\b|design|layout|accessibility|a11y/i, 'ux'],
  [/api\b|endpoint|integration|webhook/i, 'api'],
  [/mobile|ios|android/i, 'mobile'],
  [/payment|billing|checkout|invoice/i, 'billing'],
  [/login|auth|permission|role|access/i, 'auth'],
  [/docs|documentation|guide|readme/i, 'docs'],
];

const PRIORITY_BANDS = [
  [70, 'Highest'],
  [45, 'High'],
  [20, 'Medium'],
  [0, 'Low'],
];

function normalizeText(issue) {
  const parts = [issue.summary || '', issue.description || ''];
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Score an issue's urgency from its text. Returns a 0-100 score and the
 * reasons that contributed to it.
 */
export function scorePriority(issue) {
  const text = normalizeText(issue);
  let score = 10; // every reported issue starts slightly above zero
  const reasons = [];

  for (const [pattern, weight, reason] of PRIORITY_SIGNALS) {
    if (pattern.test(text)) {
      score += weight;
      reasons.push(reason);
    }
  }

  // Reporters who filed a bug against a release that is already out the door
  // usually need a faster answer than a fresh feature request.
  if ((issue.issueType || '').toLowerCase() === 'bug') score += 5;

  score = Math.max(0, Math.min(100, score));
  const priority = PRIORITY_BANDS.find(([min]) => score >= min)[1];
  return { score, priority, reasons };
}

/** Guess the kind of work an issue describes. */
export function classifyIssue(issue) {
  const text = normalizeText(issue);
  for (const [pattern, type] of TYPE_SIGNALS) {
    if (pattern.test(text)) return type;
  }
  return 'task';
}

/** Suggest labels from the issue text. */
export function suggestLabels(issue) {
  const text = normalizeText(issue);
  const labels = [];
  for (const [pattern, label] of LABEL_SIGNALS) {
    if (pattern.test(text)) labels.push(label);
  }
  return [...new Set(labels)].slice(0, 5);
}

/** Keywords used to hunt for duplicates: meaningful words from the summary. */
export function extractKeywords(summary, maxKeywords = 4) {
  return (summary || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word))
    .filter((word, index, all) => all.indexOf(word) === index)
    .slice(0, maxKeywords);
}

/**
 * Run the full triage for one issue. Pure: takes the Jira issue fields and
 * returns the complete triage report.
 */
export function buildTriage(issue) {
  const { score, priority, reasons } = scorePriority(issue);
  const issueType = classifyIssue(issue);
  const labels = suggestLabels(issue);

  // Confidence is highest when several independent signals agree, and when
  // the reporter actually wrote a description to work from.
  const hasDescription = (issue.description || '').trim().length > 20;
  const signalCount = reasons.length;
  const confidence = Math.max(
    0.35,
    Math.min(0.97, 0.45 + signalCount * 0.12 + (hasDescription ? 0.1 : -0.15)),
  );

  return {
    issueKey: issue.key,
    priority,
    priorityScore: score,
    issueType,
    labels,
    confidence: Math.round(confidence * 100) / 100,
    reasons,
    summary: `${priority} priority ${issueType} — ${reasons[0] || 'no strong urgency signal in the text'}.`,
    triagedAt: new Date().toISOString(),
  };
}
