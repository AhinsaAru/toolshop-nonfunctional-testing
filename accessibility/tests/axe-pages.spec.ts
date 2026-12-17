import { expect, test, type Page } from '@playwright/test';
import type { AxeResults } from 'axe-core';
import { countByImpact, formatViolations, scanPage } from '../utils/axe-helper';
import { splitKnown } from '../utils/known-issues';

/**
 * Fail on any violation that is not a logged defect (see utils/known-issues.ts).
 * A11Y_STRICT=1 fails on every violation, known or not, e.g. to recount for the report.
 */
function expectNoNewViolations(results: AxeResults, testInfo: import('@playwright/test').TestInfo) {
  const strict = process.env.A11Y_STRICT === '1';
  const { fresh, known } = strict ? { fresh: results.violations, known: [] } : splitKnown(results.violations);
  for (const k of known) {
    testInfo.annotations.push({ type: 'known defect', description: `${k.defect}: ${k.rule} (${k.nodes} element(s))` });
  }
  expect(fresh, formatViolations(fresh)).toEqual([]);
}

/**
 * WCAG 2.1 AA scan (tags wcag2a, wcag2aa, wcag21a, wcag21aa) of each key Toolshop page.
 * One test per page, so the report shows exactly which pages fail.
 * Any violation that is not already a logged defect fails the test; log new ones in docs/defects/
 * and add them to utils/known-issues.ts once logged.
 */

const API_URL = process.env.API_URL ?? 'http://localhost:8091';
const CUSTOMER = { email: 'customer@practicesoftwaretesting.com', password: 'welcome01' };

interface PageCase {
  name: string;
  path: string | (() => Promise<string>);
  /** Wait for this before scanning, so Angular has rendered real content. */
  ready: string;
  login?: boolean;
  /** Steps after navigation that put the page in the state to scan. */
  action?: (page: Page) => Promise<void>;
}

let firstProductId: string | undefined;

async function productPath(): Promise<string> {
  if (!firstProductId) {
    const res = await fetch(`${API_URL}/products?page=1`, { headers: { Accept: 'application/json' } });
    const body = (await res.json()) as { data: { id: string }[] };
    firstProductId = body.data[0].id;
  }
  return `/product/${firstProductId}`;
}

const PAGES: PageCase[] = [
  { name: 'home', path: '/', ready: '[data-test^="product-"]' },
  { name: 'product-detail', path: productPath, ready: '[data-test="add-to-cart"]' },
  { name: 'category-hand-tools', path: '/category/hand-tools', ready: '[data-test^="product-"]' },
  {
    name: 'search-results',
    path: '/',
    ready: '[data-test="search-caption"]',
    action: async (page) => {
      const query = page.locator('[data-test="search-query"]');
      // On narrow screens the search box sits inside the collapsed Filters panel.
      if (!(await query.isVisible())) await page.locator('[data-test="filters"]:visible').first().click();
      await query.fill('hammer');
      await page.locator('[data-test="search-submit"]').click();
    },
  },
  { name: 'contact', path: '/contact', ready: 'form' },
  { name: 'login', path: '/auth/login', ready: '[data-test="email"]' },
  { name: 'register', path: '/auth/register', ready: 'form' },
  { name: 'forgot-password', path: '/auth/forgot-password', ready: 'form' },
  { name: 'cart-checkout', path: '/checkout', ready: 'body' },
  { name: 'account', path: '/account', ready: '[data-test="page-title"]', login: true },
];

async function login(page: Page) {
  await page.goto('/auth/login');
  await page.locator('[data-test="email"]').fill(CUSTOMER.email);
  await page.locator('[data-test="password"]').fill(CUSTOMER.password);
  await page.locator('[data-test="login-submit"]').click();
  await page.waitForURL(/\/account/);
}

for (const p of PAGES) {
  test(`${p.name} has no WCAG 2.1 AA violations`, async ({ page }, testInfo) => {
    if (p.login) await login(page);
    const path = typeof p.path === 'string' ? p.path : await p.path();

    await page.goto(path);
    await page.waitForLoadState('networkidle');
    if (p.action) await p.action(page);
    await page.locator(p.ready).first().waitFor();

    const results = await scanPage(page, testInfo, p.name);
    const counts = countByImpact(results.violations);
    testInfo.annotations.push({
      type: 'axe',
      description: `critical ${counts.critical}, serious ${counts.serious}, moderate ${counts.moderate}, minor ${counts.minor}`,
    });

    expectNoNewViolations(results, testInfo);
  });
}

test('login form errors are announced and tied to their fields', async ({ page }, testInfo) => {
  await page.goto('/auth/login');
  await page.locator('[data-test="login-submit"]').click();
  // Scan the page in its error state: error text must be programmatically linked (3.3.1, 4.1.2).
  const results = await scanPage(page, testInfo, 'login-errors');
  expectNoNewViolations(results, testInfo);
});
