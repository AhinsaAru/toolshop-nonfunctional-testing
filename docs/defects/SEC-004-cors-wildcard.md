# SEC-004: API allows any origin (Access-Control-Allow-Origin: *)

| Field | Value |
|---|---|
| Type | Security |
| Severity | Low |
| Status | Open (ZAP level WARN: reported, does not fail the build) |
| Found | 2026-12-17, ZAP baseline scan of the API |
| Environment | Local Docker, Toolshop sprint 5, API on :8091 (nginx `web` container); ZAP 2.17.1 |
| Reference | ZAP rule 10098 Cross-Domain Misconfiguration (Medium); CWE-264 |

## Description

The API answers every request, including `/` and `/products`, with `Access-Control-Allow-Origin: *`.
Any website can read its responses from a visitor's browser.

Impact is limited today: authentication uses a Bearer token in the `Authorization` header, not cookies,
so a foreign site cannot make authenticated requests on the user's behalf, and public catalogue data
is meant to be readable. Risk grows if cookie-based auth or more sensitive unauthenticated endpoints are
added later.

## Steps to reproduce

```bash
curl -sI -H "Origin: https://evil.example" http://localhost:8091/products | grep -i access-control-allow-origin
# Access-Control-Allow-Origin: *
```

## Expected

Only the shop's own UI origin is allowed, e.g. `Access-Control-Allow-Origin: https://shop.example.com`.

## Actual

`Access-Control-Allow-Origin: *` on 4 URLs.

## Evidence

`security/zap/reports/zap-api.html`, alert "Cross-Domain Misconfiguration".

## Suggested fix

Restrict `allowed_origins` in Laravel's `config/cors.php` to the UI's origin(s), configured per environment.
