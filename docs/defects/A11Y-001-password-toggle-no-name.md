# A11Y-001: Show-password button has no accessible name

| Field | Value |
|---|---|
| Type | Accessibility |
| Severity | High |
| Status | Open |
| Found | 2026-12-16, `accessibility/tests/axe-pages.spec.ts` (login, login error state, register) |
| Environment | Local Docker, Toolshop sprint 5 (`practice-software-testing-sprint5-ui`), Chromium 159 |
| Reference | WCAG 2.1 SC 4.1.2 Name, Role, Value (A); axe rule `button-name` (critical) |

## Description

The eye-icon button next to the password field, which shows or hides the password, has no text,
`aria-label` or `title`. The icon SVG is `aria-hidden`. Screen readers announce it only as "button".

## Steps to reproduce

1. Open http://localhost:4200/auth/login (also /auth/register).
2. Inspect the button next to the password field, or Tab to it with a screen reader on.

## Expected

The button has a name that says what it does, e.g. "Show password", and ideally reports its state
(`aria-pressed`, or a name that changes to "Hide password").

## Actual

```html
<button type="button" class="btn btn-outline-secondary">
  <fa-icon><svg aria-hidden="true" data-icon="eye" ...></svg></fa-icon>
</button>
```

Screen reader output: "button".

## Evidence

Playwright report, tests "login has no WCAG 2.1 AA violations", "register has no WCAG 2.1 AA violations",
"login form errors are announced and tied to their fields": attachment `axe-login.json`, node `.btn-outline-secondary`.

## Suggested fix

```html
<button type="button" class="btn btn-outline-secondary"
        [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
        [attr.aria-pressed]="showPassword">
```
