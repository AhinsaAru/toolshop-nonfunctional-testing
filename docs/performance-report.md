# Performance test report: Toolshop

## 1. Summary

| Test | Users | Result | Key finding |
|---|---|---|---|
| Load | 50 | **PASS** | P95 97 ms (limit 1000 ms), 0 errors in 5,894 requests, 19.8 req/s |
| Stress | 40 → 200 | **SLA breaks at 160 users** | Holds to 120 users (P95 ≤ 506 ms). Throughput plateaus at ~65 req/s; then response times climb. 0 errors even at 200 users |
| Spike | 20 → 160 → 20 | **Recovers within 30 s** | P95 peaks at 5.96 s during the burst, back to 90 ms in the first 30 s after it. 0 errors |

**Toolshop meets its SLA up to 120 concurrent users on this setup and slows down beyond that.**
It degrades gracefully: under overload it gets slower, it does not fail. The bottleneck is CPU in
the PHP API container; the database is nearly idle at every load level.

## 2. Test environment

| Item | Value |
|---|---|
| Dates | 2026-12-16 and 2026-12-17 |
| System under test | Toolshop sprint 5, prebuilt images (`docker-compose.prod.yml`), local Docker |
| Host | Laptop, Intel Core i3-1115G4 (2 cores / 4 threads, 3.0 GHz), 7.7 GB RAM, Windows 11 Home |
| Docker | Docker Desktop 29.10.2 on WSL 2, limited to 4 CPUs / 4 GB (`.wslconfig`) |
| Load generator | Apache JMeter 5.6.3, non-GUI, **on the same laptop** |
| Workload | User journey of 10 requests across 9 API endpoints, 1–3 s think time (see [test strategy](test-strategy.md#4-workload-model)) |
| Data | Database reseeded and API cache cleared before every run (`docker/reseed.sh`) |

**Limits of this environment** (read the numbers with these in mind):

- JMeter and Toolshop share one 2-core CPU. At high load JMeter takes CPU from the API, so the
  break point measures this laptop, not Toolshop's ceiling. A separate load machine would likely show more.
- On x86 the `web` (nginx) and `cron` images run as ARM images under emulation. Every request passes
  through `web`; `cron` runs scheduled jobs every minute and peaked above one full core (118 %).
- Numbers are for comparing runs on this machine, not a production capacity estimate.

## 3. Load test

`./performance/scripts/run-test.sh load -Jusers=50 -Jrampup=120 -Jduration=300`

| Request | Count | Error % | Avg ms | P90 ms | P95 ms | P99 ms | Max ms | P95 limit | Result |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| GET /products | 614 | 0.00 | 23 | 40 | 56 | 108 | 186 | 1000 | PASS |
| GET /products/{id} | 607 | 0.00 | 21 | 32 | 42 | 100 | 253 | 1000 | PASS |
| GET /categories/tree | 600 | 0.00 | 20 | 34 | 48 | 113 | 257 | 1000 | PASS |
| GET /brands | 595 | 0.00 | 17 | 26 | 40 | 79 | 109 | 1000 | PASS |
| GET /products/search | 593 | 0.00 | 20 | 33 | 49 | 92 | 157 | 1200 | PASS |
| POST /users/login | 588 | 0.00 | 108 | 158 | 218 | 327 | 438 | 1500 | PASS |
| GET /users/me | 580 | 0.00 | 19 | 30 | 44 | 71 | 125 | 1000 | PASS |
| POST /carts | 576 | 0.00 | 22 | 37 | 53 | 111 | 317 | 1000 | PASS |
| POST /carts/{id} | 572 | 0.00 | 33 | 57 | 75 | 147 | 267 | 1200 | PASS |
| GET /carts/{id} | 569 | 0.00 | 24 | 41 | 57 | 89 | 123 | 1000 | PASS |
| **All** | **5,894** | **0.00** | **31** | **80** | **97** | **168** | **438** | **1000** | **PASS** |

Scaling from the 20-user run (same journey, 5 minutes):

| Users | Requests | Throughput | Overall P95 | Errors | API CPU avg / peak | DB CPU avg / peak |
|---:|---:|---:|---:|---:|---:|---:|
| 5 (smoke) | 130 | 2.3 req/s | 363 ms* | 0 | – | – |
| 20 | 2,655 | 8.9 req/s | 82 ms | 0 | 19 % / 46 % | 1 % / 3 % |
| 50 | 5,894 | 19.8 req/s | 97 ms | 0 | 44 % / 100 % | 2 % / 11 % |

\* Smoke-run P95 is inflated by a cold start: the first ~15 s after a reseed served product requests
in up to 1.3 s while caches warmed, then under 300 ms. Real runs below 50 users show no such effect
once warm.

Throughput grows in proportion to users and response times barely move: the system has plenty of headroom at 50 users.

## 4. Stress test

`./performance/scripts/run-test.sh stress -Jstep_users=40 -Jstep_ramp=30 -Jstep_duration=120`

Five steps of +40 users every 2 minutes, 29,515 requests, **0 errors**.

![Stress test: P95 response time per 30 s](img/stress-p95.svg)

![Stress test: throughput per 30 s](img/stress-throughput.svg)

| Step | Users | Req/s | P95 (per minute) | Errors | API CPU (avg) | SLA |
|---|---:|---:|---|---:|---:|---|
| 1 | 40 | 16–20 | 84–86 ms | 0 | ~30–90 % | ok |
| 2 | 80 | 35–39 | 129–278 ms | 0 | ~90 % | ok |
| 3 | 120 | 53–56 | 339–506 ms | 0 | ~250 % | ok |
| 4 | 160 | 64–65 | 855 → **1,686 ms** | 0 | ~330 % | **break at 7:00** |
| 5 | 200 | 68–75 | 1,386–1,844 ms | 0 | ~280–330 % | break |

- **First SLA break:** 420 s into the run, once step 4 (160 users) was fully ramped. Last fully passing step: 120 users.
- **Saturation:** throughput rises in step with users up to 120 (~56 req/s), then flattens at 64–75 req/s.
  Extra users wait in a queue, which shows up as response time, not errors.
- **First endpoint over its own limit:** `POST /users/login` (P95 1,602 ms over the whole run, limit 1,500 ms).
  Password hashing is the most CPU-heavy request in the journey.
- **No errors at any step.** No timeouts, no 5xx. The API slows down but stays correct.

## 5. Spike test

`./performance/scripts/run-test.sh spike -Jbaseline_users=20 -Jduration=420 -Jspike_users=140 -Jspike_delay=180 -Jspike_ramp=5 -Jspike_duration=60`

![Spike test: P95 response time per 15 s](img/spike-p95.svg)

| Phase | Window | Users | Req/s | P95 | Errors |
|---|---|---:|---:|---:|---:|
| Before spike | 0–180 s | 20 | 9.5–10 | 102–610 ms | 0 |
| Spike, first 30 s | 180–210 s | 160 | 37 | **5,667 ms** | 0 |
| Spike, next 30 s | 210–240 s | 160 | 53 | 2,089 ms | 0 |
| Recovery, first 30 s | 240–270 s | 20 | 9.6 | **90 ms** | 0 |
| After recovery | 270–420 s | 20 | 8.7–9.9 | 81–179 ms | 0 |

- **Recovered within 30 s** of the spike ending (target: 60 s), without a restart and with no errors.
- **A burst hurts more than gradual growth.** At the same 160 users, the stress test peaked at P95 ~2.5 s;
  the spike reached ~6 s, because 140 users logged in within 5 seconds and login is the most CPU-heavy request.

## 6. Bottlenecks

| # | Observation | Evidence | Likely cause |
|---|---|---|---|
| 1 | API CPU saturates from ~120 users | `laravel-api` ~250 % CPU at 120 users, ~330 % at 160, while throughput flattens at ~65 req/s | PHP request handling is CPU-bound; 4 vCPUs shared with JMeter and the emulated `cron` and `web` containers |
| 2 | Login is the slowest request at every load level | P95 218 ms at 50 users vs 40–75 ms for everything else; first to break its limit under stress and spike | Password hashing on every login, by design CPU-heavy |
| 3 | Database is not a bottleneck | `mariadb` ≤ 11 % CPU at every level | Product reads are served from the API cache |
| 4 | Product data can be stale for 5 minutes | After a reseed the API returned product IDs that no longer existed (404 on detail, 422 on add-to-cart) until its cache expired | `ProductService` caches list, detail and search for 300 s and does not invalidate on data change |

Finding 4 first showed up as a failed 20-user run (4.91 % errors). It was a test-setup issue: the
reseed did not clear the cache. `docker/reseed.sh` now clears it and the rerun had 0 errors. The same
behaviour would affect real use, though: a product an admin deletes or changes can still be served for up to 5 minutes.

## 7. Recommendations

| # | Recommendation | Expected effect | Priority |
|---|---|---|---|
| 1 | Run the load generator on a separate machine and repeat the stress test | Shows Toolshop's real ceiling instead of this laptop's | High |
| 2 | Profile the API under load and tune PHP-FPM (worker count, OPcache) | Moves the CPU limit higher | Medium |
| 3 | Invalidate the product cache when products change (or shorten the TTL) | No stale or deleted products after admin changes or reseeds | Medium |
| 4 | Rate-limit or queue logins during bursts; keep the bcrypt cost factor as low as the security policy allows | Smaller spike impact | Low |
| 5 | Run the `web` and `cron` images natively on x86 (amd64 builds) | Removes emulation overhead from the results | Low |

## 8. Defects raised

None as performance defects: the SLA is met at the 50-user target load. The stale product cache
(bottleneck 4) is recorded here as an observation; raise it as a defect if product changes must show immediately.

## 9. Raw results

Each run's JTL and JMeter HTML dashboard are in `performance/results/<type>-<timestamp>/`
(not committed; regenerate with the commands above).

| Run | Folder |
|---|---|
| Load 20 users (failed: stale cache, see bottleneck 4) | `load-20261216-175743` |
| Load 20 users | `load-20261216-180436` |
| Load 50 users | `load-20261216-181006` |
| Stress 40 → 200 | `stress-20261216-181539` |
| Spike 20 → 160 (invalid: laptop slept mid-run) | `spike-20261216-182625` |
| Spike 20 → 160 | `spike-20261217-094905` |

## 10. CI gate proof

The Performance workflow fails the build when P95 goes over the limit in
`performance/config/thresholds.properties`. To show this, three manual runs used the same branch
and the same load (`load`, 5 users, 60 s); only the overall limit changed:

| Run | `p95_ms` | Overall P95 | Result |
|---|---|---|---|
| #4, #5 | 1000 | under 100 ms | pass |
| #6 | 1 | 79 ms | **fail** (exit code 1) |

![Performance runs: #6 failed, #4 and #5 passed](img/ci-gate-runs.png)

Runs #1 and #2 on `main` failed for another reason: the arm64-only `web` and `cron` images could not start
before QEMU emulation was added to the workflows.

Run #6 log. Every request type passes its own limit; only the overall P95 (79 ms against 1 ms) fails:

![Run #6: FAIL, overall P95 79 ms > 1 ms](img/ci-gate-fail-log.png)
