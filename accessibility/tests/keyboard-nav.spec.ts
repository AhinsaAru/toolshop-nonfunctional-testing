import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Keyboard-only checks axe cannot do:
 *   2.1.1 Keyboard, 2.1.2 No keyboard trap, 2.4.1 Bypass blocks,
 *   2.4.3 Focus order, 2.4.7 Focus visible.
 */

interface Focused {
  tag: string;
  text: string;
  dataTest: string | null;
  outline: string;
  boxShadow: string;
}

async function focused(page: Page): Promise<Focused | null> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    const style = getComputedStyle(el);
    return {
      tag: el.tagName.toLowerCase(),
      text: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().slice(0, 60),
      dataTest: el.getAttribute('data-test'),
      outline: `${style.outlineStyle} ${style.outlineWidth}`,
      boxShadow: style.boxShadow,
    };
  });
}

/** Press Tab n times and record what receives focus. */
async function tabThrough(page: Page, n: number): Promise<(Focused | null)[]> {
  const stops: (Focused | null)[] = [];
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('Tab');
    stops.push(await focused(page));
  }
  return stops;
}

function hasVisibleFocus(f: Focused): boolean {
  const outline = !f.outline.startsWith('none') && !f.outline.endsWith(' 0px');
  const shadow = f.boxShadow !== 'none' && f.boxShadow !== '';
  return outline || shadow;
}

async function isFocused(locator: Locator): Promise<boolean> {
  return locator.evaluate((el) => el === document.activeElement);
}

test.describe('keyboard navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-test^="product-"]').first().waitFor();
  });

  test('first Tab stop is a skip link to the main content (2.4.1)', async ({ page }) => {
    // Known defect A11Y-003: Toolshop has no skip link. Expected to fail; when this test starts
    // "unexpectedly passing", the defect is fixed: remove this line and close A11Y-003.
    test.fail(process.env.A11Y_STRICT !== '1', 'Known defect A11Y-003: no skip link');
    await page.keyboard.press('Tab');
    const first = await focused(page);
    expect(first, 'nothing took focus on the first Tab').not.toBeNull();
    expect(first!.text.toLowerCase(), `first focus was "${first!.text}" (${first!.tag})`).toMatch(/skip|main content/);

    await page.keyboard.press('Enter');
    const target = await page.evaluate(() => document.activeElement?.closest('main, [role="main"], #main, #content') !== null);
    expect(target, 'Enter on the skip link should move focus into the main content').toBe(true);
  });

  test('Tab order follows the visual order of the header (2.4.3)', async ({ page }, testInfo) => {
    const stops = await tabThrough(page, 12);
    await testInfo.attach('tab-order.json', { body: JSON.stringify(stops, null, 2), contentType: 'application/json' });

    const order = stops.map((s) => s?.dataTest).filter(Boolean) as string[];
    const expected = ['nav-home', 'nav-categories', 'nav-contact', 'nav-sign-in'];
    const positions = expected.map((id) => order.indexOf(id));
    expect(positions.every((p) => p >= 0), `missing header links in tab order: ${JSON.stringify(order)}`).toBe(true);
    expect([...positions].sort((a, b) => a - b), 'header links reached out of visual order').toEqual(positions);
  });

  test('every focused element has a visible focus indicator (2.4.7)', async ({ page }) => {
    const stops = (await tabThrough(page, 25)).filter((s): s is Focused => s !== null);
    const invisible = stops.filter((s) => !hasVisibleFocus(s));
    expect(invisible, `no visible focus on: ${invisible.map((s) => `${s.tag} "${s.text}"`).join(', ')}`).toEqual([]);
  });

  test('no keyboard trap: Tab eventually leaves the page content (2.1.2)', async ({ page }) => {
    const stops = await tabThrough(page, 150);
    const seen = new Set(stops.map((s) => JSON.stringify(s)));
    // A trap shows up as focus cycling between a handful of elements.
    expect(seen.size, 'focus cycled between very few elements, possible trap').toBeGreaterThan(10);
  });

  test('a product can be opened and added to the cart with the keyboard only (2.1.1)', async ({ page }) => {
    const product = page.locator('[data-test^="product-"]').first();
    await product.focus();
    expect(await isFocused(product), 'product card link cannot take focus').toBe(true);
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/product\//);

    const addToCart = page.locator('[data-test="add-to-cart"]');
    await addToCart.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-test="cart-quantity"]')).toHaveText(/\d+/);
  });

  test('Categories menu opens with Enter and closes with Escape, returning focus (2.1.1)', async ({ page }) => {
    const toggle = page.locator('[data-test="nav-categories"]');
    await toggle.focus();
    await page.keyboard.press('Enter');
    const menu = page.locator('[data-test="nav-hand-tools"]');
    await expect(menu).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    expect(await isFocused(toggle), 'focus should return to the Categories toggle after Escape').toBe(true);
  });

  test('login form can be completed and submitted with the keyboard (2.1.1)', async ({ page }) => {
    await page.goto('/auth/login');
    const email = page.locator('[data-test="email"]');
    await email.focus();
    await page.keyboard.type('customer@practicesoftwaretesting.com');
    await page.keyboard.press('Tab');
    expect(await isFocused(page.locator('[data-test="password"]')), 'Tab from email should reach password').toBe(true);
    await page.keyboard.type('welcome01');
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/account/);
  });
});
