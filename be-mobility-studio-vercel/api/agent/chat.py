"""Vercel Python Function: POST /api/agent/chat"""

from __future__ import annotations

import json
import sys
import threading
from http.server import BaseHTTPRequestHandler
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

_AGENT_LOCK = threading.Lock()
_AGENT = None


def get_or_init_agent():
    global _AGENT
    if _AGENT is None:
        with _AGENT_LOCK:
            if _AGENT is None:
                from src.agent.dispatch_agent import get_agent

                _AGENT = get_agent()
    return _AGENT


class handler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self) -> None:
        try:
            length = int(self.headers.get("Content-Length", "0"))
            body = self.rfile.read(length) if length > 0 else b"{}"
            req_data = json.loads(body.decode("utf-8"))
            question = str(req_data.get("question", "")).strip()
            use_llm = bool(req_data.get("use_llm", True))
            if not question:
                self._send_json(400, {"status": "ERROR", "answer": "Vui lòng nhập câu hỏi vận hành."})
                return
            agent = get_or_init_agent()
            res = agent.ask(question, use_llm=use_llm)
            self._send_json(200, res)
        except Exception as exc:
            self._send_json(500, {"status": "ERROR", "answer": f"Lỗi xử lý AI Agent: {exc}"})
