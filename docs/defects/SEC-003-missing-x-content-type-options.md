# SEC-003: X-Content-Type-Options header missing on UI and API

| Field | Value |
|---|---|
| Type | Security |
| Severity | Low |
| Status | Open (baselined in `security/zap/progress.json`) |
| Found | 2026-12-17, ZAP baseline scans of the UI and the API |
| Environment | Local Docker, Toolshop sprint 5; UI on :4200 (`ng serve`), API on :8091 (nginx `web` container); ZAP 2.17.1 |
| Reference | ZAP rule 10021 (Low); CWE-693; OWASP A05 |

## Description

Responses do not send `X-Content-Type-Options: nosniff`. Older browsers may then "sniff" a response
and treat it as a different type than declared, e.g. run an uploaded file as a script.

Unlike SEC-001 and SEC-002, this also affects the API, which is served by Toolshop's own nginx
container, so it applies as-is to the real deployment, not only to the local dev server.

## Steps to reproduce

```bash
curl -sI http://localhost:4200/ | grep -i x-content-type-options           # no output
curl -sI http://localhost:8091/products | grep -i x-content-type-options   # no output
```

## Expected

`X-Content-Type-Options: nosniff` on every response.

## Actual

Missing on 5 UI URLs and on `GET /products` (API).

## Evidence

`security/zap/reports/zap-ui.html` and `zap-api.html`, alert "X-Content-Type-Options Header Missing".

## Suggested fix

nginx (`web` container): `add_header X-Content-Type-Options "nosniff" always;`. Same header on the UI's production server.
