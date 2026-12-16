"""Vercel Python Entrypoint (FastAPI) for Be Mobility Studio AI Agent (BG7)."""

from __future__ import annotations

import sys
import threading
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

ROOT_DIR = Path(__file__).resolve().parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

app = FastAPI(title="Be Mobility Studio API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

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


@app.get("/", include_in_schema=False)
async def root_redirect():
    return RedirectResponse(url="/index.html", status_code=307)


@app.get("/favicon.ico", include_in_schema=False)
async def favicon_redirect():
    return RedirectResponse(url="/images/be-mascot.jpg", status_code=307)


@app.get("/api/agent/health")
async def agent_health() -> dict[str, Any]:
    return {
        "status": "ok",
        "platform": "vercel-python-fastapi",
        "service": "Be Group Mobility AI Dispatch Agent (BG7)",
        "tools": [
            "query_metrics",
            "compare_segments",
            "get_forecast_and_dispatch",
            "explain_high_cancellation",
        ],
        "guardrails": "active",
    }


@app.post("/api/agent/chat")
async def agent_chat(request: Request) -> JSONResponse:
    try:
        req_data = await request.json()
        question = str(req_data.get("question", "")).strip()
        use_llm = bool(req_data.get("use_llm", True))
        if not question:
            return JSONResponse(
                status_code=400,
                content={"status": "ERROR", "answer": "Vui lòng nhập câu hỏi vận hành."},
            )
        agent = get_or_init_agent()
        res = agent.ask(question, use_llm=use_llm)
        return JSONResponse(status_code=200, content=res, headers={"Cache-Control": "no-store"})
    except Exception as exc:
        return JSONResponse(
            status_code=500,
            content={"status": "ERROR", "answer": f"Lỗi xử lý AI Agent: {exc}"},
        )
