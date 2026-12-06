"""Performance statistics for backtests and for demo/live trade logs."""
from __future__ import annotations

import pandas as pd


def trade_stats(trades: list[dict]) -> dict:
    sells = [t for t in trades if t["side"] == "SELL"]
    pnls = [float(t["pnl"]) for t in sells]
    wins = [p for p in pnls if p > 0]
    losses = [p for p in pnls if p <= 0]
    gross_win, gross_loss = sum(wins), -sum(losses)
    return {
        "closed_trades": len(sells),
        "win_rate": len(wins) / len(sells) if sells else 0.0,
        "profit_factor": gross_win / gross_loss if gross_loss else float("inf") if gross_win else 0.0,
        "avg_win": sum(wins) / len(wins) if wins else 0.0,
        "avg_loss": -gross_loss / len(losses) if losses else 0.0,
        "realized_pnl": sum(pnls),
        "fees": sum(float(t["fee"]) for t in trades),
    }


def max_drawdown(equity: pd.Series) -> float:
    if equity.empty:
        return 0.0
    return float((equity / equity.cummax() - 1).min())


def print_report(title: str, stats: dict) -> None:
    print(f"\n=== {title} ===")
    labels = {
        "start_equity": ("Start equity", "{:,.2f}"),
        "end_equity": ("End equity", "{:,.2f}"),
        "total_return": ("Total return", "{:+.2%}"),
        "buy_hold_return": ("Buy & hold (same coins)", "{:+.2%}"),
        "max_drawdown": ("Max drawdown", "{:.2%}"),
        "closed_trades": ("Closed trades", "{}"),
        "win_rate": ("Win rate", "{:.1%}"),
        "profit_factor": ("Profit factor", "{:.2f}"),
        "avg_win": ("Average win", "{:,.2f}"),
        "avg_loss": ("Average loss", "{:,.2f}"),
        "realized_pnl": ("Realized profit", "{:+,.2f}"),
        "fees": ("Fees paid", "{:,.2f}"),
        "exposure": ("Time in the market", "{:.1%}"),
        "open_positions": ("Open positions", "{}"),
    }
    for key, (label, fmt) in labels.items():
        if key in stats:
            print(f"  {label:<26}{fmt.format(stats[key])}")
    verdict = go_live_check(stats)
    if verdict:
        print("\n  Ready-for-real-money checklist:")
        for ok, text in verdict:
            print(f"    [{'x' if ok else ' '}] {text}")


def go_live_check(stats: dict) -> list[tuple[bool, str]]:
    if "closed_trades" not in stats:
        return []
    checks = [
        (stats["closed_trades"] >= 30, "at least 30 closed trades (fewer is mostly luck)"),
        (stats.get("realized_pnl", 0) > 0, "profitable after fees"),
        (stats.get("profit_factor", 0) >= 1.3, "profit factor 1.3 or more"),
    ]
    if "max_drawdown" in stats:
        checks.append((stats["max_drawdown"] > -0.20, "max drawdown smaller than 20%"))
    return checks


def write_tearsheet(equity: pd.Series, closes: dict[str, pd.Series], path, title: str) -> bool:
    """Full HTML performance report with quantstats (optional: pip install quantstats).

    Compares the bot with holding an equal mix of the same coins. Returns False if
    quantstats is not installed.
    """
    try:
        import quantstats as qs
    except ImportError:
        return False
    import logging
    import warnings

    logging.getLogger("matplotlib").setLevel(logging.ERROR)   # hide missing-font noise
    daily = equity.resample("D").last().dropna()
    returns = daily.pct_change().dropna()
    hold = pd.concat({s: c.resample("D").last() for s, c in closes.items()}, axis=1)
    hold = hold.loc[returns.index.min():returns.index.max()].pct_change().mean(axis=1).dropna()
    returns.name, hold.name = "Bot", "Buy & hold (equal mix)"
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        qs.reports.html(returns, benchmark=hold, output=str(path), title=title,
                        periods_per_year=365, download_filename=str(path))
    return True
