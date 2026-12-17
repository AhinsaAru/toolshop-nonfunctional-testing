# Non-functional test strategy: Toolshop

| | |
|---|---|
| System under test | Toolshop (Practice Software Testing), sprint 5: Angular UI + Laravel REST API + MySQL |
| Environment | Local Docker, `docker-compose.prod.yml` (see [docker/README.md](../docker/README.md)) |
| Types of testing | Performance (load, stress, spike), accessibility (WCAG 2.1 AA), security (passive DAST), front-end quality (Lighthouse) |
| Tools | Apache JMeter 5.6, Playwright + axe-core, OWASP ZAP baseline, Lighthouse CI, GitHub Actions |

## 1. Objectives

1. Show that the API meets its response-time and error-rate SLAs at the expected load.
2. Find the load at which the API stops meeting its SLAs, and what fails first.
3. Show that the system survives a sudden traffic spike and recovers without a restart.
4. Find WCAG 2.1 level A and AA failures on the key customer journeys, automated and by keyboard.
5. Find missing security headers, information leaks and cookie/transport issues with a passive scan.
6. Track Core Web Vitals and Lighthouse scores so front-end regressions are visible.
7. Run all of the above in CI so regressions block a merge or show up within a week.

## 2. Scope

**In scope**

| Area | Pages / endpoints |
|---|---|
| Browse | `GET /products`, `/products/{id}`, `/categories/tree`, `/brands`, `/products/search`; home, category, product pages |
| Account | `POST /users/login`, `GET /users/me`; login, register, forgot password, account pages |
| Cart | `POST /carts`, `POST /carts/{id}`, `GET /carts/{id}`; checkout page (cart step) |
| Contact | Contact page form |

**Out of scope**

- Payment and invoice generation (checkout beyond the cart step), admin pages, the mobile app.
- Active security scanning (ZAP full/active scan), penetration testing, authenticated ZAP scans. Candidate for a later phase.
- Any hosted `practicesoftwaretesting.com` environment. All tests run against a local copy only.
- Production-like capacity numbers: the target is a single Docker host, so results show trends and relative limits, not production capacity.

## 3. SLAs and pass criteria

| Measure | Target | Where enforced |
|---|---|---|
| P95 response time, all API requests | ≤ 1000 ms | `performance/config/thresholds.properties` → `check-thresholds.py` |
| P95 `POST /users/login` | ≤ 1500 ms (password hashing is CPU-bound) | same |
| P95 `GET /products/search`, `POST /carts/{id}` | ≤ 1200 ms | same |
| Error rate | ≤ 1 % of requests | same |
| Spike recovery | P95 and error rate back within SLA ≤ 60 s after the spike ends | `--timeline 30` table in the run output |
| Accessibility | 0 axe violations tagged wcag2a/wcag2aa/wcag21a/wcag21aa; all keyboard tests pass | Playwright test result |
| Lighthouse | Accessibility ≥ 0.90 and Best practices ≥ 0.90 (error); Performance ≥ 0.80, SEO ≥ 0.80 (warn); LCP ≤ 2.5 s, CLS ≤ 0.1 | `lighthouse/lighthouserc.json` |
| ZAP | No alert from a rule set to FAIL in `security/zap/rules.tsv` | ZAP exit code |

## 4. Workload model

One virtual user runs this journey in a loop, with 1–3 s think time between requests
(`think_min_ms` 1000 + uniform `think_range_ms` 2000):

| Step | Request | Share of requests |
|---|---|---|
| 1 | `GET /products?page=1..3` (pick a random product id) | 10 % |
| 2 | `GET /products/{id}` | 10 % |
| 3 | `GET /categories/tree` | 10 % |
| 4 | `GET /brands` | 10 % |
| 5 | `GET /products/search?q=<random term>` | 10 % |
| 6 | `POST /users/login` (seeded user from `users.csv`) | 10 % |
| 7 | `GET /users/me` with Bearer token | 10 % |
| 8 | `POST /carts` | 10 % |
| 9 | `POST /carts/{id}` (add the product) | 10 % |
| 10 | `GET /carts/{id}` | 10 % |

Assumption: the journey is browse-heavy, but logs in every iteration, which is more login traffic
than real users generate. This is deliberate: login is the most expensive call and the most likely bottleneck.
Adjust the mix if real analytics become available.

| Test | Plan | Shape (defaults, all overridable with `-J`) | Purpose |
|---|---|---|---|
| Smoke | `load-test.jmx` | 5 users, 10 s ramp, 60 s | CI gate on every push to `performance/` |
| Load | `load-test.jmx` | ramp to 50 users over 120 s, hold to 600 s | Meets SLA at expected peak? |
| Stress | `stress-test.jmx` | +20 users every 120 s, 5 steps, peak 100 | Where and how does it break? |
| Spike | `spike-test.jmx` | 10 baseline users for 600 s; +100 users at 180 s over 5 s, for 60 s | Survives and recovers? |

## 5. Approach

**Performance.** JMeter in non-GUI mode, one shared user-journey Test Fragment called from each plan.
Reseed the database before each run. Warm up with a smoke run, discard it, then run the real test.
Watch `docker stats` during the run for CPU/memory of `laravel-api` and the database.
Each run produces a JTL, the JMeter HTML dashboard and a threshold table.

**Accessibility.** axe-core via Playwright on 10 pages, desktop and mobile viewports, plus the login
form in its error state. Keyboard tests cover what axe cannot: skip link, tab order, visible focus,
no keyboard trap, keyboard-only add-to-cart, menus closing on Escape. Manual screen reader checks
(NVDA + Chrome) on the login and add-to-cart flows are recorded in the accessibility report.

**Security.** ZAP baseline (spider + passive rules, no attacks) against the UI (with AJAX spider) and the
API. Each rule has a level and a reason in `security/zap/rules.tsv`. Lighthouse Best Practices covers
browser-side checks (vulnerable JS libraries, console errors, deprecated APIs).

## 6. Entry and exit criteria

**Entry:** Toolshop starts from `docker/start-toolshop.sh`, the database is freshly seeded, and a smoke run passes.

**Exit:** each planned run done at least twice with consistent results (±10 % P95); every SLA breach,
axe violation, keyboard failure and ZAP FAIL logged as a defect in `docs/defects/`; reports written.

## 7. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Load generator and app on the same machine compete for CPU | Response times inflated, results not comparable | Record host specs; in CI the runner is fixed; watch JMeter CPU; compare runs only on the same host |
| GitHub-hosted runners vary in speed | Flaky perf gate | Smoke gate uses generous limits; full runs are manual and compared on the same runner type |
| Data growth between runs (carts, users) | Later runs slower | Reseed before each run with `docker/reseed.sh` |
| API caches product responses for 5 min; a reseed changes all product IDs | Stale IDs give 404/422 errors that look like load failures | `docker/reseed.sh` clears the cache after seeding |
| Only 3 seeded customer accounts | Login contention, unrealistic sessions | Acceptable for this scope; register more users in setup if needed |
| API rate limiting or token expiry | Errors that are not capacity problems | Check `laravel.log` for 429 / auth errors before blaming capacity |
| axe finds ~30–40 % of WCAG issues | False confidence | Keyboard tests and manual screen reader pass |
| Passive scan misses injection and auth flaws | False confidence | Documented as out of scope; recommend an active scan phase |
| Plain HTTP locally | HSTS / Secure cookie / HTTPS findings hidden | Rules marked IGNORE with reasons; re-enable against an HTTPS target |

## 8. Deliverables

- [performance-report.md](performance-report.md)
- [accessibility-report.md](accessibility-report.md)
- [security-report.md](security-report.md)
- [defects/](defects/)
- CI artifacts: JMeter dashboards, Playwright HTML report, ZAP HTML/JSON/MD, Lighthouse HTML/JSON
