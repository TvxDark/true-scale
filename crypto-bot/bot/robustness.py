"""Robustness gate: is the backtest profit real, or luck?

Ideas from quant research practice (also used by projects like ai-trading-strategy-agents):
  1. Cost stress     - still profitable when fees and slippage are doubled?
  2. Time periods    - does it work in most periods, or only in one lucky stretch?
  3. Nearby settings - do similar settings also work, or only this exact one (overfitting)?
"""
from __future__ import annotations

import copy
import logging

import pandas as pd

from .backtest import run_backtest

log = logging.getLogger("bot")


def _ret(cfg, data, tf_ms) -> dict:
    s = run_backtest(cfg, data, tf_ms)["stats"]
    return {"return": s["total_return"], "hold": s["buy_hold_return"], "dd": s["max_drawdown"],
            "trades": s["closed_trades"], "pf": s["profit_factor"]}


def run_robustness(cfg: dict, data: dict[str, pd.DataFrame], tf_ms: int, periods: int = 4) -> list[tuple[bool, str]]:
    logging.getLogger("bot").setLevel(logging.WARNING)      # silence per-trade logs
    checks: list[tuple[bool, str]] = []

    base = _ret(cfg, data, tf_ms)
    print(f"\n1) Baseline: return {base['return']:+.1%} (hold {base['hold']:+.1%}), "
          f"max drawdown {base['dd']:.1%}, {base['trades']} trades, profit factor {base['pf']:.2f}")

    c2 = copy.deepcopy(cfg)
    c2["costs"]["fee"] *= 2
    c2["costs"]["slippage"] *= 2
    stress = _ret(c2, data, tf_ms)
    print(f"2) Double fees + slippage: return {stress['return']:+.1%}")
    checks.append((stress["return"] > 0, "still profitable with double costs"))

    # split into equal time periods; each gets the warmup candles before it
    warm = int(cfg["strategy"]["trend_ema"] * 1.5)
    n = min(len(df) for df in data.values())
    usable = n - warm
    print(f"3) {periods} separate time periods:")
    wins, beat = 0, 0
    for k in range(periods):
        lo, hi = warm + usable * k // periods, warm + usable * (k + 1) // periods
        part = {s: df.iloc[lo - warm:hi].reset_index(drop=True) for s, df in data.items()}
        r = _ret(cfg, part, tf_ms)
        start = pd.to_datetime(part[next(iter(part))]["ts"].iloc[warm], unit="ms").date()
        end = pd.to_datetime(part[next(iter(part))]["ts"].iloc[-1], unit="ms").date()
        wins += r["return"] > 0
        beat += r["return"] > r["hold"]
        print(f"   {start} to {end}: bot {r['return']:+6.1%}   hold {r['hold']:+6.1%}   trades {r['trades']}")
    checks.append((wins >= (periods + 1) // 2 + (periods % 2 == 0), f"profitable in most periods ({wins}/{periods})"))
    checks.append((beat >= periods - 1, f"beat buy & hold in nearly every period ({beat}/{periods})"))

    print("4) Nearby settings (fast/slow EMA, stop distance):")
    variants = []
    for fast, slow in [(15, 40), (20, 50), (25, 60), (30, 70)]:
        for stop in (1.5, 2.0, 2.5):
            c = copy.deepcopy(cfg)
            c["strategy"].update(fast_ema=fast, slow_ema=slow, stop_atr=stop)
            r = _ret(c, data, tf_ms)
            variants.append(r["return"])
            print(f"   EMA {fast}/{slow} stop {stop} ATR: {r['return']:+6.1%}")
    good = sum(v > 0 for v in variants)
    checks.append((good >= len(variants) * 2 / 3, f"most nearby settings also profitable ({good}/{len(variants)})"))
    return checks
