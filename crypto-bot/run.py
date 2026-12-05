#!/usr/bin/env python3
"""Crypto trading bot.

  python run.py backtest            test the strategy on past data (no account needed)
  python run.py robustness          is the backtest profit real or luck? (cost stress, periods, settings)
  python run.py telegram            set up and test Telegram alerts
  python run.py paper               live prices, simulated money (no account needed)
  python run.py check --mode demo   test your demo API keys
  python run.py demo                real orders on the exchange TESTNET (fake money)
  python run.py report --mode demo  results so far + ready-for-real-money checklist
  python run.py status --mode demo  open positions
  python run.py close-all --mode demo   sell everything the bot holds
  python run.py live                REAL money (locked until you unlock it in .env)
"""
from __future__ import annotations

import argparse
import csv
import logging
import sys

import pandas as pd

from bot.config import ROOT, load_config, load_env


def setup_logging(name: str) -> None:
    (ROOT / "logs").mkdir(exist_ok=True)
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)-7s %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        handlers=[logging.StreamHandler(sys.stdout),
                  logging.FileHandler(ROOT / "logs" / f"{name}.log")],
    )


def cmd_backtest(cfg, args) -> None:
    from bot.backtest import run_backtest
    from bot.data import fetch_history
    from bot.exchange import connect, usable_symbols
    from bot.report import print_report

    days = args.days or cfg["backtest"]["days"]
    ex_id = args.exchange or cfg["backtest"].get("data_exchange") or cfg["exchange"]["id"]
    ex = connect(cfg, "public", ex_id)
    symbols = cfg["symbols"]
    if args.quote:  # e.g. download BTC/USD history from an exchange without USDT pairs
        cfg["quote"] = args.quote
        symbols = [s.split("/")[0] + "/" + args.quote for s in symbols]
        cfg["symbols"] = symbols
    symbols = usable_symbols(ex, symbols)
    warmup_days = cfg["strategy"]["trend_ema"] * 1.5 * ex.parse_timeframe(cfg["timeframe"]) / 86400
    data = {s: fetch_history(ex, s, cfg["timeframe"], days + int(warmup_days) + 1) for s in symbols}
    res = run_backtest(cfg, data, ex.parse_timeframe(cfg["timeframe"]) * 1000)
    print_report(f"Backtest {ex.id} {cfg['timeframe']} ~{days} days: {', '.join(symbols)}", res["stats"])
    if res["halted"]:
        print(f"\n  NOTE: the bot halted itself during the test: {res['halted']}")
    out = ROOT / "logs" / "backtest_trades.csv"
    with open(out, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["time", "symbol", "side", "qty", "price", "fee", "pnl", "reason", "equity"])
        for t in res["trades"]:
            w.writerow([t.time, t.symbol, t.side, t.qty, t.price, t.fee, t.pnl, t.reason, t.equity])
    res["equity"].to_csv(ROOT / "logs" / "backtest_equity.csv", header=["equity"])
    print(f"\n  Trades: {out}\n  Equity curve: {ROOT / 'logs' / 'backtest_equity.csv'}")
    from bot.report import write_tearsheet
    closes = {s: df.set_index(pd.to_datetime(df["ts"], unit="ms"))["close"] for s, df in data.items()}
    html = ROOT / "logs" / "backtest_report.html"
    if write_tearsheet(res["equity"], closes, html, f"Crypto bot backtest ({cfg['timeframe']}, {days} days)"):
        print(f"  Full report (open in a browser): {html}")
    else:
        print("  Tip: pip install quantstats  for a full HTML report with charts")


def cmd_robustness(cfg, args) -> None:
    from bot.data import fetch_history
    from bot.exchange import connect, usable_symbols
    from bot.robustness import run_robustness

    days = args.days or 730
    ex_id = args.exchange or cfg["backtest"].get("data_exchange") or cfg["exchange"]["id"]
    ex = connect(cfg, "public", ex_id)
    symbols = usable_symbols(ex, cfg["symbols"])
    warmup_days = cfg["strategy"]["trend_ema"] * 1.5 * ex.parse_timeframe(cfg["timeframe"]) / 86400
    data = {s: fetch_history(ex, s, cfg["timeframe"], days + int(warmup_days) + 1) for s in symbols}
    print(f"Robustness test: {ex.id} {cfg['timeframe']} ~{days} days, {', '.join(symbols)}")
    checks = run_robustness(cfg, data, ex.parse_timeframe(cfg["timeframe"]) * 1000)
    print("\n  Robustness gate:")
    for ok, text in checks:
        print(f"    [{'x' if ok else ' '}] {text}")
    passed = sum(ok for ok, _ in checks)
    print(f"\n  {passed}/{len(checks)} passed. " + (
        "Looks robust enough to try on demo." if passed == len(checks) else
        "Some checks failed: treat backtest profits with suspicion and rely on demo results."))


def cmd_telegram(cfg, args) -> None:
    import os

    from bot.notify import Telegram, find_chat_ids
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not token:
        sys.exit("Put TELEGRAM_BOT_TOKEN=... in .env first (from @BotFather in Telegram). See README.")
    if not os.environ.get("TELEGRAM_CHAT_ID", "").strip():
        chats = find_chat_ids(token)
        if not chats:
            sys.exit("No chat found. Open your bot in Telegram, press START (or send it any message), "
                     "then run this command again.")
        print("Found these chats. Put the right one in .env as TELEGRAM_CHAT_ID=...")
        for cid, name in chats:
            print(f"  TELEGRAM_CHAT_ID={cid}    ({name})")
        return
    ok, err = Telegram(tag="TEST").send_now("✅ Telegram alerts work! You'll get a message on every "
                                            "buy, sell, daily summary and problem.")
    print("Test message sent. Check Telegram." if ok else f"Sending failed: {err}")


def cmd_check(cfg, args) -> None:
    from bot.exchange import connect, fetch_prices, usable_symbols
    ex = connect(cfg, args.mode)
    symbols = usable_symbols(ex, cfg["symbols"])
    bal = ex.fetch_balance()
    print(f"Connected to {ex.id} in {args.mode} mode. API key works.")
    print(f"Free {cfg['quote']}: {bal.get('free', {}).get(cfg['quote'], 0)}")
    for s, p in fetch_prices(ex, symbols).items():
        print(f"  {s:<12}{p:,.4f}")


def cmd_report(cfg, args) -> None:
    from bot.report import print_report, trade_stats
    from bot.runner import load_state, trades_path
    path = trades_path(args.mode)
    trades = list(csv.DictReader(open(path))) if path.exists() else []
    stats = trade_stats(trades)
    state = load_state(args.mode)
    stats["open_positions"] = len(state.positions)
    if trades:
        print(f"First trade {trades[0]['time']}, last trade {trades[-1]['time']}")
        eq = [float(t["equity"]) for t in trades]
        peak, dd = eq[0], 0.0
        for e in eq:
            peak = max(peak, e)
            dd = min(dd, e / peak - 1)
        stats["max_drawdown"] = dd
    print_report(f"{args.mode} results", stats)
    if state.halted:
        print(f"\n  BOT IS HALTED: {state.halt_reason}")


def cmd_status(cfg, args) -> None:
    from bot.runner import load_state
    state = load_state(args.mode)
    print(f"{args.mode}: halted={state.halted} realized_pnl={state.realized_pnl:+.2f}")
    if state.paper_cash is not None:
        print(f"paper cash: {state.paper_cash:.2f}")
    for s, p in state.positions.items():
        print(f"  {s:<12} qty {p['qty']:.6f}  entry {p['entry']:.4f}  stop {p['stop']:.4f}  since {p['opened']}")
    if not state.positions:
        print("  no open positions")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", help="path to config.yaml")
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("backtest")
    b.add_argument("--days", type=int)
    b.add_argument("--exchange", help="download history from this exchange instead")
    b.add_argument("--quote", help="use this quote coin for history, e.g. USD")
    rb = sub.add_parser("robustness")
    rb.add_argument("--days", type=int)
    rb.add_argument("--exchange", help="download history from this exchange instead")
    sub.add_parser("telegram", help="set up / test Telegram alerts")
    for name in ("paper", "demo", "live"):
        sub.add_parser(name)
    for name in ("check", "report", "status", "close-all"):
        p = sub.add_parser(name)
        p.add_argument("--mode", choices=["paper", "demo", "live"], required=True)
    args = ap.parse_args()

    load_env()
    cfg = load_config(args.config)
    setup_logging(args.cmd if args.cmd not in ("check", "report", "status", "close-all") else args.mode)

    if args.cmd == "backtest":
        cmd_backtest(cfg, args)
    elif args.cmd == "robustness":
        cmd_robustness(cfg, args)
    elif args.cmd == "telegram":
        cmd_telegram(cfg, args)
    elif args.cmd in ("paper", "demo", "live"):
        from bot.runner import run
        run(cfg, args.cmd)
    elif args.cmd == "check":
        if args.mode == "paper":
            sys.exit("paper mode needs no keys; just run: python run.py paper")
        cmd_check(cfg, args)
    elif args.cmd == "report":
        cmd_report(cfg, args)
    elif args.cmd == "status":
        cmd_status(cfg, args)
    elif args.cmd == "close-all":
        if args.mode == "live":
            from bot.runner import confirm_live
            confirm_live(cfg)
        from bot.runner import close_all
        close_all(cfg, args.mode)


if __name__ == "__main__":
    main()
