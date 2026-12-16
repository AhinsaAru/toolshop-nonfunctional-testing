# A11Y-004: Language button's accessible name does not contain its visible text

| Field | Value |
|---|---|
| Type | Accessibility |
| Severity | Medium |
| Status | Open |
| Found | 2026-12-16, `accessibility/tests/axe-pages.spec.ts` (all 11 page states) |
| Environment | Local Docker, Toolshop sprint 5, Chromium 159 |
| Reference | WCAG 2.1 SC 2.5.3 Label in Name (A); axe rule `label-content-name-mismatch` (serious) |

## Description

The language button in the header shows "EN", but its `aria-label` "Select language" replaces
that text as the accessible name. Speech-input users who say "click EN" cannot activate it, and
screen reader users don't hear which language is selected.

## Steps to reproduce

1. Open any page, e.g. http://localhost:4200/.
2. Inspect the language button in the header (`data-test="language-select"`).

## Expected

The accessible name contains the visible text, e.g. "Language: EN" or "EN, select language".

## Actual

```html
<button id="language" data-test="language-select" aria-label="Select language"
        class="btn nav-link dropdown-toggle">EN</button>
```

Visible text "EN", accessible name "Select language".

## Evidence

Playwright report: every axe test, node `#language`.

## Suggested fix

```html
<button id="language" [attr.aria-label]="'Language: ' + currentLanguage" ...>{{ currentLanguage }}</button>
```

or remove `aria-label` and add visually hidden text: `<span class="visually-hidden">Language: </span>EN`.
