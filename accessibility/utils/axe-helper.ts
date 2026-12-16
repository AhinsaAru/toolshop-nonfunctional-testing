import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';
import type { AxeResults, Result } from 'axe-core';

export const WCAG_21_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor'] as const;

export interface ScanOptions {
  /** CSS selectors to leave out, e.g. third-party widgets. Give a reason next to each one. */
  exclude?: string[];
  /** Limit the scan to part of the page. */
  include?: string;
  /** axe rule ids to switch off. Record each one as a known defect in docs/defects/. */
  disableRules?: string[];
}

/**
 * Run axe with the WCAG 2.1 A + AA tags, attach the raw JSON and a readable
 * summary to the Playwright report, and return the results.
 */
export async function scanPage(
  page: Page,
  testInfo: TestInfo,
  name: string,
  options: ScanOptions = {},
): Promise<AxeResults> {
  let builder = new AxeBuilder({ page }).withTags(WCAG_21_AA_TAGS);
  if (options.include) builder = builder.include(options.include);
  for (const selector of options.exclude ?? []) builder = builder.exclude(selector);
  if (options.disableRules?.length) builder = builder.disableRules(options.disableRules);

  const results = await builder.analyze();

  await testInfo.attach(`axe-${name}.json`, {
    body: JSON.stringify(results, null, 2),
    contentType: 'application/json',
  });
  if (results.violations.length) {
    await testInfo.attach(`axe-${name}.txt`, {
      body: formatViolations(results.violations),
      contentType: 'text/plain',
    });
  }
  return results;
}

/** One block per rule: impact, rule id, WCAG criteria, help link, then each failing node. */
export function formatViolations(violations: Result[]): string {
  const sorted = [...violations].sort(
    (a, b) => IMPACT_ORDER.indexOf(a.impact ?? 'minor') - IMPACT_ORDER.indexOf(b.impact ?? 'minor'),
  );
  return sorted
    .map((v) => {
      const criteria = v.tags.filter((t) => /^wcag\d{3,}$/.test(t)).map(toCriterion).join(', ');
      const nodes = v.nodes
        .map((n) => `    - ${n.target.join(' ')}\n      ${n.failureSummary?.replace(/\n/g, '\n      ') ?? ''}`)
        .join('\n');
      return `[${(v.impact ?? 'n/a').toUpperCase()}] ${v.id} (${criteria || 'best practice'}): ${v.help}\n  ${v.helpUrl}\n${nodes}`;
    })
    .join('\n\n');
}

/** 'wcag143' -> '1.4.3', 'wcag1410' -> '1.4.10' */
export function toCriterion(tag: string): string {
  const d = tag.replace('wcag', '');
  return `${d[0]}.${d[1]}.${d.slice(2)}`;
}

/** Count violations per impact level, for test titles and summaries. */
export function countByImpact(violations: Result[]): Record<string, number> {
  const counts: Record<string, number> = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  for (const v of violations) counts[v.impact ?? 'minor'] += 1;
  return counts;
}
