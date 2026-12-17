# A11Y-003: No skip link to the main content

| Field | Value |
|---|---|
| Type | Accessibility |
| Severity | Medium |
| Status | Open |
| Found | 2026-12-16, `accessibility/tests/keyboard-nav.spec.ts` "first Tab stop is a skip link to the main content (2.4.1)" |
| Environment | Local Docker, Toolshop sprint 5, Chromium 159 |
| Reference | WCAG 2.1 SC 2.4.1 Bypass Blocks (A) |

## Description

There is no "Skip to main content" link. The first Tab stop on every page is the "Documentation"
link in the top bar, so keyboard users must Tab through the whole header and navigation on each
page before reaching the content.

## Steps to reproduce

1. Open http://localhost:4200/.
2. Press Tab once.

## Expected

The first Tab stop is a "Skip to main content" link (may be visible only on focus).
Pressing Enter moves focus into the main content.

## Actual

```html
<a target="_blank" href="https://testsmith-io.github.io/practice-software-testing/#/" class="text-white">Documentation</a>
```

receives focus first. No skip link exists on the page.

## Evidence

Playwright report, failing keyboard test above, with screenshot `test-failed-1.png`.

## Suggested fix

First element in `<body>`:

```html
<a class="visually-hidden-focusable" href="#main-content">Skip to main content</a>
...
<main id="main-content" tabindex="-1">
```
