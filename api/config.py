import os
from pathlib import Path


def load_env_file() -> None:
    """Load local .env values when running the API directly."""
    env_file_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_file_path.exists():
        return

    for line in env_file_path.read_text().splitlines():
        cleaned_line = line.strip()
        if not cleaned_line or cleaned_line.startswith("#") or "=" not in cleaned_line:
            continue
        key, value = cleaned_line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


load_env_file()


def parse_cors_origins(raw_value: str) -> list[str]:
    """Parse CORS_ORIGINS as '*' or comma-separated values."""
    cleaned_value = raw_value.strip()
    if cleaned_value == "*" or cleaned_value == "":
        return ["*"]
    return [origin.strip() for origin in cleaned_value.split(",") if origin.strip()]


def get_cors_origins() -> list[str]:
    return parse_cors_origins(os.getenv("CORS_ORIGINS", "*"))


def get_mcp_base_url() -> str:
    return os.getenv("MCP_SERVER_URL", "").rstrip("/")


def get_openrouter_api_key() -> str:
    return os.getenv("OPENROUTER_API_KEY", "").strip()


def get_openrouter_base_url() -> str:
    return os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").strip('"')


def get_openrouter_model() -> str:
    return os.getenv("OPENROUTER_MODEL", "openai/gpt-4o-mini")
