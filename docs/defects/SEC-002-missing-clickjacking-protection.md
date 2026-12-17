# SEC-002: UI can be framed by other sites (no clickjacking protection)

| Field | Value |
|---|---|
| Type | Security |
| Severity | Medium |
| Status | Open (baselined in `security/zap/progress.json`) |
| Found | 2026-12-17, ZAP baseline scan of the UI |
| Environment | Local Docker, Toolshop sprint 5, UI served by `ng serve` on :4200; ZAP 2.17.1 |
| Reference | ZAP rule 10020 (Medium); CWE-1021 Improper Restriction of Rendered UI Layers; OWASP A05 |

## Description

UI responses have neither `X-Frame-Options` nor a CSP `frame-ancestors` directive. Any website can
load Toolshop in an invisible iframe and trick a logged-in user into clicking buttons
(e.g. "Place order", "Update profile") while they think they are clicking something else.

## Steps to reproduce

```bash
curl -sI http://localhost:4200/ | grep -iE "x-frame-options|frame-ancestors"   # no output
```

Or create a local HTML page with `<iframe src="http://localhost:4200/">`: the shop loads inside it.

## Expected

`X-Frame-Options: DENY` (or `SAMEORIGIN`) and/or `Content-Security-Policy: frame-ancestors 'none'`.

## Actual

Neither header is sent (3 URLs reported).

## Evidence

`security/zap/reports/zap-ui.html`, alert "Missing Anti-clickjacking Header".

## Suggested fix

Add `frame-ancestors 'none'` to the CSP from SEC-001, plus `X-Frame-Options: DENY` for older browsers.
