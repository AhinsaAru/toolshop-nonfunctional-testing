# Performance test report: Toolshop

> Template. Fill in after each test cycle; replace every `_TBD_` with measured values.
> Paste the threshold tables from `check-thresholds.py` output and screenshots from the JMeter dashboard.

## 1. Summary

| Test | Result | Key finding |
|---|---|---|
| Load (50 users) | _TBD_ PASS / FAIL | _TBD_ |
| Stress (20 → 100 users) | Broke at _TBD_ users | _TBD_ |
| Spike (10 → 110 users) | _TBD_ recovered in _TBD_ s | _TBD_ |

## 2. Test environment

| Item | Value |
|---|---|
| Date | _TBD_ |
| Toolshop commit / sprint | _TBD_ / sprint 5 |
| Host (CPU, RAM, OS) or CI runner | _TBD_ |
| Docker resource limits | _TBD_ |
| JMeter version, heap | 5.6.3, _TBD_ |
| Load generator on same host? | _TBD_ |

## 3. Load test

Command: `./performance/scripts/run-test.sh load -Jusers=50 -Jduration=600`

| Sampler | Count | Error % | Avg ms | P90 ms | P95 ms | P99 ms | P95 limit | Result |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| GET /products | | | | | | | 1000 | |
| GET /products/{id} | | | | | | | 1000 | |
| GET /categories/tree | | | | | | | 1000 | |
| GET /brands | | | | | | | 1000 | |
| GET /products/search | | | | | | | 1200 | |
| POST /users/login | | | | | | | 1500 | |
| GET /users/me | | | | | | | 1000 | |
| POST /carts | | | | | | | 1000 | |
| POST /carts/{id} | | | | | | | 1200 | |
| GET /carts/{id} | | | | | | | 1000 | |
| **All** | | | | | | | 1000 | |

Throughput: _TBD_ req/s. Peak CPU `laravel-api`: _TBD_ %, database: _TBD_ %.

Graphs (from `dashboard/index.html`): response times over time, active threads over time, throughput over time.

<!-- ![Response times over time](img/load-response-times.png) -->

## 4. Stress test

Command: `./performance/scripts/run-test.sh stress -Jstep_users=20 -Jstep_duration=120`

| Step | Users | Req/s | P95 ms | Error % | SLA |
|---|---:|---:|---:|---:|---|
| 1 | 20 | | | | |
| 2 | 40 | | | | |
| 3 | 60 | | | | |
| 4 | 80 | | | | |
| 5 | 100 | | | | |

First SLA break: _TBD_ s into the run, at _TBD_ users. First symptom: _TBD_ (latency / errors / which endpoint).
Error types at the break point (HTTP codes, timeouts): _TBD_.

## 5. Spike test

Command: `./performance/scripts/run-test.sh spike -Jspike_users=100`

| Phase | Window | P95 ms | Error % |
|---|---|---:|---:|
| Before spike | 0–180 s | | |
| During spike | 180–240 s | | |
| Recovery | 240–300 s | | |
| After recovery | 300–600 s | | |

Recovered to SLA after: _TBD_ s. Any errors after recovery: _TBD_.

## 6. Bottlenecks

| # | Observation | Evidence | Likely cause |
|---|---|---|---|
| 1 | _TBD_ | _TBD_ (graph, log line, docker stats) | _TBD_ |

## 7. Recommendations

| # | Recommendation | Expected effect | Priority |
|---|---|---|---|
| 1 | _TBD_ | _TBD_ | _TBD_ |

## 8. Defects raised

| ID | Title | Severity |
|---|---|---|
| | | |
