# toolshop-nonfunctional-testing

Performance, accessibility and security testing of the Toolshop e-commerce app
([Practice Software Testing](https://github.com/testsmith-io/practice-software-testing)).
JMeter load, stress and spike tests; axe-core and Playwright WCAG 2.1 AA checks; OWASP ZAP and
Lighthouse scans. Everything runs in GitHub Actions, with P95 performance gates.

[![Performance](../../actions/workflows/performance.yml/badge.svg)](../../actions/workflows/performance.yml)
[![Accessibility](../../actions/workflows/accessibility.yml/badge.svg)](../../actions/workflows/accessibility.yml)
[![Security](../../actions/workflows/security.yml/badge.svg)](../../actions/workflows/security.yml)

## Layout

```
.github/workflows/   performance.yml (smoke on push, full runs manual), accessibility.yml, security.yml (ZAP + Lighthouse)
docker/              how to run Toolshop locally; start-toolshop.sh clones, starts, seeds and waits
performance/         JMeter plans (load, stress, spike), seeded users, thresholds, run + gate scripts
accessibility/       Playwright + axe-core WCAG 2.1 AA scans and keyboard navigation tests
security/            ZAP baseline rules (with reasons) and runner
lighthouse/          Lighthouse CI pages and score budgets
docs/                strategy, reports, defects
```

## Prerequisites

Docker, Java 17+ and [JMeter 5.6](https://jmeter.apache.org/download_jmeter.cgi) on `PATH`,
Python 3.8+, Node 20+. Bash for the scripts (Git Bash or WSL on Windows).

## Quick start

```bash
# 1. Start and seed Toolshop (UI :4200, API :8091), see docker/README.md
./docker/start-toolshop.sh

# 2. Performance
./performance/scripts/run-test.sh load -Jusers=5 -Jduration=60     # smoke
./performance/scripts/run-test.sh load                             # 50 users, 10 min
./performance/scripts/run-test.sh stress                           # +20 users every 2 min, to 100
./performance/scripts/run-test.sh spike                            # 10 users, +100 at 3 min
# Output: performance/results/<type>-<time>/ (results.jtl, dashboard/index.html); latest/ is a copy

# 3. Accessibility
cd accessibility && npm ci && npx playwright install chromium
npm test && npm run report

# 4. Security
./security/run-zap-baseline.sh        # reports in security/zap/reports/
./lighthouse/run-lighthouse.sh        # reports in lighthouse/reports/
```

Reseed between runs: `./docker/reseed.sh` (resets the database and clears the API cache, which holds product IDs for 5 minutes).

## Performance plans

All three plans share one user journey (a Test Fragment): browse products, product detail, categories,
brands, search, log in, `GET /users/me`, create a cart, add an item, view the cart. 1–3 s think time.
Every setting is a JMeter property, so pass `-Jname=value` to change it.

| Plan | Properties (defaults) |
|---|---|
| all | `host` (localhost), `port` (8091), `protocol` (http), `think_min_ms` (1000), `think_range_ms` (2000) |
| `load-test.jmx` | `users` (50), `rampup` (120 s), `duration` (600 s) |
| `stress-test.jmx` | `step_users` (20), `step_ramp` (30 s), `step_duration` (120 s); 5 steps |
| `spike-test.jmx` | `baseline_users` (10), `duration` (600 s), `spike_users` (100), `spike_delay` (180 s), `spike_ramp` (5 s), `spike_duration` (60 s) |

## Gates

| Check | Limit | Config |
|---|---|---|
| P95, all requests | 1000 ms (login 1500, search and add-to-cart 1200) | `performance/config/thresholds.properties` |
| Error rate | 1 % | same |
| Stress, spike | reported, never fail the build; print the first SLA break (stress, per minute) and recovery (spike, per 30 s) | `run-test.sh` |
| axe | 0 new WCAG 2.1 A/AA violations (logged defects are baselined) | `accessibility/utils/known-issues.ts` |
| ZAP | no alert from a FAIL rule | `security/zap/rules.tsv` |
| Lighthouse | accessibility and best practices ≥ 0.90, LCP ≤ 2.5 s, CLS ≤ 0.1 | `lighthouse/lighthouserc.json` |

`check-thresholds.py` can also be run by hand on any CSV JTL:

```bash
python performance/scripts/check-thresholds.py results.jtl --timeline 60
```

## CI

| Workflow | Runs on | Does |
|---|---|---|
| Performance | push to `performance/**`; manual | push: 60 s smoke load with the gate. Manual: pick load, stress or spike and the size |
| Accessibility | push / PR to `accessibility/**`; manual | axe scans + keyboard tests, Playwright report as artifact |
| Security | push to `security/**` or `lighthouse/**`; Mondays 03:00 UTC; manual | ZAP baseline on UI and API, Lighthouse CI |

Each job starts its own Toolshop in Docker on the runner and uploads its reports as artifacts.

## Docs

[Test strategy](docs/test-strategy.md) · [Performance report](docs/performance-report.md) ·
[Accessibility report](docs/accessibility-report.md) · [Security report](docs/security-report.md) ·
[Defects](docs/defects/)

Only test a local copy of Toolshop. Do not load test or scan the hosted practicesoftwaretesting.com sites.
