# Crypto Trading Bot

A bot that spreads one account across several coins (BTC, ETH, SOL, BNB, XRP).
It buys a coin when an uptrend starts and sells when the trend ends or the stop-loss is hit.

It runs in four modes. Go through them **in this order**:

| Step | Mode | Money | Needs an account? |
|---|---|---|---|
| 1 | `backtest` | none, replays past prices | no |
| 2 | `paper` | simulated $10,000 on live prices | no |
| 3 | `demo` | fake money, real orders on the exchange **testnet** | free testnet keys |
| 4 | `live` | **real money** | real exchange keys (locked by default) |

> **Read this first.** No bot is guaranteed to make money, and most retail trading bots lose.
> Videos like "my bot made $22,979" show the wins, not the losses.
> Only ever trade money you can afford to lose completely.

---

## What the bot does

**Strategy (trend following, 4-hour candles):**
- **Buy** a coin when its 20-candle average crosses above its 50-candle average,
  the price is above its 200-candle average (long-term uptrend), and RSI is under 70 (not overbought).
- **Sell** when the 20 average drops back under the 50, or when the stop-loss is hit.
- **Stop-loss** starts 2 × ATR below the buy price and moves up as the price rises (trailing stop).
- Spot trading only: no leverage and no short selling, so you can never lose more than you put in.

**Safety rules:**
- Each trade risks at most **1%** of the account (position size is calculated from the stop-loss).
- One coin never uses more than **25%** of the account, with at most **3** coins held at once.
- Down **3%** in a day: no new trades until the next day (UTC).
- Down **15%** from the best point: **sells everything and stops** until you reset it.
- `capital_limit`: the bot uses at most this much money even if your account holds more (default **100 USDT**).
- Live mode stays locked until you unlock it in `.env` **and** type a confirmation.

All settings are in `config.yaml`.

## Backtest results (KuCoin data, as of Dec 2026)

Same 5 coins, $10,000 start, 0.1% fees and slippage included:

| Period | Bot | Buy & hold same coins | Max drawdown | Trades |
|---|---|---|---|---|
| Last 2 years, 4h candles | **+15.6%** | −62.1% | −12.4% | 91 |
| Last 1 year, 4h candles | **−1.8%** | −57.8% | −10.4% | 41 |
| Last 1 year, 1h candles | −15.0% (safety stop hit) | −57.5% | −15.0% | 184 |

How to read this: during a big crash the bot lost far less than simply holding the coins,
because it sits in cash about 80% of the time. But it only won about 1 trade in 4, and the
last year was roughly break-even. **This is not a money machine.** Prove it on demo first.

---

## Setup (Windows, Mac or Linux)

1. Install **Python 3.10 or newer** from https://www.python.org/downloads/
   (on Windows, tick **"Add Python to PATH"** during install).
2. Download this `crypto-bot` folder and open a terminal in it.
3. Install the libraries:
   ```
   pip install -r requirements.txt
   ```
4. Copy the settings file:
   - Mac/Linux: `cp .env.example .env`
   - Windows: `copy .env.example .env`

## Step 1: Backtest

```
python run.py backtest
python run.py backtest --days 730
```
It prints the profit, drawdown, win rate and a **ready-for-real-money checklist**.
Trades are saved to `logs/backtest_trades.csv`, and a full report with charts
(monthly returns, drawdowns, Sharpe ratio, bot vs. buy & hold) is saved to
`logs/backtest_report.html`. Open it in your browser. The report uses
[quantstats](https://github.com/ranaroussi/quantstats).
If Binance blocks your country, use other data: `python run.py backtest --exchange kucoin`

### Step 1b: Robustness check (is the profit real or luck?)

```
python run.py robustness
```
It re-runs the backtest with **double fees**, in **4 separate time periods**, and with
**12 nearby settings**. A strategy that only works in one of these is probably luck.
Result on 2 years of KuCoin data (Dec 2026): **4/4 checks passed**. Still profitable with double
costs (+8.3%), profitable in 3 of 4 half-years, beat buy & hold in all 4, and 11 of 12 nearby
settings were profitable. Run it again after changing anything in `config.yaml`.

## Step 2: Paper trading (no account)

```
python run.py paper
```
Leave it running. It checks prices every 30 seconds and decides once per 4-hour candle.
Stop it with **Ctrl+C**. Running it again picks up where it left off.

## Step 3: Demo on the Binance testnet (fake money, real orders)

1. Go to **https://testnet.binance.vision**, log in with GitHub and click **Generate HMAC_SHA256 Key**.
   The testnet gives you free fake USDT and coins.
2. Paste the key and secret into `.env`:
   ```
   DEMO_API_KEY=your_testnet_key
   DEMO_API_SECRET=your_testnet_secret
   ```
3. Check the connection, then start:
   ```
   python run.py check --mode demo
   python run.py demo
   ```
4. Check on it any time from a second terminal:
   ```
   python run.py status --mode demo      # open positions
   python run.py report --mode demo      # profit, win rate, checklist
   python run.py close-all --mode demo   # sell everything the bot holds
   ```

**Keep it running.** A 4h strategy makes only a few trades a week, so the bot has to run for
weeks. If your PC sleeps, the bot stops. A cheap cloud server (VPS, about $5/month) can run it 24/7.

Using **Binance Demo Trading** (demo.binance.com) keys instead? Set `demo_method: demo_trading` in `config.yaml`.
Using **Bybit**? Set `id: bybit` and use keys from testnet.bybit.com.

## Step 4: Real money (only when demo passes)

Go live **only** when all of these are true:
- [ ] Demo has run for at least **4–8 weeks**.
- [ ] `python run.py report --mode demo` shows **30+ closed trades**, profit after fees,
      and a profit factor of **1.3** or more.
- [ ] Demo results are close to the backtest (if they're much worse, find out why first).
- [ ] You understand every setting in `config.yaml`.

Then:
1. On your real exchange create an API key with **Spot trading only**.
   **Never enable withdrawals.** Restrict the key to your IP address if the exchange allows it.
2. Put it in `.env` as `LIVE_API_KEY` / `LIVE_API_SECRET` and set `LIVE_TRADING_CONFIRM=yes`.
3. Keep `capital_limit: 100` (or smaller) in `config.yaml` for the first month.
4. Run `python run.py check --mode live`, then `python run.py live` and type the confirmation.

Raise `capital_limit` slowly, and only if real results stay close to demo.

---

## Telegram alerts (optional)

Get a message on your phone for every buy and sell, a daily summary, connection
problems, and if the bot stops or halts.

1. In Telegram, search for **@BotFather** (blue tick), send `/newbot`, and pick a name.
   It replies with a **token** like `123456789:AAH...`.
2. Put it in `.env`: `TELEGRAM_BOT_TOKEN=123456789:AAH...`
3. Open your new bot in Telegram and press **START**.
4. Run `python run.py telegram`. It prints your chat ID. Put it in `.env` as `TELEGRAM_CHAT_ID=...`
5. Run `python run.py telegram` again. You should get a test message.

Then start the bot as usual (`python run.py demo`). Alerts look like this:
```
[DEMO] 🟢 BUY ETH/USDT
0.00812 @ 3,079.5000 (cost 25.01)
stop-loss 2,951.2000
equity 100.00
```
If Telegram is down or the token is wrong, the bot keeps trading and only logs a warning.
Keep the token secret: anyone with it can send messages as your bot.

## Run it on your phone (Android)

1. Install **Termux from F-Droid**: https://f-droid.org/packages/com.termux/
   (not the Play Store version, which is outdated).
2. In Termux:
   ```
   pkg update && pkg upgrade
   pkg install python git tmux nano python-numpy
   pip install pyyaml ccxt pandas
   git clone -b ccr-b9efd3cf-3o4pey https://github.com/TvxDark/true-scale.git
   cd true-scale/crypto-bot
   cp .env.example .env
   nano .env
   ```
   If `pandas` fails to install: `pkg install tur-repo` then `pkg install python-pandas`.
3. Start it in the background:
   ```
   termux-wake-lock
   tmux new -s bot
   python run.py demo
   ```
   Press **Ctrl+B** then **D** to leave it running. `tmux attach -t bot` brings it back.
4. Settings → Apps → Termux → Battery → **Unrestricted**. Keep the phone charging and on Wi-Fi.

**iPhone:** iOS can't keep the bot running, so rent a small Ubuntu cloud server (outside the
USA, because Binance blocks US servers) and connect to it with the **Termius** app.

## About the "20 GitHub repos for AI trading" lists

Lists like that go around on X. What each one means for this bot:

| Repo | Verdict |
|---|---|
| ranaroussi/quantstats | **Used**: makes the backtest HTML report |
| kernc/backtesting.py, ta-lib-python | Not needed: this bot has its own backtester and indicators, and the backtester runs the exact code that trades live |
| hyperliquid-dex/hyperliquid-python-sdk | Not needed: ccxt already supports Hyperliquid (`id: hyperliquid`). Its perpetual futures use leverage, so they're much riskier |
| roan-maverick/ai-trading-strategy-agents | **Idea used**: its "robustness gate" inspired `python run.py robustness` (cost stress, separate periods, nearby settings) |
| TauricResearch/TradingAgents, virattt/ai-hedge-fund, HKUDS/Vibe-Trading | LLM "research team" agents, mostly for stocks. They could be added as an optional AI veto before each buy, but each check costs API money and has no proven edge |
| google-research/timesfm, FinRL | Forecasting and reinforcement-learning research. Easy to overfit; experiment with them in backtest only |
| edgartools, ib_async, alphalens, dexter, FinRobot, QuantConnect MCP | Stock-market tools (SEC filings, Interactive Brokers, factor research); not for this crypto bot |

None of them can make a bot profitable by itself. The rules in "Step 4" still apply.

## Files

```
config.yaml        all settings (coins, strategy, risk limits)
.env               your API keys (never share or upload this file)
run.py             commands: backtest / robustness / paper / demo / live / telegram / check / status / report / close-all
bot/strategy.py    buy and sell rules
bot/engine.py      risk rules, position sizing, stop-losses (shared by every mode)
bot/brokers.py     simulated broker and real exchange orders
bot/runner.py      the 24/7 loop for paper / demo / live
bot/notify.py      Telegram alerts
bot/backtest.py    replays history through the same engine
tests/             safety tests:  python -m pytest -q
state/  logs/      created when the bot runs (positions, trades, logs)
```

**If the bot is halted** (15% drawdown), review `state/<mode>_trades.csv`, then delete
`state/<mode>_state.json` to reset it.
