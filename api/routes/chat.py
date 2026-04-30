import json

import httpx
from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from api.config import get_mcp_base_url
from api.models import ChatRequest, ChatResponse
from api.services.guardrails import sanitize_history, sanitize_message
from api.services.llm import (
    SYSTEM_PROMPT,
    extract_tool_result_text,
    mcp_tools_to_openai_functions,
    run_llm_with_tools,
)
from api.services.mcp_client import execute_mcp_tool, fetch_mcp_tools

router = APIRouter(prefix="/api/chat", tags=["chat"])


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload)}\n\n"


@router.post("/messages")
async def create_chat_message(payload: ChatRequest) -> StreamingResponse:
    """Route a chat message through the LLM with MCP tool-calling support."""

    async def stream():
        # Heartbeat: sent immediately so the browser connection stays alive
        yield _sse({"status": "thinking"})

        if not get_mcp_base_url():
            yield _sse({"answer": "MCP server is not configured. Set MCP_SERVER_URL.", "tool_result": None})
            yield "data: [DONE]\n\n"
            return

        msg_check = sanitize_message(payload.message)
        if not msg_check.safe:
            yield _sse({"answer": _rejection_reply(msg_check.rejection_reason), "tool_result": None})
            yield "data: [DONE]\n\n"
            return

        safe_history = sanitize_history(payload.history)

        if payload.tool_name:
            try:
                result = await execute_mcp_tool(payload.tool_name, payload.tool_arguments)
                yield _sse({"answer": extract_tool_result_text(result), "tool_result": result})
            except httpx.HTTPError as exc:
                yield _sse({"answer": "Could not reach the MCP server.", "tool_result": {"error": str(exc)}})
            yield "data: [DONE]\n\n"
            return

        try:
            mcp_tools = await fetch_mcp_tools()
            openai_tools = mcp_tools_to_openai_functions(mcp_tools)
        except Exception:
            openai_tools = []

        messages: list[dict] = [{"role": "system", "content": SYSTEM_PROMPT}]
        for msg in safe_history:
            messages.append({"role": msg.role, "content": msg.content})
        messages.append({"role": "user", "content": msg_check.sanitized})

        try:
            answer = await run_llm_with_tools(messages, openai_tools)
        except Exception as exc:
            yield _sse({"answer": f"I encountered an error: {exc}", "tool_result": None})
            yield "data: [DONE]\n\n"
            return

        yield _sse({"answer": answer, "tool_result": None})
        yield "data: [DONE]\n\n"

    return StreamingResponse(stream(), media_type="text/event-stream")


def _rejection_reply(reason: str) -> str:
    if "exceeds" in reason:
        return "Your message is too long (max 1,000 characters). Please shorten it and try again."
    if "injection" in reason.lower():
        return "I can't process that message. Please ask me something about products, orders, or your account."
    return "I couldn't process your message. Please try rephrasing it."
