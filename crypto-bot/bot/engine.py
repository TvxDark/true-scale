"""The trading engine: strategy signals + risk rules + position tracking.

The same engine runs in every mode. Only the broker (simulated or real exchange)
and the data source change, so a backtest tests the exact logic that trades live.
"""
from __future__ import annotations

import csv
import logging
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

from .strategy import TrendStrategy

log = logging.getLogger("bot")


@dataclass
class Position:
    qty: float
    entry: float
    stop: float
    highest: float
    cost: float        # quote spent, including the buy fee
    opened: str


@dataclass
class Trade:
    time: str
    symbol: str
    side: str
    qty: float
    price: float
    fee: float
    pnl: float
    reason: str
    equity: float


@dataclass
class State:
    positions: dict = field(default_factory=dict)   # symbol -> Position as dict
    peak_equity: float = 0.0
    day: str = ""
    day_start_equity: float = 0.0
    realized_pnl: float = 0.0
    halted: bool = False
    halt_reason: str = ""
    last_candle: dict = field(default_factory=dict)  # symbol -> ms timestamp handled
    paper_cash: float | None = None


def ts_str(ts_ms: int | float) -> str:
    return datetime.fromtimestamp(ts_ms / 1000, tz=timezone.utc).strftime("%Y-%m-%d %H:%M")


class Engine:
    def __init__(self, cfg: dict, broker, state: State | None = None,
                 capital_limit: float | None = None, trades_csv: Path | None = None,
                 on_event: Callable[[str], None] | None = None):
        self.cfg = cfg
        self.risk = cfg["risk"]
        self.strategy = TrendStrategy(cfg["strategy"])
        self.broker = broker
        self.state = state or State()
        self.capital_limit = capital_limit
        self.trades: list[Trade] = []
        self.trades_csv = trades_csv
        self._cash_cache: float | None = None
        self.on_event = on_event or (lambda text: None)

    # ---- money -----------------------------------------------------------
    def positions(self) -> dict[str, Position]:
        return {s: Position(**p) for s, p in self.state.positions.items()}

    def cash(self) -> float:
        if self._cash_cache is None:
            cash = self.broker.free_cash()
            if self.capital_limit is not None:
                # the bot only uses its own budget: limit + its realized profit - money in trades
                invested = sum(p["cost"] for p in self.state.positions.values())
                own = self.capital_limit + self.state.realized_pnl - invested
                cash = min(cash, max(0.0, own))
            self._cash_cache = cash
        return self._cash_cache

    def equity(self, prices: dict[str, float]) -> float:
        held = sum(p["qty"] * prices.get(s, p["entry"]) for s, p in self.state.positions.items())
        return self.cash() + held

    # ---- step ------------------------------------------------------------
    def begin_step(self, ts_ms: int, prices: dict[str, float]) -> float:
        """Call once per time step before stop checks / signals. Applies account-level limits."""
        self._cash_cache = None
        eq = self.equity(prices)
        day = ts_str(ts_ms)[:10]
        if day != self.state.day:
            self.state.day = day
            self.state.day_start_equity = eq
        self.state.peak_equity = max(self.state.peak_equity, eq)
        if (not self.state.halted and self.state.peak_equity > 0
                and eq < self.state.peak_equity * (1 - self.risk["max_drawdown"])):
            self.state.halted = True
            self.state.halt_reason = (
                f"max drawdown hit: equity {eq:.2f} vs peak {self.state.peak_equity:.2f}")
            log.error("HALT: %s. Selling everything and stopping new trades.", self.state.halt_reason)
            self.on_event(f"⛔ BOT HALTED\n{self.state.halt_reason}\nSelling everything and stopping new trades.")
            self.close_all(prices, ts_ms, "max drawdown")
        return eq

    def can_open(self, prices: dict[str, float]) -> tuple[bool, str]:
        if self.state.halted:
            return False, "bot halted"
        if len(self.state.positions) >= self.risk["max_open_positions"]:
            return False, "max open positions"
        eq = self.equity(prices)
        if self.state.day_start_equity and eq < self.state.day_start_equity * (1 - self.risk["daily_loss_limit"]):
            return False, "daily loss limit"
        return True, ""

    def check_stop(self, symbol: str, low: float, fill_price: float, ts_ms: int,
                   prices: dict[str, float]) -> None:
        pos = self.state.positions.get(symbol)
        if pos and low <= pos["stop"]:
            self.close(symbol, fill_price, ts_ms, "stop-loss", prices)

    def on_bar(self, symbol: str, df, i: int, ts_ms: int, prices: dict[str, float]) -> None:
        """Handle the closed candle at row i of a prepared dataframe."""
        sig = self.strategy.signal_at(df, i)
        if sig is None:
            return
        pos = self.state.positions.get(symbol)
        if pos:
            pos["highest"] = max(pos["highest"], sig.high)
            trail = pos["highest"] - self.cfg["strategy"]["trail_atr"] * sig.atr
            pos["stop"] = max(pos["stop"], trail)
            if sig.exit:
                self.close(symbol, sig.close, ts_ms, "trend exit", prices)
            return
        if sig.entry:
            ok, why = self.can_open(prices)
            if ok:
                self.open(symbol, sig.close, sig.atr, ts_ms, prices)
            else:
                (log.debug if self.state.halted else log.info)("%s buy signal skipped: %s", symbol, why)

    # ---- orders ----------------------------------------------------------
    def open(self, symbol: str, price: float, atr: float, ts_ms: int, prices: dict[str, float]) -> None:
        r = self.risk
        stop = price - self.cfg["strategy"]["stop_atr"] * atr
        if stop <= 0 or atr <= 0:
            return
        eq = self.equity(prices)
        qty = (eq * r["risk_per_trade"]) / (price - stop)           # risk-based size
        qty = min(qty, eq * r["max_position_pct"] / price)           # cap per coin
        qty = min(qty, self.cash() * 0.995 / price)                  # can't spend more than we have
        if qty * price < r["min_order_value"]:
            log.info("%s buy skipped: order value %.2f below minimum", symbol, qty * price)
            return
        fill = self.broker.buy(symbol, qty, price)
        self._cash_cache = None
        if not fill or fill.qty <= 0:
            return
        self.state.positions[symbol] = asdict(Position(
            qty=fill.qty, entry=fill.price, stop=stop, highest=fill.price,
            cost=fill.qty * fill.price + fill.fee, opened=ts_str(ts_ms)))
        prices = {**prices, symbol: fill.price}
        self._record(ts_ms, symbol, "BUY", fill.qty, fill.price, fill.fee, 0.0, "trend entry", prices)

    def close(self, symbol: str, price: float, ts_ms: int, reason: str, prices: dict[str, float]) -> None:
        pos = self.state.positions.get(symbol)
        if not pos:
            return
        fill = self.broker.sell(symbol, pos["qty"], price)
        self._cash_cache = None
        if not fill:
            log.warning("%s: nothing could be sold (dust or already sold by hand); dropping position", symbol)
            del self.state.positions[symbol]
            return
        share = min(1.0, fill.qty / pos["qty"]) if pos["qty"] else 1.0
        pnl = fill.qty * fill.price - fill.fee - pos["cost"] * share
        if share < 0.99:
            log.warning("%s: only %.1f%% of the position could be sold", symbol, share * 100)
        del self.state.positions[symbol]
        self.state.realized_pnl += pnl
        prices = {**prices, symbol: fill.price}
        self._record(ts_ms, symbol, "SELL", fill.qty, fill.price, fill.fee, pnl, reason, prices)

    def close_all(self, prices: dict[str, float], ts_ms: int, reason: str) -> None:
        for symbol in list(self.state.positions):
            self.close(symbol, prices.get(symbol, self.state.positions[symbol]["entry"]), ts_ms, reason, prices)

    def _record(self, ts_ms, symbol, side, qty, price, fee, pnl, reason, prices) -> None:
        t = Trade(ts_str(ts_ms), symbol, side, round(qty, 8), round(price, 6), round(fee, 4),
                  round(pnl, 4), reason, round(self.equity(prices), 2))
        self.trades.append(t)
        log.info("%s %s %s qty=%.6f @ %.4f fee=%.4f pnl=%+.2f (%s) equity=%.2f",
                 t.time, side, symbol, qty, price, fee, pnl, reason, t.equity)
        if side == "BUY":
            stop = self.state.positions.get(symbol, {}).get("stop", 0)
            self.on_event(f"🟢 BUY {symbol}\n{qty:.6g} @ {price:,.4f} (cost {qty * price:,.2f})\n"
                          f"stop-loss {stop:,.4f}\nequity {t.equity:,.2f}")
        else:
            self.on_event(f"{'✅' if pnl > 0 else '🔴'} SELL {symbol} ({reason})\n{qty:.6g} @ {price:,.4f}\n"
                          f"profit {pnl:+,.2f}\nequity {t.equity:,.2f}")
        if self.trades_csv:
            new = not self.trades_csv.exists()
            self.trades_csv.parent.mkdir(parents=True, exist_ok=True)
            with open(self.trades_csv, "a", newline="") as f:
                w = csv.DictWriter(f, fieldnames=list(asdict(t)))
                if new:
                    w.writeheader()
                w.writerow(asdict(t))
