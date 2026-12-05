"""Connect to an exchange with ccxt, in the right mode and with the right keys."""
from __future__ import annotations

import logging
import os

import ccxt

log = logging.getLogger("bot")

KEY_VARS = {"demo": ("DEMO_API_KEY", "DEMO_API_SECRET"),
            "live": ("LIVE_API_KEY", "LIVE_API_SECRET")}


def connect(cfg: dict, mode: str, exchange_id: str | None = None) -> ccxt.Exchange:
    """mode: 'public' (prices only), 'demo' (testnet keys) or 'live' (real keys)."""
    exchange_id = exchange_id or cfg["exchange"]["id"]
    if not hasattr(ccxt, exchange_id):
        raise SystemExit(f"Unknown exchange '{exchange_id}'. See ccxt.exchanges for valid ids.")
    params: dict = {"enableRateLimit": True, "options": {"defaultType": "spot"}}
    if mode in KEY_VARS:
        key_var, secret_var = KEY_VARS[mode]
        key, secret = os.environ.get(key_var, ""), os.environ.get(secret_var, "")
        if not key or not secret:
            raise SystemExit(f"{mode} mode needs {key_var} and {secret_var} in your .env file "
                             "(copy .env.example to .env).")
        params.update(apiKey=key, secret=secret)
        if os.environ.get("API_PASSWORD"):           # OKX / KuCoin need a passphrase
            params["password"] = os.environ["API_PASSWORD"]
    ex = getattr(ccxt, exchange_id)(params)
    # Respect system proxy / custom CA settings (HTTPS_PROXY, REQUESTS_CA_BUNDLE).
    if getattr(ex, "session", None) is not None:
        ex.session.trust_env = True

    if mode == "demo":
        method = cfg["exchange"].get("demo_method", "testnet")
        if method == "demo_trading":
            if not hasattr(ex, "enable_demo_trading"):
                raise SystemExit(f"{exchange_id} has no demo_trading in this ccxt; use demo_method: testnet")
            ex.enable_demo_trading(True)
        else:
            try:
                ex.set_sandbox_mode(True)
            except ccxt.NotSupported:
                raise SystemExit(f"{exchange_id} has no testnet in ccxt. Use paper mode, or an exchange "
                                 "with a testnet such as binance or bybit.") from None
    ex.load_markets()
    return ex


def usable_symbols(ex: ccxt.Exchange, symbols: list[str]) -> list[str]:
    ok = [s for s in symbols if s in ex.markets and ex.markets[s].get("active", True) is not False]
    for s in set(symbols) - set(ok):
        log.warning("%s is not available on %s%s; skipping it", s, ex.id,
                    " (testnet)" if ex.urls.get("api") == ex.urls.get("test") else "")
    if not ok:
        raise SystemExit("None of the configured symbols exist on this exchange.")
    return ok


def fetch_prices(ex: ccxt.Exchange, symbols: list[str]) -> dict[str, float]:
    prices: dict[str, float] = {}
    if ex.has.get("fetchTickers"):
        try:
            tickers = ex.fetch_tickers(symbols)
            prices = {s: float(t["last"]) for s, t in tickers.items() if s in symbols and t.get("last")}
        except ccxt.BaseError as e:
            log.debug("fetch_tickers failed (%s); falling back to one by one", e)
    for s in symbols:
        if s not in prices:
            t = ex.fetch_ticker(s)
            prices[s] = float(t["last"] or t["close"])
    return prices
