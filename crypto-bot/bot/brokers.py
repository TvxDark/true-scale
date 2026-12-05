"""Brokers execute orders. The engine decides; a broker only buys and sells.

SimBroker      - simulated fills with fees and slippage (backtest + paper mode)
ExchangeBroker - real market orders through ccxt (demo/testnet + live)
"""
from __future__ import annotations

import logging
import time
from dataclasses import dataclass

log = logging.getLogger("bot")


@dataclass
class Fill:
    qty: float      # coins actually received (buy) or sold (sell), after any coin fee
    price: float    # average fill price
    fee: float      # fee in the quote coin (USDT)


class SimBroker:
    def __init__(self, cash: float, fee: float, slippage: float):
        self.cash = float(cash)
        self.fee = fee
        self.slippage = slippage

    def free_cash(self) -> float:
        return self.cash

    def buy(self, symbol: str, qty: float, price: float) -> Fill | None:
        fill_price = price * (1 + self.slippage)
        max_qty = self.cash / (fill_price * (1 + self.fee))
        qty = min(qty, max_qty)
        if qty <= 0:
            return None
        cost = qty * fill_price
        fee = cost * self.fee
        self.cash -= cost + fee
        return Fill(qty, fill_price, fee)

    def sell(self, symbol: str, qty: float, price: float) -> Fill | None:
        if qty <= 0:
            return None
        fill_price = price * (1 - self.slippage)
        proceeds = qty * fill_price
        fee = proceeds * self.fee
        self.cash += proceeds - fee
        return Fill(qty, fill_price, fee)


class ExchangeBroker:
    """Places real market orders. In demo mode the exchange object points at a testnet."""

    def __init__(self, exchange, quote: str):
        self.ex = exchange
        self.quote = quote

    # ---- account ---------------------------------------------------------
    def free_cash(self) -> float:
        bal = self.ex.fetch_balance()
        return float(bal.get("free", {}).get(self.quote) or 0.0)

    def free_coin(self, symbol: str) -> float:
        base = symbol.split("/")[0]
        bal = self.ex.fetch_balance()
        return float(bal.get("free", {}).get(base) or 0.0)

    # ---- orders ----------------------------------------------------------
    def _amount(self, symbol: str, qty: float, price: float) -> float:
        amount = float(self.ex.amount_to_precision(symbol, qty))
        limits = self.ex.market(symbol).get("limits", {})
        min_amt = (limits.get("amount") or {}).get("min") or 0
        min_cost = (limits.get("cost") or {}).get("min") or 0
        if amount <= 0 or amount < min_amt or amount * price < min_cost:
            log.warning("%s order too small for the exchange (%.8f @ %.4f); skipped", symbol, qty, price)
            return 0.0
        return amount

    def _finish(self, symbol: str, order: dict) -> dict:
        """Market orders fill at once, but some exchanges return before reporting it."""
        for _ in range(5):
            if order.get("filled") and (order.get("average") or order.get("cost")):
                return order
            time.sleep(1)
            try:
                order = self.ex.fetch_order(order["id"], symbol)
            except Exception as e:  # noqa: BLE001
                log.warning("could not refresh order %s: %s", order.get("id"), e)
        return order

    def _parse(self, symbol: str, order: dict, side: str) -> Fill | None:
        filled = float(order.get("filled") or 0)
        if filled <= 0:
            log.error("%s %s order %s did not fill: %s", symbol, side, order.get("id"), order.get("status"))
            return None
        avg = order.get("average") or (float(order["cost"]) / filled if order.get("cost") else None)
        avg = float(avg)
        base, quote = symbol.split("/")
        fee_quote, fee_base = 0.0, 0.0
        fees = order.get("fees") or ([order["fee"]] if order.get("fee") else [])
        for f in fees:
            if not f or f.get("cost") is None:
                continue
            if f.get("currency") == quote:
                fee_quote += float(f["cost"])
            elif f.get("currency") == base:
                fee_base += float(f["cost"])
            # fees paid in other coins (e.g. BNB) are not counted here
        qty = filled - fee_base if side == "buy" else filled
        return Fill(qty, avg, fee_quote + fee_base * avg)

    def buy(self, symbol: str, qty: float, price: float) -> Fill | None:
        amount = self._amount(symbol, qty, price)
        if amount <= 0:
            return None
        order = self.ex.create_order(symbol, "market", "buy", amount)
        return self._parse(symbol, self._finish(symbol, order), "buy")

    def sell(self, symbol: str, qty: float, price: float) -> Fill | None:
        # never try to sell more than the account really holds (fees, dust, manual trades)
        qty = min(qty, self.free_coin(symbol))
        amount = self._amount(symbol, qty, price)
        if amount <= 0:
            return None
        order = self.ex.create_order(symbol, "market", "sell", amount)
        return self._parse(symbol, self._finish(symbol, order), "sell")
