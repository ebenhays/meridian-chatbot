import time
from typing import Any

import httpx
from tenacity import (
    retry,
    retry_if_exception,
    stop_after_attempt,
    wait_exponential_jitter,
)

from api.config import get_mcp_base_url

_tools_cache: list[dict[str, Any]] = []
_tools_cache_ts: float = 0.0
_TOOLS_TTL = 300  # seconds


def should_retry_error(error: BaseException) -> bool:
    if isinstance(error, (httpx.TimeoutException, httpx.ConnectError, httpx.ReadError)):
        return True
    if isinstance(error, httpx.HTTPStatusError):
        status_code = error.response.status_code if error.response else 0
        return status_code == 429 or status_code >= 500
    return False


def get_headers() -> dict[str, str]:
    return {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
    }


def jsonrpc_request(method: str, params: dict[str, Any]) -> dict[str, Any]:
    return {"jsonrpc": "2.0", "id": "1", "method": method, "params": params}


@retry(
    stop=stop_after_attempt(2),
    wait=wait_exponential_jitter(initial=0.3, max=1),
    retry=retry_if_exception(should_retry_error),
    reraise=True,
)
async def _fetch_mcp_tools_remote() -> list[dict[str, Any]]:
    async with httpx.AsyncClient(timeout=8) as client:
        response = await client.post(
            get_mcp_base_url(),
            headers=get_headers(),
            json=jsonrpc_request("tools/list", {}),
        )
        response.raise_for_status()
        payload = response.json()
        result = payload.get("result", {})
        return result.get("tools", [])


async def fetch_mcp_tools() -> list[dict[str, Any]]:
    """Fetch available tools from the MCP server, with a 5-minute in-memory cache."""
    global _tools_cache, _tools_cache_ts
    now = time.monotonic()
    if _tools_cache and (now - _tools_cache_ts) < _TOOLS_TTL:
        return _tools_cache
    tools = await _fetch_mcp_tools_remote()
    _tools_cache = tools
    _tools_cache_ts = now
    return tools


@retry(
    stop=stop_after_attempt(2),
    wait=wait_exponential_jitter(initial=0.3, max=1),
    retry=retry_if_exception(should_retry_error),
    reraise=True,
)
async def execute_mcp_tool(tool_name: str, arguments: dict[str, Any]) -> Any:
    """Call a tool on the MCP server via JSON-RPC."""
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.post(
            get_mcp_base_url(),
            headers=get_headers(),
            json=jsonrpc_request(
                "tools/call", {"name": tool_name, "arguments": arguments}
            ),
        )
        response.raise_for_status()
        payload = response.json()
        return payload.get("result")
