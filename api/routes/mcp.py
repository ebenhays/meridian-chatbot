from typing import Any

import httpx
from fastapi import APIRouter, HTTPException

from api.config import get_mcp_base_url
from api.models import ToolExecuteRequest, ToolExecuteResponse
from api.services.mcp_client import execute_mcp_tool, fetch_mcp_tools


router = APIRouter(prefix="/api/mcp", tags=["mcp"])


@router.get("/tools")
async def get_tools() -> dict[str, list[dict[str, Any]]]:
    """Return available MCP tools from the configured MCP server."""
    if not get_mcp_base_url():
        raise HTTPException(status_code=500, detail="MCP_SERVER_URL is not configured")
    try:
        tools = await fetch_mcp_tools()
        return {"tools": tools}
    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=502, detail=f"MCP tools request failed: {error}"
        ) from error


@router.post("/tools/execute", response_model=ToolExecuteResponse)
async def run_tool(payload: ToolExecuteRequest) -> ToolExecuteResponse:
    """Execute a remote MCP tool and return the result."""
    if not get_mcp_base_url():
        raise HTTPException(status_code=500, detail="MCP_SERVER_URL is not configured")
    try:
        result = await execute_mcp_tool(payload.tool_name, payload.arguments)
        return ToolExecuteResponse(result=result)
    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=502, detail=f"MCP execute request failed: {error}"
        ) from error
