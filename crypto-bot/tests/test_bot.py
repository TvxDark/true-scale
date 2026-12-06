"""Safety tests: run with  python -m pytest -q"""
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from bot.backtest import run_backtest              # noqa: E402
from bot.brokers import ExchangeBroker, SimBroker   # noqa: E402
from bot.config import load_config                  # noqa: E402
from bot.engine import Engine                       # noqa: E402

HOUR = 3_600_000


@pytest.fixture
def cfg():
    c = load_config()
    c["symbols"] = ["AAA/USDT", "BBB/USDT"]
    return c


def candles(closes, start=1_700_000_000_000):
    closes = np.asarray(closes, float)
    return pd.DataFrame({"ts": start + np.arange(len(closes)) * HOUR, "open": closes,
                         "high": closes * 1.005, "low": closes * 0.995, "close": closes,
                         "volume": 1.0})


def uptrend_with_dip(n=700):
    """Long rise, a pullback (fast EMA dips under slow), then a new rise -> one clean buy signal."""
    x = np.concatenate([np.linspace(100, 200, n - 200), np.linspace(200, 185, 80), np.linspace(185, 215, 120)])
    noise = np.sin(np.arange(n) * 0.7) * 2.5      # wiggles so RSI is not stuck at 100
    return x + noise


def test_risk_sizing_caps_loss_at_risk_per_trade(cfg):
    broker = SimBroker(10_000, 0, 0)
    eng = Engine(cfg, broker)
    eng.open("AAA/USDT", price=100, atr=2, ts_ms=0, prices={"AAA/USDT": 100})
    pos = eng.state.positions["AAA/USDT"]
    loss_at_stop = pos["qty"] * (pos["entry"] - pos["stop"])
    assert loss_at_stop <= 10_000 * cfg["risk"]["risk_per_trade"] + 1e-6
    assert pos["qty"] * 100 <= 10_000 * cfg["risk"]["max_position_pct"] + 1e-6


def test_stop_loss_sells(cfg):
    eng = Engine(cfg, SimBroker(10_000, 0.001, 0))
    eng.open("AAA/USDT", 100, 2, 0, {"AAA/USDT": 100})
    stop = eng.state.positions["AAA/USDT"]["stop"]
    eng.check_stop("AAA/USDT", stop - 0.01, stop, HOUR, {"AAA/USDT": stop})
    assert "AAA/USDT" not in eng.state.positions
    assert eng.trades[-1].reason == "stop-loss" and eng.trades[-1].pnl < 0


def test_max_open_positions(cfg):
    cfg["risk"]["max_open_positions"] = 1
    eng = Engine(cfg, SimBroker(10_000, 0, 0))
    prices = {"AAA/USDT": 100, "BBB/USDT": 50}
    eng.open("AAA/USDT", 100, 2, 0, prices)
    ok, why = eng.can_open(prices)
    assert not ok and why == "max open positions"


def test_daily_loss_limit_blocks_new_trades(cfg):
    eng = Engine(cfg, SimBroker(10_000, 0, 0))
    eng.begin_step(0, {})
    eng.broker.cash = 9_600            # lost 4% today
    eng._cash_cache = None
    ok, why = eng.can_open({})
    assert not ok and why == "daily loss limit"
    eng.begin_step(86_400_000 * 2, {})  # next day: allowed again
    assert eng.can_open({})[0]


def test_max_drawdown_halts_and_sells_everything(cfg):
    eng = Engine(cfg, SimBroker(10_000, 0, 0))
    eng.open("AAA/USDT", 100, 2, 0, {"AAA/USDT": 100})
    eng.state.positions["AAA/USDT"]["stop"] = 0      # disable stop to force a deep loss
    eng.begin_step(HOUR, {"AAA/USDT": 100})
    eng.begin_step(2 * HOUR, {"AAA/USDT": 1})        # coin crashes 99%
    assert eng.state.halted and not eng.state.positions
    assert not eng.can_open({"AAA/USDT": 1})[0]


def test_capital_limit_restricts_spending(cfg):
    eng = Engine(cfg, SimBroker(1_000_000, 0, 0), capital_limit=100)
    assert eng.cash() == 100
    eng.open("AAA/USDT", 100, 2, 0, {"AAA/USDT": 100})
    assert eng.state.positions["AAA/USDT"]["cost"] <= 100 * cfg["risk"]["max_position_pct"] + 1e-6


def test_backtest_trades_a_trend_and_never_overspends(cfg):
    data = {"AAA/USDT": candles(uptrend_with_dip()), "BBB/USDT": candles(np.linspace(100, 50, 700))}
    res = run_backtest(cfg, data, HOUR)
    buys = [t for t in res["trades"] if t.side == "BUY"]
    assert buys, "expected at least one buy in a clear uptrend"
    assert all(t.symbol == "AAA/USDT" for t in buys)      # never buys the falling coin
    assert res["stats"]["end_equity"] > 0 and math.isfinite(res["stats"]["end_equity"])


def test_no_lookahead(cfg):
    """Changing future candles must not change earlier decisions."""
    base = uptrend_with_dip()
    a = run_backtest(cfg, {"AAA/USDT": candles(base)}, HOUR)["trades"]
    changed = base.copy()
    changed[-50:] *= 0.5
    b = run_backtest(cfg, {"AAA/USDT": candles(changed)}, HOUR)["trades"]
    first_buy_a = next(t for t in a if t.side == "BUY")
    first_buy_b = next(t for t in b if t.side == "BUY")
    assert (first_buy_a.time, first_buy_a.price) == (first_buy_b.time, first_buy_b.price)


class FakeExchange:
    """Minimal stand-in for a ccxt exchange."""
    def __init__(self, coin_fee=True):
        self.balance = {"USDT": 1000.0, "AAA": 0.0}
        self.coin_fee = coin_fee

    def market(self, s):
        return {"limits": {"amount": {"min": 0.001}, "cost": {"min": 5}}}

    def amount_to_precision(self, s, q):
        return f"{math.floor(q * 1000) / 1000:.3f}"

    def fetch_balance(self):
        return {"free": dict(self.balance)}

    def create_order(self, s, typ, side, amount):
        price = 100.0
        if side == "buy":
            fee = {"currency": "AAA", "cost": amount * 0.001}
            self.balance["USDT"] -= amount * price
            self.balance["AAA"] += amount - fee["cost"]
        else:
            fee = {"currency": "USDT", "cost": amount * price * 0.001}
            self.balance["AAA"] -= amount
            self.balance["USDT"] += amount * price - fee["cost"]
        return {"id": "1", "filled": amount, "average": price, "cost": amount * price, "fees": [fee]}


def test_exchange_broker_handles_fees_and_precision():
    ex = FakeExchange()
    br = ExchangeBroker(ex, "USDT")
    fill = br.buy("AAA/USDT", 1.23456, 100)
    assert fill.qty == pytest.approx(1.234 * 0.999)       # coin fee deducted from what we hold
    sell = br.sell("AAA/USDT", fill.qty, 100)
    assert sell.qty <= ex.balance["AAA"] + fill.qty        # never sells more than held
    assert br.buy("AAA/USDT", 0.0001, 100) is None         # below exchange minimum -> skipped


def test_telegram_is_off_without_settings():
    from bot.notify import Telegram
    tg = Telegram(token="", chat_id="")
    assert not tg.enabled
    tg.send("nothing happens")          # must not raise or start a thread
    assert tg._thread is None


def test_engine_sends_alerts_for_trades_and_halt(cfg):
    msgs = []
    eng = Engine(cfg, SimBroker(10_000, 0, 0), on_event=msgs.append)
    eng.open("AAA/USDT", 100, 2, 0, {"AAA/USDT": 100})
    eng.state.positions["AAA/USDT"]["stop"] = 0
    eng.begin_step(HOUR, {"AAA/USDT": 100})
    eng.begin_step(2 * HOUR, {"AAA/USDT": 1})       # crash -> halt -> sell
    assert msgs[0].startswith("🟢 BUY AAA/USDT")
    assert any("HALTED" in m for m in msgs)
    assert any(m.startswith("🔴 SELL AAA/USDT") for m in msgs)


def test_telegram_worker_sends_in_background(monkeypatch):
    from bot import notify
    sent = []

    class Resp:
        ok = True

    monkeypatch.setattr(notify.requests, "post", lambda url, json, timeout: sent.append(json) or Resp())
    tg = notify.Telegram(token="t", chat_id="42", tag="DEMO")
    tg.send("hello")
    tg.close()
    assert sent == [{"chat_id": "42", "text": "[DEMO] hello", "disable_web_page_preview": True}]
