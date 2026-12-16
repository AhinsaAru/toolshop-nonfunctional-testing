#!/usr/bin/env python3
"""Check a JMeter JTL (CSV) against performance/config/thresholds.properties.

Exit code 0 when every gate passes, 1 when any gate fails, 2 on bad input.

  python check-thresholds.py results.jtl
  python check-thresholds.py results.jtl --thresholds ../config/thresholds.properties
  python check-thresholds.py results.jtl --timeline 60     # per-minute table, to find a stress break point
  python check-thresholds.py results.jtl --report-only     # print, never fail (stress runs)

Writes a Markdown summary to $GITHUB_STEP_SUMMARY when that variable is set.
"""
import argparse
import csv
import math
import os
import sys
from collections import defaultdict
from pathlib import Path

DEFAULT_THRESHOLDS = Path(__file__).resolve().parent.parent / "config" / "thresholds.properties"


def load_thresholds(path):
    # Parsed by hand, not as Java properties: sampler labels in keys contain spaces.
    values = {}
    for raw in Path(path).read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith(("#", "!")) or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip()
    per_label = {k[len("p95_ms."):]: float(v) for k, v in values.items() if k.startswith("p95_ms.")}
    return {
        "p95_ms": float(values.get("p95_ms", 1000)),
        "error_pct_max": float(values.get("error_pct_max", 1.0)),
        "min_throughput_rps": float(values.get("min_throughput_rps", 0) or 0),
        "per_label_p95": per_label,
        "exclude": {s.strip() for s in values.get("exclude_labels", "").split(",") if s.strip()},
    }


def percentile(sorted_values, pct):
    """Nearest-rank percentile, the method JMeter's dashboard uses."""
    if not sorted_values:
        return 0.0
    rank = max(1, math.ceil(pct / 100 * len(sorted_values)))
    return float(sorted_values[rank - 1])


def read_samples(path, exclude):
    samples = []
    with open(path, newline="", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        missing = {"timeStamp", "elapsed", "label", "success"} - set(reader.fieldnames or [])
        if missing:
            sys.exit(f"JTL {path} is missing columns {sorted(missing)}. Save as CSV with a header line.")
        for row in reader:
            label = row["label"]
            if label in exclude:
                continue
            samples.append((int(row["timeStamp"]), int(row["elapsed"]), label, row["success"].lower() == "true"))
    return samples


def stats(rows):
    elapsed = sorted(r[1] for r in rows)
    errors = sum(1 for r in rows if not r[3])
    return {
        "count": len(rows),
        "errors": errors,
        "error_pct": 100.0 * errors / len(rows) if rows else 0.0,
        "avg": sum(elapsed) / len(elapsed) if elapsed else 0.0,
        "p90": percentile(elapsed, 90),
        "p95": percentile(elapsed, 95),
        "p99": percentile(elapsed, 99),
        "max": float(elapsed[-1]) if elapsed else 0.0,
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("jtl")
    ap.add_argument("--thresholds", default=str(DEFAULT_THRESHOLDS))
    ap.add_argument("--timeline", type=int, metavar="SECONDS", help="also print stats per time window of this size")
    ap.add_argument("--report-only", action="store_true", help="report breaches but exit 0")
    args = ap.parse_args()

    if not Path(args.jtl).is_file():
        print(f"No JTL at {args.jtl}", file=sys.stderr)
        return 2
    t = load_thresholds(args.thresholds)
    samples = read_samples(args.jtl, t["exclude"])
    if not samples:
        print("JTL has no samples", file=sys.stderr)
        return 2

    start = min(s[0] for s in samples)
    end = max(s[0] + s[1] for s in samples)
    duration_s = max((end - start) / 1000, 1e-9)
    overall = stats(samples)
    throughput = overall["count"] / duration_s

    by_label = defaultdict(list)
    for s in samples:
        by_label[s[2]].append(s)

    failures = []
    if overall["p95"] > t["p95_ms"]:
        failures.append(f"Overall P95 {overall['p95']:.0f} ms > {t['p95_ms']:.0f} ms")
    if overall["error_pct"] > t["error_pct_max"]:
        failures.append(f"Error rate {overall['error_pct']:.2f}% > {t['error_pct_max']:.2f}%")
    if t["min_throughput_rps"] and throughput < t["min_throughput_rps"]:
        failures.append(f"Throughput {throughput:.1f} req/s < {t['min_throughput_rps']:.1f} req/s")

    lines = [
        "## Performance thresholds",
        "",
        f"File: `{args.jtl}`  |  samples: {overall['count']}  |  duration: {duration_s:.0f} s  |  throughput: {throughput:.1f} req/s",
        "",
        "| Sampler | Count | Error % | Avg ms | P90 ms | P95 ms | P99 ms | Max ms | P95 limit | Result |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|---|",
    ]
    for label in sorted(by_label):
        st = stats(by_label[label])
        limit = t["per_label_p95"].get(label)
        ok = limit is None or st["p95"] <= limit
        if not ok:
            failures.append(f"{label} P95 {st['p95']:.0f} ms > {limit:.0f} ms")
        lines.append(f"| {label} | {st['count']} | {st['error_pct']:.2f} | {st['avg']:.0f} | {st['p90']:.0f} | {st['p95']:.0f} | "
                     f"{st['p99']:.0f} | {st['max']:.0f} | {'' if limit is None else f'{limit:.0f}'} | {'PASS' if ok else 'FAIL'} |")
    lines.append(f"| **All** | {overall['count']} | {overall['error_pct']:.2f} | {overall['avg']:.0f} | {overall['p90']:.0f} | "
                 f"{overall['p95']:.0f} | {overall['p99']:.0f} | {overall['max']:.0f} | {t['p95_ms']:.0f} | "
                 f"{'FAIL' if overall['p95'] > t['p95_ms'] else 'PASS'} |")

    if args.timeline:
        window_ms = args.timeline * 1000
        windows = defaultdict(list)
        for s in samples:
            windows[(s[0] - start) // window_ms].append(s)
        lines += ["", f"### Timeline ({args.timeline} s windows)", "",
                  "| From s | Samples | Req/s | Error % | P95 ms | SLA |", "|---:|---:|---:|---:|---:|---|"]
        first_break = None
        for w in sorted(windows):
            st = stats(windows[w])
            ok = st["p95"] <= t["p95_ms"] and st["error_pct"] <= t["error_pct_max"]
            if not ok and first_break is None:
                first_break = w * args.timeline
            lines.append(f"| {w * args.timeline} | {st['count']} | {st['count'] / args.timeline:.1f} | "
                         f"{st['error_pct']:.2f} | {st['p95']:.0f} | {'ok' if ok else 'BREAK'} |")
        lines += ["", f"First SLA break at {first_break} s into the run." if first_break is not None
                  else "No window broke the SLA."]

    lines += ["", "### Result", ""]
    lines += [f"- FAIL: {f}" for f in failures] or ["- PASS: all thresholds met"]
    if failures and args.report_only:
        lines.append("- (report-only mode: not failing the build)")

    report = "\n".join(lines) + "\n"
    print(report)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as fh:
            fh.write(report)

    return 1 if failures and not args.report_only else 0


if __name__ == "__main__":
    sys.exit(main())
