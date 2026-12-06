"""Download and cache historical candles."""
from __future__ import annotations

import logging
from pathlib import Path

import pandas as pd

from .config import ROOT

log = logging.getLogger("bot")
COLUMNS = ["ts", "open", "high", "low", "close", "volume"]


def to_frame(rows: list) -> pd.DataFrame:
    df = pd.DataFrame(rows, columns=COLUMNS)
    df = df.drop_duplicates("ts").sort_values("ts").reset_index(drop=True)
    return df.astype({"ts": "int64", "open": float, "high": float, "low": float,
                      "close": float, "volume": float})


def fetch_history(ex, symbol: str, timeframe: str, days: int, cache: bool = True) -> pd.DataFrame:
    tf_ms = ex.parse_timeframe(timeframe) * 1000
    now = ex.milliseconds()
    since = now - days * 86_400_000
    path = ROOT / "data" / f"{ex.id}_{symbol.replace('/', '-')}_{timeframe}.csv"
    rows: list = []
    if cache and path.exists():
        cached = pd.read_csv(path)
        rows = cached[COLUMNS].values.tolist()
        if rows and rows[0][0] <= since + tf_ms:
            since = int(rows[-1][0]) + tf_ms        # only download what is missing
        else:
            rows = []
    while since < now - tf_ms:
        batch = ex.fetch_ohlcv(symbol, timeframe, since=since, limit=1000)
        if not batch:
            break
        rows.extend(batch)
        nxt = int(batch[-1][0]) + tf_ms
        if nxt <= since:
            break
        since = nxt
    df = to_frame(rows)
    df = df[df["ts"] < now // tf_ms * tf_ms]       # drop the candle that is still forming
    if cache and len(df):
        path.parent.mkdir(exist_ok=True)
        df.to_csv(path, index=False)
    df = df[df["ts"] >= now - days * 86_400_000].reset_index(drop=True)
    first = pd.to_datetime(df["ts"].iloc[0], unit="ms") if len(df) else None
    log.info("%s: %d candles from %s", symbol, len(df), first)
    if len(df) and df["ts"].iloc[0] > now - days * 86_400_000 + 2 * 86_400_000:
        log.warning("%s: exchange returned less history than requested (%d days asked)", symbol, days)
    return df
