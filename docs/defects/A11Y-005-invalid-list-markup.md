# A11Y-005: Lists contain elements other than list items

| Field | Value |
|---|---|
| Type | Accessibility |
| Severity | Low |
| Status | Open |
| Found | 2026-12-16, `accessibility/tests/axe-pages.spec.ts` (home, category: hand tools, search results, register) |
| Environment | Local Docker, Toolshop sprint 5, Chromium 159 |
| Reference | WCAG 2.1 SC 1.3.1 Info and Relationships (A); axe rule `list` (serious) |

## Description

Several `<ul>` elements contain `<fieldset>` or `<div>` children directly instead of `<li>`.
Screen readers then report wrong item counts or skip the list structure.

| Page | Element |
|---|---|
| Home, search results | Filter sidebar: `<ul>` directly containing `<fieldset>` (6 nodes) |
| Category: hand tools | Category filter: `.checkbox > ul` directly containing `<div class="checkbox">` |
| Register | Password rules: `#passwordHelp > ul` |

## Steps to reproduce

1. Open http://localhost:4200/ and inspect the filter sidebar.
2. Open http://localhost:4200/category/hand-tools and inspect the category checkboxes.

## Expected

`<ul>` contains only `<li>` (plus `<script>`/`<template>`).

## Actual

```html
<ul><fieldset>...</fieldset></ul>
<ul><div class="checkbox"><label><input type="checkbox" name="category_id" ...></label></div></ul>
```

## Evidence

Playwright report, axe tests for home, category-hand-tools, search-results and register; nodes listed in each `axe-<page>.json`.

## Suggested fix

Wrap each child in `<li>`, or drop the `<ul>` and use `<fieldset>`/`<div>` for the filter groups.
