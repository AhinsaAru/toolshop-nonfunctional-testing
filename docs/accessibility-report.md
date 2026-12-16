# Accessibility test report: Toolshop

> Template. Fill in from the Playwright HTML report (`accessibility/reports/html`); each failing
> test has an `axe-<page>.json` and `axe-<page>.txt` attachment with the violations.

## 1. Summary

| | |
|---|---|
| Standard | WCAG 2.1 level AA |
| Date / Toolshop version | _TBD_ |
| Pages scanned | 10 pages + login error state, desktop and mobile |
| Automated tools | axe-core _TBD version_ via @axe-core/playwright |
| Manual checks | Keyboard only; NVDA _TBD_ + Chrome _TBD_ |
| Result | _TBD_ violations: _TBD_ critical, _TBD_ serious, _TBD_ moderate, _TBD_ minor |

## 2. Results per page

| Page | Critical | Serious | Moderate | Minor | Result |
|---|---:|---:|---:|---:|---|
| Home | | | | | |
| Product detail | | | | | |
| Category: hand tools | | | | | |
| Search results | | | | | |
| Contact | | | | | |
| Login | | | | | |
| Login (error state) | | | | | |
| Register | | | | | |
| Forgot password | | | | | |
| Checkout (cart) | | | | | |
| Account | | | | | |

## 3. Defects by WCAG criterion

Sort by impact, then by number of pages affected.

| WCAG criterion | Level | axe rule / test | Impact | Pages | Example element | Defect |
|---|---|---|---|---|---|---|
| e.g. 1.4.3 Contrast (Minimum) | AA | color-contrast | serious | _TBD_ | _TBD_ | A11Y-001 |
| e.g. 2.4.1 Bypass Blocks | A | keyboard-nav: skip link | serious | all | _TBD_ | A11Y-002 |

## 4. Keyboard testing

| Check | WCAG | Result | Notes |
|---|---|---|---|
| Skip link is first Tab stop and moves focus to main | 2.4.1 | | |
| Tab order follows visual order in header | 2.4.3 | | |
| Visible focus on every focusable element | 2.4.7 | | |
| No keyboard trap | 2.1.2 | | |
| Open product and add to cart by keyboard only | 2.1.1 | | |
| Categories menu: Enter opens, Escape closes, focus returns | 2.1.1 | | |
| Login form completed and submitted by keyboard | 2.1.1 | | |

## 5. Manual screen reader checks

| Flow | Finding | WCAG | Defect |
|---|---|---|---|
| Login with wrong password: is the error announced? | _TBD_ | 3.3.1, 4.1.3 | |
| Add to cart: is the confirmation announced? | _TBD_ | 4.1.3 | |
| Product images: meaningful alt text? | _TBD_ | 1.1.1 | |

## 6. Recommendations

1. _TBD_

## 7. Limits

Automated tools find roughly a third of WCAG issues. Not covered: cognitive load, captions/media,
full screen reader passes of every page, zoom to 400 % on every page.
