# Defects

One Markdown file per defect, named `<ID>-<short-slug>.md`, copied from [_template.md](_template.md).
Or drop a Jira export (CSV) here and link the issue keys from the reports instead.

| Prefix | Area |
|---|---|
| `PERF-` | Performance (SLA breaches, errors under load, slow recovery) |
| `A11Y-` | Accessibility (axe violations, keyboard, screen reader) |
| `SEC-`  | Security (ZAP alerts, Lighthouse best-practice failures) |

Severity: **Critical** (blocks use or a group of users), **High** (major function degraded),
**Medium** (workaround exists), **Low** (cosmetic or hardening).

## Index

| ID | Title | Severity | Status |
|---|---|---|---|
| [A11Y-001](A11Y-001-password-toggle-no-name.md) | Show-password button has no accessible name | High | Open |
| [A11Y-002](A11Y-002-sort-select-no-label.md) | Product sort dropdown has no accessible name | High | Open |
| [A11Y-003](A11Y-003-no-skip-link.md) | No skip link to the main content | Medium | Open |
| [A11Y-004](A11Y-004-language-button-label-mismatch.md) | Language button's accessible name does not contain its visible text | Medium | Open |
| [A11Y-005](A11Y-005-invalid-list-markup.md) | Lists contain elements other than list items | Low | Open |
| [A11Y-006](A11Y-006-filters-toggle-broken-aria-controls.md) | Mobile Filters toggle points to an element that does not exist | Medium | Open |
| [SEC-001](SEC-001-missing-csp.md) | No Content-Security-Policy header on the UI | Medium | Open |
| [SEC-002](SEC-002-missing-clickjacking-protection.md) | UI can be framed by other sites (no clickjacking protection) | Medium | Open |
| [SEC-003](SEC-003-missing-x-content-type-options.md) | X-Content-Type-Options header missing on UI and API | Low | Open |
| [SEC-004](SEC-004-cors-wildcard.md) | API allows any origin (Access-Control-Allow-Origin: *) | Low | Open |
| [PERF-001](PERF-001-layout-shift.md) | Pages shift while loading (CLS over budget) | Medium | Open |
