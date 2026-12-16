# Security test report: Toolshop

> Template. Fill in from `security/zap/reports/zap-ui.*`, `zap-api.*` and the Lighthouse
> reports in `lighthouse/reports/`.

## 1. Summary

| | |
|---|---|
| Date / Toolshop version | _TBD_ |
| Scan type | OWASP ZAP baseline (spider + passive rules, no attacks) + Lighthouse best practices |
| Targets | UI http://localhost:4200 (AJAX spider), API http://localhost:8091/products |
| ZAP version | _TBD_ |
| Result | _TBD_ High, _TBD_ Medium, _TBD_ Low, _TBD_ Informational; _TBD_ FAIL rules triggered |

## 2. Findings by risk

### High

| ZAP rule | Alert | Target | URLs (count / example) | Rule level | Defect |
|---|---|---|---|---|---|
| | | | | | |

### Medium

| ZAP rule | Alert | Target | URLs (count / example) | Rule level | Defect |
|---|---|---|---|---|---|
| e.g. 10038 | CSP header not set | UI | _TBD_ | FAIL | SEC-001 |
| e.g. 10020 | Missing anti-clickjacking header | UI | _TBD_ | FAIL | SEC-002 |

### Low

| ZAP rule | Alert | Target | URLs (count / example) | Rule level | Defect |
|---|---|---|---|---|---|
| e.g. 10021 | X-Content-Type-Options missing | UI / API | _TBD_ | FAIL | |
| e.g. 10036 | Server version in header | API | _TBD_ | WARN | |

### Informational / accepted

| ZAP rule | Alert | Why accepted (from rules.tsv) |
|---|---|---|
| 10027 | Suspicious comments | Minified Angular bundles, false positives |
| 10096 | Timestamp disclosure | Timestamps in JSON by design |
| 10035 | HSTS not set | Local target is plain HTTP |

## 3. Lighthouse

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home | | | | | | | |
| Category: hand tools | | | | | | | |
| Product detail | | | | | | | |
| Contact | | | | | | | |
| Login | | | | | | | |

Best-practices audits that failed (e.g. vulnerable JS libraries, console errors, missing CSP): _TBD_.

## 4. Recommendations

| # | Recommendation | Fixes | Priority |
|---|---|---|---|
| 1 | _TBD_ | _TBD_ | _TBD_ |

## 5. Limits

Passive scan only: no injection, authentication, authorisation (IDOR) or business-logic testing.
Unauthenticated: pages behind login were spidered only if publicly linked. Local HTTP target hides
transport findings. Recommended next step: authenticated ZAP active scan in an isolated environment.
