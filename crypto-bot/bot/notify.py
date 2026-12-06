"""Telegram alerts. Optional: set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in .env.

Messages are sent from a background thread, so a slow or broken Telegram
connection never delays or crashes trading.
"""
from __future__ import annotations

import logging
import os
import queue
import threading

import requests

log = logging.getLogger("bot")
API = "https://api.telegram.org/bot{token}/{method}"


class Telegram:
    def __init__(self, token: str | None = None, chat_id: str | None = None, tag: str = ""):
        self.token = token if token is not None else os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
        self.chat_id = chat_id if chat_id is not None else os.environ.get("TELEGRAM_CHAT_ID", "").strip()
        self.tag = tag
        self.enabled = bool(self.token and self.chat_id)
        self._q: queue.Queue[str | None] = queue.Queue()
        self._thread: threading.Thread | None = None

    def send(self, text: str) -> None:
        """Queue a message; returns immediately."""
        if not self.enabled:
            return
        if self._thread is None:
            self._thread = threading.Thread(target=self._worker, daemon=True)
            self._thread.start()
        self._q.put(f"[{self.tag}] {text}" if self.tag else text)

    def send_now(self, text: str) -> tuple[bool, str]:
        """Send and wait for the answer (used by the test command)."""
        return self._post(f"[{self.tag}] {text}" if self.tag else text)

    def close(self, timeout: float = 10) -> None:
        """Wait (briefly) for queued messages before the program exits."""
        if self._thread:
            self._q.put(None)
            self._thread.join(timeout)

    def _worker(self) -> None:
        while True:
            text = self._q.get()
            if text is None:
                return
            ok, err = self._post(text)
            if not ok:
                ok, err = self._post(text)        # one retry
            if not ok:
                log.warning("Telegram message failed: %s", err)

    def _post(self, text: str) -> tuple[bool, str]:
        try:
            r = requests.post(API.format(token=self.token, method="sendMessage"),
                              json={"chat_id": self.chat_id, "text": text[:4000],
                                    "disable_web_page_preview": True}, timeout=15)
            if r.ok:
                return True, ""
            return False, f"HTTP {r.status_code}: {r.json().get('description', r.text)[:200]}"
        except Exception as e:  # noqa: BLE001
            return False, str(e)[:200]


def find_chat_ids(token: str) -> list[tuple[str, str]]:
    """Chats that recently messaged the bot: [(chat_id, name)]."""
    r = requests.get(API.format(token=token, method="getUpdates"), timeout=15)
    r.raise_for_status()
    found = {}
    for upd in r.json().get("result", []):
        msg = upd.get("message") or upd.get("channel_post") or {}
        chat = msg.get("chat") or {}
        if "id" in chat:
            found[str(chat["id"])] = chat.get("first_name") or chat.get("title") or chat.get("username") or ""
    return list(found.items())
