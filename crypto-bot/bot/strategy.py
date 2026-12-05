"""Trend-following strategy: buy EMA crossovers in an uptrend, exit when the trend turns.

Entry (on a closed candle):
  * fast EMA crosses above slow EMA
  * close is above the long-term trend EMA
  * RSI is below rsi_max (not already overbought)
Exit:
  * fast EMA back below slow EMA, or
  * the stop-loss is hit (handled by the engine; it trails up as price rises)
"""
from __future__ import annotations

from dataclasses import dataclass

import pandas as pd

from . import indicators as ind


@dataclass
class Signal:
    entry: bool
    exit: bool
    close: float
    high: float
    atr: float


class TrendStrategy:
    def __init__(self, params: dict):
        self.p = params

    @property
    def warmup(self) -> int:
        """Candles needed before signals are trustworthy."""
        return int(self.p["trend_ema"] * 1.5)

    def prepare(self, df: pd.DataFrame) -> pd.DataFrame:
        p = self.p
        df = df.copy()
        df["ema_fast"] = ind.ema(df["close"], p["fast_ema"])
        df["ema_slow"] = ind.ema(df["close"], p["slow_ema"])
        df["ema_trend"] = ind.ema(df["close"], p["trend_ema"])
        df["rsi"] = ind.rsi(df["close"], p["rsi_period"])
        df["atr"] = ind.atr(df, p["atr_period"])
        return df

    def signal_at(self, df: pd.DataFrame, i: int) -> Signal | None:
        """Signal for the closed candle at row i (df must come from prepare())."""
        if i < self.warmup or i < 1:
            return None
        row, prev = df.iloc[i], df.iloc[i - 1]
        crossed_up = prev["ema_fast"] <= prev["ema_slow"] and row["ema_fast"] > row["ema_slow"]
        entry = bool(
            crossed_up
            and row["close"] > row["ema_trend"]
            and row["rsi"] < self.p["rsi_max"]
        )
        exit_ = bool(row["ema_fast"] < row["ema_slow"])
        return Signal(entry, exit_, float(row["close"]), float(row["high"]), float(row["atr"]))
