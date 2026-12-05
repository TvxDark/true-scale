#!/usr/bin/env python3
"""Rank a channel's public Shorts by views vs the channel's own median (the 'outlier multiple').
Usage: python3 outliers.py @handle [@handle2 ...] [--min 3]
Reads public listings with yt-dlp (--flat-playlist, no downloads)."""
import json, subprocess, sys, statistics
argv = sys.argv[1:]; mn = 2.0
if "--min" in argv: i = argv.index("--min"); mn = float(argv[i + 1]); del argv[i:i + 2]
args = argv
rows = []
for h in args:
    h = h if h.startswith("@") else "@" + h
    out = subprocess.run(["yt-dlp", f"https://www.youtube.com/{h}/shorts", "--flat-playlist", "-J"], capture_output=True, text=True, timeout=300).stdout
    data = json.loads(out) if out.strip() else None
    if not data: print(f"! {h}: no data", file=sys.stderr); continue
    es = [e for e in data.get("entries", []) if e.get("view_count")]
    if len(es) < 4: print(f"! {h}: fewer than 4 Shorts, skipped", file=sys.stderr); continue
    med = statistics.median(e["view_count"] for e in es)
    for e in es: rows.append((e["view_count"] / med, e["view_count"], h, e["title"], e["id"]))
    print(f"{h}: {len(es)} Shorts, median {int(med):,} views", file=sys.stderr)
for m, v, h, t, i in sorted(rows, reverse=True):
    if m >= mn: print(f"{m:5.1f}x  {v:>12,}  {h:20}  {t}  https://youtube.com/shorts/{i}")
