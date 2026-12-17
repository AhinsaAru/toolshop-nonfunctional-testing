# Security test report: Toolshop

Sources: `security/zap/reports/zap-ui.*`, `zap-api.*` (HTML, JSON, Markdown) and `lighthouse/reports/`.

## 1. Summary

| | |
|---|---|
| Date | 2026-12-17 |
| System under test | Toolshop sprint 5, local Docker. UI on :4200 (Angular dev server, `ng serve`), API on :8091 (nginx + Laravel) |
| Scan type | OWASP ZAP 2.17.1 baseline: spider + AJAX spider (UI), passive rules only, no attacks. Lighthouse 12.1.0 |
| Targets | UI `http://localhost:4200` (3 min spider + AJAX spider), API `http://localhost:8091/products` |
| Rules | 68 passive rules per scan; levels and reasons in `security/zap/rules.tsv` |
| Result | **0 High, 4 Medium, 7 Low** distinct alert types (plus Informational). **4 defects logged: SEC-001 to SEC-004** |

No high-risk issue was found. Every Medium and Low finding is a **missing or too-permissive HTTP
security header**: defence-in-depth gaps, not exploitable flaws on their own. No information
leaks (stack traces, debug errors, version details beyond `Server: nginx`) and no cookie issues were found.

## 2. Findings by risk

Risk and confidence as reported by ZAP. "Rule level" is this project's setting in `rules.tsv`:
FAIL breaks the build unless the issue is a logged defect in `security/zap/progress.json`.

### High

None.

### Medium

| ZAP rule | Alert | Target | URLs | Rule level | Defect |
|---|---|---|---:|---|---|
| 10038 | Content Security Policy (CSP) header not set | UI | 3 | FAIL (known) | [SEC-001](defects/SEC-001-missing-csp.md) |
| 10020 | Missing anti-clickjacking header | UI | 3 | FAIL (known) | [SEC-002](defects/SEC-002-missing-clickjacking-protection.md) |
| 10098 | Cross-domain misconfiguration: `Access-Control-Allow-Origin: *` | API | 4 | WARN | [SEC-004](defects/SEC-004-cors-wildcard.md) (ZAP Medium; Low in practice, see defect) |
| 10055 | CSP: failure to define directive with no fallback | UI (`robots.txt`, `sitemap.xml`) | 2 | WARN | – (dev-server error pages only) |

### Low

| ZAP rule | Alert | Target | URLs | Rule level | Defect |
|---|---|---|---:|---|---|
| 10021 | X-Content-Type-Options header missing | UI and API | 5 + 1 | FAIL (known) | [SEC-003](defects/SEC-003-missing-x-content-type-options.md) |
| 10063 | Permissions-Policy header not set | UI | 5 | WARN | – |
| 90004 | Cross-Origin-Embedder/Opener/Resource-Policy headers missing | UI | 9 | WARN (default) | – |
| 10110 | Dangerous JS functions (`bypassSecurityTrustHtml`) | UI | 2 | WARN | – (in Font Awesome and Angular library code, dev cache paths) |
| 10096 | Timestamp disclosure (Unix) | UI (`styles.css`) | 1 | IGNORE | – (false positive, see rules.tsv) |

### Informational and accepted

| ZAP rule | Alert | Decision |
|---|---|---|
| 10024 | Sensitive information in URL: `/?token=...` | **False positive.** The Vite dev server's hot-reload WebSocket URL; only exists under `ng serve`. Excluded for that URL only (`OUTOFSCOPE` in rules.tsv); the rule still FAILs anywhere else |
| 120000 | Information in browser localStorage (`testing-split-screen-active`) | Accepted: a UI preference flag, no personal or session data |
| 10027 | Suspicious comments (22) | Accepted: comments in third-party library bundles |
| 10109 | Modern web application | Informational: confirms the AJAX spider was needed |
| 10049 | Storable / cacheable content | Accepted: API product list `Cache-Control: max-age=120`, `private` elsewhere |

### What the UI caveat means

The local UI is served by Angular's dev server, so the UI header findings (SEC-001, SEC-002, the UI part
of SEC-003, Permissions-Policy, Cross-Origin-*) describe this setup. In production they depend on the web
server or CDN that serves the built UI: check them there. The **API findings (SEC-003 API part, SEC-004)
come from Toolshop's own nginx container and apply as-is.**

## 3. Lighthouse

Median of 3 runs per page, desktop preset.

| Page | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Home | 39 | 97 | 96 | 82 | 3.5 s | 6.3 s | 244 ms | 0.181 |
| Category: hand tools | 47 | 92 | 96 | 82 | 4.3 s | 7.6 s | 172 ms | 0.125 |
| Product detail | 34 | 95 | 96 | 73 | 4.3 s | 6.5 s | 82 ms | **0.558** |
| Contact | 53 | 100 | 96 | 80 | 4.3 s | 6.1 s | 89 ms | 0.114 |
| Login | 56 | 95 | 96 | 80 | 3.9 s | 5.7 s | 140 ms | 0.047 |
| **Budget** | ≥ 80 (warn) | **≥ 90** | **≥ 90** | ≥ 80 (warn) | ≤ 1.8 s (warn) | ≤ 2.5 s (warn) | ≤ 300 ms (warn) | ≤ 0.1 (warn) |

- **Accessibility and best practices meet their budgets on every page**; these two fail the build if they drop.
- **Layout shift is over budget on 4 of 5 pages** and 5× over on product detail: [PERF-001](defects/PERF-001-layout-shift.md).
- **Low performance scores and slow LCP mostly reflect the dev server** (unminified, uncompressed bundles built on
  request). They are warnings here; make LCP a build failure again when testing a production build.
- Failed audits on every page: **browser console errors** (401 Unauthorized calls made before login and an
  unhandled `ERROR [object Object]`), **no meta description**, **links that are not crawlable** (anchors without `href`).
  Lighthouse also flags the accessibility defects already logged (A11Y-001, 002, 004, 005) plus heading order and touch-target size.

## 4. Recommendations

| # | Recommendation | Fixes | Priority |
|---|---|---|---|
| 1 | Add a Content-Security-Policy with `frame-ancestors 'none'` to the UI (start with Report-Only) | SEC-001, SEC-002 | High |
| 2 | Add `X-Content-Type-Options: nosniff` in the nginx `web` container and on the UI server | SEC-003 | Medium |
| 3 | Restrict CORS to the UI's own origin in `config/cors.php` | SEC-004 | Medium |
| 4 | Add `Permissions-Policy` and `Cross-Origin-Opener-Policy` headers | ZAP 10063, 90004 | Low |
| 5 | Stop calling authenticated endpoints before login; handle API errors instead of logging `[object Object]` | Lighthouse console errors | Low |
| 6 | Reserve space for images and API content | PERF-001 | Medium |
| 7 | Next phase: authenticated ZAP active scan in an isolated environment | Covers injection, access control, business logic | Medium |

## 5. CI handling

- The three FAIL-level findings are logged defects, listed in `security/zap/progress.json`. ZAP reports them as
  `FAIL-INPROG` and the job passes; any **new** FAIL-level alert fails it. Remove an entry when its defect is fixed.
- Lighthouse fails the build on accessibility or best-practices scores below 0.90; everything else warns.

## 6. Limits

Passive scan only: no injection, authentication, authorisation (IDOR) or business-logic testing.
Unauthenticated: pages behind login were reached only via public links. Local plain-HTTP target, so
HSTS and Secure-cookie checks are switched off (see rules.tsv). UI served by a dev server (see section 2).
