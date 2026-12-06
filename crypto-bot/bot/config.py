"""Load config.yaml and the .env file (no extra dependency needed)."""
from __future__ import annotations

import os
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent


def load_env(path: Path | None = None) -> None:
    """Read KEY=VALUE lines from .env into os.environ (existing vars win)."""
    path = path or ROOT / ".env"
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def load_config(path: str | Path | None = None) -> dict:
    path = Path(path) if path else ROOT / "config.yaml"
    with open(path) as f:
        cfg = yaml.safe_load(f)
    _validate(cfg)
    return cfg


def _validate(cfg: dict) -> None:
    s, r = cfg["strategy"], cfg["risk"]
    if not s["fast_ema"] < s["slow_ema"]:
        raise ValueError("strategy.fast_ema must be smaller than strategy.slow_ema")
    if not 0 < r["risk_per_trade"] <= 0.05:
        raise ValueError("risk.risk_per_trade must be between 0 and 0.05 (5%)")
    if not 0 < r["max_position_pct"] <= 1:
        raise ValueError("risk.max_position_pct must be between 0 and 1")
    if not cfg.get("symbols"):
        raise ValueError("config needs at least one symbol")
    for sym in cfg["symbols"]:
        if not sym.endswith("/" + cfg["quote"]):
            raise ValueError(f"{sym} is not priced in the quote coin {cfg['quote']}")
