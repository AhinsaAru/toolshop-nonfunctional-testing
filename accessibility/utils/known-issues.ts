import type { NodeResult, Result } from 'axe-core';

/**
 * Accessibility defects that are already logged in docs/defects/.
 *
 * Matching violations are reported in the test annotations but do not fail the build,
 * so CI stays green and fails only on NEW problems. Each entry matches specific elements
 * (by axe target selector or HTML), not a whole rule, so the same rule failing on any
 * other element still fails the test.
 *
 * When Toolshop fixes a defect: delete its entry here and set the defect file's Status to Closed.
 */
export interface KnownIssue {
  defect: string;
  rule: string;
  /** Matched against the node's target selector and its HTML. Omit to match every node for the rule. */
  match?: RegExp;
}

export const KNOWN_ISSUES: KnownIssue[] = [
  { defect: 'A11Y-001', rule: 'button-name', match: /btn-outline-secondary/ },
  { defect: 'A11Y-002', rule: 'select-name', match: /data-test="sort"/ },
  { defect: 'A11Y-004', rule: 'label-content-name-mismatch', match: /data-test="language-select"/ },
  // Filter sidebar and password-rule lists on several pages; all the same markup fault.
  { defect: 'A11Y-005', rule: 'list', match: /<ul\b/ },
  { defect: 'A11Y-006', rule: 'aria-valid-attr-value', match: /aria-controls="collapseExample"/ },
];

function nodeMatches(issue: KnownIssue, node: NodeResult): boolean {
  if (!issue.match) return true;
  return issue.match.test(`${node.target.join(' ')} ${node.html}`);
}

/**
 * Split axe violations into new ones (fail the test) and known ones (logged defects).
 * A violation is "known" only if every one of its failing nodes matches a known issue.
 */
export function splitKnown(violations: Result[]): { fresh: Result[]; known: { defect: string; rule: string; nodes: number }[] } {
  const fresh: Result[] = [];
  const known: { defect: string; rule: string; nodes: number }[] = [];

  for (const v of violations) {
    const issues = KNOWN_ISSUES.filter((k) => k.rule === v.id);
    const unknownNodes = v.nodes.filter((n) => !issues.some((k) => nodeMatches(k, n)));
    const knownCount = v.nodes.length - unknownNodes.length;
    if (knownCount > 0) known.push({ defect: issues.map((i) => i.defect).join('/'), rule: v.id, nodes: knownCount });
    if (unknownNodes.length > 0) fresh.push({ ...v, nodes: unknownNodes });
  }
  return { fresh, known };
}
