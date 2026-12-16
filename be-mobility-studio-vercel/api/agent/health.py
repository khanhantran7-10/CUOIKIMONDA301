"""Vercel Python Function: GET /api/agent/health"""

from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler


class handler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        self._send_json(
            200,
            {
                "status": "ok",
                "platform": "vercel-python",
                "service": "Be Group Mobility AI Dispatch Agent (BG7)",
                "tools": [
                    "query_metrics",
                    "compare_segments",
                    "get_forecast_and_dispatch",
                    "explain_high_cancellation",
                ],
                "guardrails": "active",
            },
        )
