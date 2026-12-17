# A11Y-002: Product sort dropdown has no accessible name

| Field | Value |
|---|---|
| Type | Accessibility |
| Severity | High |
| Status | Open |
| Found | 2026-12-16, `accessibility/tests/axe-pages.spec.ts` (category: hand tools) |
| Environment | Local Docker, Toolshop sprint 5, Chromium 159 |
| Reference | WCAG 2.1 SC 4.1.2 Name, Role, Value (A); axe rule `select-name` (critical) |

## Description

The sort dropdown on the category page has no `<label>`, `aria-label` or `aria-labelledby`.
Its first option is empty, so screen readers announce only "combo box" with no hint of its purpose.

## Steps to reproduce

1. Open http://localhost:4200/category/hand-tools.
2. Tab to the sort dropdown with a screen reader on.

## Expected

Announced as e.g. "Sort, combo box". A visible "Sort by" label is best.

## Actual

```html
<select data-test="sort" class="form-select">
  <option value=""></option> ...
</select>
```

No label is associated with the element.

## Evidence

Playwright report, test "category-hand-tools has no WCAG 2.1 AA violations": attachment
`axe-category-hand-tools.json`, node `select[data-test="sort"]`.

## Suggested fix

```html
<label for="sort" class="form-label">Sort by</label>
<select id="sort" data-test="sort" class="form-select">
```
