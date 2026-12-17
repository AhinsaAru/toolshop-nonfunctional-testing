# SEC-001: No Content-Security-Policy header on the UI

| Field | Value |
|---|---|
| Type | Security |
| Severity | Medium |
| Status | Open (baselined in `security/zap/progress.json`) |
| Found | 2026-12-17, ZAP baseline scan of the UI (`security/run-zap-baseline.sh`) |
| Environment | Local Docker, Toolshop sprint 5, UI served by `ng serve` on :4200; ZAP 2.17.1 |
| Reference | ZAP rule 10038 (Medium, confidence High); CWE-693; OWASP Top 10 2021 A05 Security Misconfiguration |

## Description

UI pages are served without a `Content-Security-Policy` header. CSP is the main browser-side defence
against cross-site scripting: it limits where scripts, styles and frames may load from. Without it,
any XSS that gets past Angular's sanitisation can load and run code from anywhere.

## Steps to reproduce

```bash
curl -sI http://localhost:4200/ | grep -i content-security-policy   # no output
```

## Expected

A CSP header on every HTML response, e.g. a starting point:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
  img-src 'self' data:; connect-src 'self' http://localhost:8091; frame-ancestors 'none'; base-uri 'self'
```

## Actual

No CSP header on `/` and the other UI routes (3 URLs reported).

## Evidence

`security/zap/reports/zap-ui.html`, alert "Content Security Policy (CSP) Header Not Set".

## Suggested fix

Set the header where the built UI is served in production (web server or CDN). Start in
`Content-Security-Policy-Report-Only` mode, fix violations, then enforce. The local setup serves the UI
from the Angular dev server, so verify the header on the production hosting too.
