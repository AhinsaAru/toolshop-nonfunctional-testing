# A11Y-006: Mobile Filters toggle points to an element that does not exist

| Field | Value |
|---|---|
| Type | Accessibility |
| Severity | Medium |
| Status | Open |
| Found | 2026-12-16, `accessibility/tests/axe-pages.spec.ts` search-results, mobile project (Pixel 7 viewport) |
| Environment | Local Docker, Toolshop sprint 5, Chromium 159, mobile emulation |
| Reference | WCAG 2.1 SC 4.1.2 Name, Role, Value (A); axe rule `aria-valid-attr-value` (critical) |

## Description

On narrow screens the search box and filters are inside a collapsed panel opened by a "Filters" link.
The link has `aria-controls="collapseExample"`, but no element on the page has `id="collapseExample"`.
Assistive technology cannot connect the toggle to the panel it opens. The ID also looks like
leftover Bootstrap example code.

Desktop is not affected: the panel is always visible there.

## Steps to reproduce

1. Open http://localhost:4200/ at a phone width (e.g. Chrome DevTools, Pixel 7).
2. Inspect the "Filters" link (`data-test="filters"`).
3. Search the DOM for `#collapseExample`: no match.

## Expected

`aria-controls` names the ID of the panel it expands, and `aria-expanded` reflects its state.

## Actual

```html
<a data-test="filters" class="d-block" aria-controls="collapseExample" ...>Filters</a>
```

with no element `id="collapseExample"`.

## Evidence

Playwright report, mobile project, test "search-results has no WCAG 2.1 AA violations", node `.d-block`.

## Suggested fix

Give the filter panel an ID and reference it, e.g. `id="filters-panel"` and `aria-controls="filters-panel"`.
If the toggle is a link, use a `<button>` instead, since it does not navigate.
