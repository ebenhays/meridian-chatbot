from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.config import get_cors_origins
from api.routes.chat import router as chat_router
from api.routes.health import router as health_router
from api.routes.mcp import router as mcp_router


def create_app() -> FastAPI:
    """Build the FastAPI app with middleware and routes."""
    app = FastAPI(title="MCP Chat Backend")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_cors_origins(),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(health_router)
    app.include_router(mcp_router)
    app.include_router(chat_router)
    return app


app = create_app()
