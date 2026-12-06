"""Run the bot continuously: paper (simulated), demo (exchange testnet) or live (real money)."""
from __future__ import annotations

import json
import logging
import os
import time
from dataclasses import asdict
from pathlib import Path

import ccxt

from .brokers import ExchangeBroker, SimBroker
from .config import ROOT
from .data import to_frame
from .engine import Engine, State, ts_str
from .exchange import connect, fetch_prices, usable_symbols
from .notify import Telegram

log = logging.getLogger("bot")
STATE_DIR = ROOT / "state"


def state_path(mode: str) -> Path:
    return STATE_DIR / f"{mode}_state.json"


def trades_path(mode: str) -> Path:
    return STATE_DIR / f"{mode}_trades.csv"


def load_state(mode: str) -> State:
    p = state_path(mode)
    if p.exists():
        return State(**json.loads(p.read_text()))
    return State()


def save_state(mode: str, state: State) -> None:
    STATE_DIR.mkdir(exist_ok=True)
    tmp = state_path(mode).with_suffix(".tmp")
    tmp.write_text(json.dumps(asdict(state), indent=2))
    tmp.replace(state_path(mode))           # atomic: a crash never leaves half a file


def build(cfg: dict, mode: str, tg: Telegram | None = None):
    """Return (exchange, engine, symbols) for paper / demo / live."""
    on_event = tg.send if tg else None
    ex = connect(cfg, "public" if mode == "paper" else mode)
    symbols = usable_symbols(ex, cfg["symbols"])
    state = load_state(mode)
    if mode == "paper":
        cash = state.paper_cash if state.paper_cash is not None else cfg["paper"]["starting_cash"]
        broker = SimBroker(cash, cfg["costs"]["fee"], cfg["costs"]["slippage"])
        engine = Engine(cfg, broker, state, trades_csv=trades_path(mode), on_event=on_event)
    else:
        broker = ExchangeBroker(ex, cfg["quote"])
        engine = Engine(cfg, broker, state, capital_limit=cfg["live"].get("capital_limit"),
                        trades_csv=trades_path(mode), on_event=on_event)
    return ex, engine, symbols


def confirm_live(cfg: dict) -> None:
    if os.environ.get("LIVE_TRADING_CONFIRM", "").lower() != "yes":
        raise SystemExit("Live trading is locked. Set LIVE_TRADING_CONFIRM=yes in .env once your "
                         "demo results pass the checklist (python run.py report --mode demo).")
    cap = cfg["live"].get("capital_limit")
    print("\n" + "!" * 64)
    print("  LIVE MODE: the bot will place REAL orders with REAL money.")
    print(f"  Exchange: {cfg['exchange']['id']}   Budget limit: {cap} {cfg['quote']}")
    print(f"  Coins: {', '.join(cfg['symbols'])}")
    print("  You can lose this money. Past results do not guarantee future results.")
    print("!" * 64)
    if input('Type "I ACCEPT THE RISK" to start: ').strip() != "I ACCEPT THE RISK":
        raise SystemExit("Not confirmed. Nothing was traded.")


def reconcile(engine: Engine, mode: str) -> None:
    """Warn if the exchange account no longer holds coins the bot thinks it owns."""
    if mode == "paper":
        return
    for sym, pos in list(engine.state.positions.items()):
        held = engine.broker.free_coin(sym)
        if held < pos["qty"] * 0.9:
            log.warning("%s: state says %.6f but account holds %.6f (sold by hand?). "
                        "Removing it from the bot.", sym, pos["qty"], held)
            del engine.state.positions[sym]


def daily_summary(engine: Engine, day: str, start_equity: float, equity: float, trades_today: int) -> str:
    change = equity - start_equity
    pct = change / start_equity if start_equity else 0.0
    pos = "\n".join(f"  {s}: stop {p['stop']:,.4f}" for s, p in engine.state.positions.items()) or "  none"
    return (f"📊 Daily summary {day} (UTC)\nequity {equity:,.2f} ({change:+,.2f}, {pct:+.2%})\n"
            f"trades: {trades_today}\ntotal realized profit {engine.state.realized_pnl:+,.2f}\n"
            f"open positions:\n{pos}")


def run(cfg: dict, mode: str) -> None:
    if mode == "live":
        confirm_live(cfg)
    tg = Telegram(tag=mode.upper())
    try:
        _run(cfg, mode, tg)
    except SystemExit as e:
        tg.send(f"⛔ Bot stopped: {e}")
        raise
    except Exception as e:
        tg.send(f"⛔ Bot crashed: {type(e).__name__}: {str(e)[:300]}")
        raise
    finally:
        tg.close()


def _run(cfg: dict, mode: str, tg: Telegram) -> None:
    ex, engine, symbols = build(cfg, mode, tg)
    tf = cfg["timeframe"]
    tf_ms = ex.parse_timeframe(tf) * 1000
    poll = cfg["loop"]["poll_seconds"]
    candles_needed = engine.strategy.warmup + 100
    reconcile(engine, mode)

    if mode != "paper":
        log.info("Connected to %s (%s). Free %s: %.2f", ex.id, mode, cfg["quote"], engine.broker.free_cash())
    log.info("Trading %s on %s candles. Ctrl+C to stop (open positions stay open).", ", ".join(symbols), tf)
    if engine.state.halted:
        log.error("Bot is halted: %s. Delete state/%s_state.json to reset after reviewing.",
                  engine.state.halt_reason, mode)
        return

    if tg.enabled:
        log.info("Telegram alerts are on.")
    tg.send(f"▶️ Bot started on {ex.id}\ncoins: {', '.join(symbols)}\ntimeframe: {tf}\n"
            f"open positions: {len(engine.state.positions)}")

    loops, errors = 0, 0
    while True:
        try:
            prices = fetch_prices(ex, symbols)
            now = ex.milliseconds()
            prev_day, prev_start = engine.state.day, engine.state.day_start_equity
            eq = engine.begin_step(now, prices)
            if prev_day and engine.state.day != prev_day:
                today = sum(1 for t in engine.trades if t.time.startswith(prev_day))
                tg.send(daily_summary(engine, prev_day, prev_start, eq, today))
            for s in symbols:                              # stop-losses every poll
                engine.check_stop(s, prices[s], prices[s], now, prices)

            last_closed = now // tf_ms * tf_ms - tf_ms     # open time of the newest closed candle
            for s in symbols:                              # strategy once per closed candle
                if engine.state.last_candle.get(s, 0) >= last_closed:
                    continue
                df = to_frame(ex.fetch_ohlcv(s, tf, limit=candles_needed))
                df = df[df["ts"] <= last_closed].reset_index(drop=True)
                if len(df) <= engine.strategy.warmup:
                    log.warning("%s: only %d candles available, need %d", s, len(df), engine.strategy.warmup)
                    continue
                df = engine.strategy.prepare(df)
                engine.on_bar(s, df, len(df) - 1, int(df["ts"].iloc[-1]) + tf_ms, prices)
                engine.state.last_candle[s] = int(df["ts"].iloc[-1])

            if isinstance(engine.broker, SimBroker):
                engine.state.paper_cash = engine.broker.cash
            save_state(mode, engine.state)
            if engine.state.halted:
                log.error("Bot halted: %s", engine.state.halt_reason)
                return
            if loops % max(1, 600 // poll) == 0:           # status about every 10 minutes
                engine._cash_cache = None
                pos = ", ".join(f"{s} stop {p['stop']:.4f}" for s, p in engine.state.positions.items()) or "none"
                log.info("[%s] %s equity %.2f | positions: %s", mode, ts_str(now),
                         engine.equity(prices), pos)
            loops += 1
            if errors >= 3:
                tg.send("✅ Connection is back.")
            errors = 0
            time.sleep(poll)
        except KeyboardInterrupt:
            save_state(mode, engine.state)
            log.info("Stopped. State saved; open positions are still held.")
            tg.send(f"⏹ Bot stopped by you. Open positions still held: {len(engine.state.positions)}")
            return
        except (ccxt.NetworkError, ccxt.ExchangeNotAvailable) as e:
            errors += 1
            wait = min(300, poll * 2 ** min(errors, 4))
            log.warning("Network problem (%s). Retrying in %ds.", str(e)[:200], wait)
            if errors == 3:
                tg.send(f"⚠️ Connection problems for a few minutes; still retrying.\n{str(e)[:200]}")
            time.sleep(wait)
        except ccxt.AuthenticationError as e:
            raise SystemExit(f"API key rejected: {e}. Check the keys in .env for {mode} mode.")
        except ccxt.InsufficientFunds as e:
            log.error("Exchange says not enough funds: %s", str(e)[:200])
            tg.send(f"⚠️ Exchange says not enough funds: {str(e)[:200]}")
            time.sleep(poll)


def close_all(cfg: dict, mode: str) -> None:
    tg = Telegram(tag=mode.upper())
    ex, engine, symbols = build(cfg, mode, tg)
    prices = fetch_prices(ex, symbols)
    engine.close_all(prices, ex.milliseconds(), "manual close-all")
    if isinstance(engine.broker, SimBroker):
        engine.state.paper_cash = engine.broker.cash
    save_state(mode, engine.state)
    log.info("All bot positions closed.")
    tg.send("All bot positions closed by you (close-all).")
    tg.close()
