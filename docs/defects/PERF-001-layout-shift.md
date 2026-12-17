# PERF-001: Pages shift while loading (Cumulative Layout Shift over budget)

| Field | Value |
|---|---|
| Type | Performance (front end) |
| Severity | Medium |
| Status | Open (Lighthouse assertion lowered to warn until fixed) |
| Found | 2026-12-17, Lighthouse CI (`lighthouse/run-lighthouse.sh`), median of 3 runs |
| Environment | Local Docker, Toolshop sprint 5, desktop preset, Lighthouse 12.1.0, Chrome 158 |
| Reference | Core Web Vital CLS: good ≤ 0.1, poor > 0.25; budget in `lighthouse/lighthouserc.json` is 0.1 |

## Description

Content moves after it first appears: product cards, images and the price/description block are pushed
down as data and images arrive. Users click the wrong thing when the button they aimed at moves.

| Page | CLS (median) | Rating |
|---|---:|---|
| Product detail | **0.558** | poor |
| Home | 0.181 | needs improvement |
| Category: hand tools | 0.125 | needs improvement |
| Contact | 0.114 | needs improvement |
| Login | 0.047 | good |

Unlike the slow load times (LCP 5.7–7.6 s), which mostly come from the unoptimised dev server used
locally, layout shift comes from page structure and happens on any server.

## Steps to reproduce

1. Open http://localhost:4200/product/{id} with Chrome DevTools > Performance, "Layout shifts" track on.
2. Reload: the product image and details jump as they load.

## Expected

CLS ≤ 0.1 on every page.

## Actual

See table: 4 of 5 pages over budget, product detail more than 5× over.

## Evidence

`lighthouse/reports/*-report.html`, audit "Cumulative Layout Shift" and "Avoid large layout shifts".

## Suggested fix

Give images `width`/`height` (or `aspect-ratio`), reserve space for content loaded from the API with
fixed-size skeletons, and avoid inserting banners above existing content.
