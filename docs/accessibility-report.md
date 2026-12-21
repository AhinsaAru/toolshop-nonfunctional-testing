# Accessibility test report: Toolshop

Source: Playwright HTML report (`accessibility/reports/html`). Each failing test has an
`axe-<page>.json` and `axe-<page>.txt` attachment listing the violations.

## 1. Summary

| | |
|---|---|
| Standard | WCAG 2.1 level AA (axe tags wcag2a, wcag2aa, wcag21a, wcag21aa) |
| Date | 2026-12-16 |
| Toolshop version | Sprint 5, Docker image `testsmith/practice-software-testing-sprint5-ui`, local |
| Pages scanned | 10 pages + login form in its error state = 11 page states, on desktop and mobile (Pixel 7 viewport) |
| Tools | axe-core 4.14 via @axe-core/playwright, Playwright 1.65.2, Chromium 159 |
| Automated keyboard tests | 7, of which 6 pass |
| Result | **Desktop: 0 of 11 page states pass axe. Mobile: 7 of 11 pass. 6 distinct defects: 2 High, 3 Medium, 1 Low** |

All violations are WCAG level A, the minimum level. No AA-only violations (e.g. colour contrast) were found.

## 2. Results per page

Counts are axe rules violated per page (one rule can fail on several elements).

| Page | Critical | Serious | Moderate | Minor | Result | Defects |
|---|---:|---:|---:|---:|---|---|
| Home | 0 | 2 | 0 | 0 | FAIL | A11Y-004, A11Y-005 |
| Product detail | 0 | 1 | 0 | 0 | FAIL | A11Y-004 |
| Category: hand tools | 1 | 2 | 0 | 0 | FAIL | A11Y-002, A11Y-004, A11Y-005 |
| Search results | 0 | 2 | 0 | 0 | FAIL | A11Y-004, A11Y-005 |
| Contact | 0 | 1 | 0 | 0 | FAIL | A11Y-004 |
| Login | 1 | 1 | 0 | 0 | FAIL | A11Y-001, A11Y-004 |
| Login (error state) | 1 | 1 | 0 | 0 | FAIL | A11Y-001, A11Y-004 |
| Register | 1 | 2 | 0 | 0 | FAIL | A11Y-001, A11Y-004, A11Y-005 |
| Forgot password | 0 | 1 | 0 | 0 | FAIL | A11Y-004 |
| Checkout (cart) | 0 | 1 | 0 | 0 | FAIL | A11Y-004 |
| Account (logged in) | 0 | 1 | 0 | 0 | FAIL | A11Y-004 |
| **Total** | **4** | **15** | **0** | **0** | | |

### Mobile (Pixel 7 viewport)

The header navigation collapses on mobile, so the language button (A11Y-004) is hidden and not scanned.
That is why most pages pass on mobile.

| Page | Critical | Serious | Result | Defects |
|---|---:|---:|---|---|
| Home, product detail, category, contact, forgot password, checkout, account | 0 | 0 | PASS | |
| Search results (Filters panel opened) | 1 | 1 | FAIL | A11Y-006, A11Y-005 |
| Login, login (error state) | 1 | 0 | FAIL | A11Y-001 |
| Register | 1 | 1 | FAIL | A11Y-001, A11Y-005 |

## 3. Defects by WCAG criterion

| WCAG criterion | Level | axe rule / test | Impact | Pages | Element | Defect |
|---|---|---|---|---|---|---|
| 4.1.2 Name, Role, Value | A | button-name | critical | 3 (login, login errors, register) | Show-password eye button `.btn-outline-secondary` | [A11Y-001](defects/A11Y-001-password-toggle-no-name.md) |
| 4.1.2 Name, Role, Value | A | select-name | critical | 1 (category) | Sort dropdown `select[data-test="sort"]` | [A11Y-002](defects/A11Y-002-sort-select-no-label.md) |
| 2.4.1 Bypass Blocks | A | keyboard test: skip link | n/a | all | No skip link; first Tab stop is "Documentation" | [A11Y-003](defects/A11Y-003-no-skip-link.md) |
| 2.5.3 Label in Name | A | label-content-name-mismatch | serious | 11 (all) | Language button `#language`: shows "EN", named "Select language" | [A11Y-004](defects/A11Y-004-language-button-label-mismatch.md) |
| 1.3.1 Info and Relationships | A | list | serious | 4 (home, category, search, register) | `<ul>` containing `<fieldset>` / `<div>`; `#passwordHelp > ul` | [A11Y-005](defects/A11Y-005-invalid-list-markup.md) |
| 4.1.2 Name, Role, Value | A | aria-valid-attr-value | critical | 1 (search, mobile only) | Filters toggle `aria-controls="collapseExample"`, target missing | [A11Y-006](defects/A11Y-006-filters-toggle-broken-aria-controls.md) |

## 4. Keyboard testing (automated)

| Check | WCAG | Result | Notes |
|---|---|---|---|
| Skip link is first Tab stop and moves focus to main | 2.4.1 | FAIL | A11Y-003 |
| Tab order follows visual order in header | 2.4.3 | PASS | Home, Categories, Contact, Sign in reached in order |
| Visible focus on every focusable element | 2.4.7 | PASS | First 25 Tab stops checked |
| No keyboard trap | 2.1.2 | PASS | 150 Tab presses |
| Open product and add to cart by keyboard only | 2.1.1 | PASS | |
| Categories menu: Enter opens, Escape closes, focus returns | 2.1.1 | PASS | |
| Login form completed and submitted by keyboard | 2.1.1 | PASS | |

## 5. Status messages and image alt text

Checked on 2026-12-21 by scripting Chrome with Playwright and inspecting the live page. This confirms the
markup supports announcement; it does not confirm what a screen reader actually says.

| Flow | Finding | WCAG | Defect |
|---|---|---|---|
| Login with wrong password: is the error exposed for announcement? | PASS (markup). "Invalid email or password" appears in an `aria-live="assertive"` region. The region is added together with its text, which some screen readers may miss | 3.3.1, 4.1.3 | |
| Add to cart: is the confirmation exposed for announcement? | PASS (markup). "Product added to shopping cart." appears as `role="alert"` inside an `aria-live="polite"` container | 4.1.3 | |
| Product images: meaningful alt text? | PASS. All 9 product images on the home page and 5 on the Combination Pliers page use the product name | 1.1.1 | |

Observations, not logged as defects:

- The password field is not marked as required in code (the email field is); its label does show `*`.
- The home page hero image has the alt text "Banner", which says nothing useful. If decorative, use `alt=""`.
- NVDA 2026.3.3 read the show-password button on the login page as just "button", which confirms A11Y-001.

## 6. Recommendations

1. Give the two unnamed controls an accessible name (A11Y-001, A11Y-002). These are the critical
   issues: screen reader users cannot tell what the controls do on login, registration and product filtering.
2. Add a skip link as the first focusable element (A11Y-003).
3. Make the language button's name include its visible text (A11Y-004). One component fix clears
   the violation on every page.
4. Fix list markup in the filter sidebar and password rules (A11Y-005).
5. Point the mobile Filters toggle at the panel it opens (A11Y-006).
6. Keep the axe suite in CI so these don't come back once fixed.

## 7. CI baseline

The six logged defects are baselined in `accessibility/utils/known-issues.ts`, matched to their specific
elements, so the Accessibility workflow is green and fails only on new violations. Known defects are
listed as "known defect" annotations on each test in the Playwright report. The skip-link test is marked
as an expected failure while A11Y-003 is open.

- Recount everything for this report: `A11Y_STRICT=1 npx playwright test` (fails on every violation).
- When a defect is fixed: remove its entry from `known-issues.ts` (or the `test.fail` line for A11Y-003)
  and set the defect's Status to Closed.

## 8. Limits

Automated tools find roughly a third of WCAG issues. Not covered yet: manual
screen reader passes, cognitive load, zoom to 400 % on every page.
