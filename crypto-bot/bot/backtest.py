"""Replay history through the real engine with a simulated broker."""
from __future__ import annotations

import logging
from dataclasses import asdict

import pandas as pd

from .brokers import SimBroker
from .engine import Engine
from .report import max_drawdown, trade_stats

log = logging.getLogger("bot")


def run_backtest(cfg: dict, data: dict[str, pd.DataFrame], tf_ms: int) -> dict:
    cash = cfg["backtest"]["starting_cash"]
    broker = SimBroker(cash, cfg["costs"]["fee"], cfg["costs"]["slippage"])
    engine = Engine(cfg, broker)
    frames = {s: engine.strategy.prepare(df) for s, df in data.items() if len(df)}
    index = {s: {int(t): i for i, t in enumerate(df["ts"])} for s, df in frames.items()}
    all_ts = sorted(set().union(*[set(ix) for ix in index.values()]))

    prices: dict[str, float] = {}
    curve, in_market = [], 0
    for ts in all_ts:
        bars = {s: frames[s].iloc[index[s][ts]] for s in frames if ts in index[s]}
        for s, bar in bars.items():
            prices[s] = float(bar["open"])
        engine.begin_step(ts, prices)
        for s, bar in bars.items():
            pos = engine.state.positions.get(s)
            if pos:  # stop hit inside this candle? a gap down fills at the open
                engine.check_stop(s, float(bar["low"]), min(float(bar["open"]), pos["stop"]), ts, prices)
        for s, bar in bars.items():
            prices[s] = float(bar["close"])
        for s in bars:
            engine.on_bar(s, frames[s], index[s][ts], ts + tf_ms, prices)
        engine._cash_cache = None
        in_market += bool(engine.state.positions)
        curve.append((ts + tf_ms, engine.equity(prices)))

    equity = pd.Series([e for _, e in curve], index=pd.to_datetime([t for t, _ in curve], unit="ms"))
    # equal-weight buy & hold of the same coins, for comparison
    bh = [df["close"].iloc[-1] / df["close"].iloc[engine.strategy.warmup] - 1
          for df in frames.values() if len(df) > engine.strategy.warmup]
    stats = {
        "start_equity": cash,
        "end_equity": float(equity.iloc[-1]) if len(equity) else cash,
        "buy_hold_return": sum(bh) / len(bh) if bh else 0.0,
        "max_drawdown": max_drawdown(equity),
        "exposure": in_market / len(all_ts) if all_ts else 0.0,
        "open_positions": len(engine.state.positions),
        **trade_stats([asdict(t) for t in engine.trades]),
    }
    stats["total_return"] = stats["end_equity"] / cash - 1
    return {"stats": stats, "equity": equity, "trades": engine.trades, "halted": engine.state.halt_reason}
