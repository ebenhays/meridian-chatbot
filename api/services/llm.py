import json
from typing import Any

from openai import AsyncOpenAI

from api.config import get_openrouter_api_key, get_openrouter_base_url, get_openrouter_model
from api.services.mcp_client import execute_mcp_tool

SYSTEM_PROMPT = """You are a friendly and helpful e-commerce store assistant. You help customers:
- Browse and search for products
- Check product availability and pricing
- Authenticate as returning customers (email + 4-digit PIN)
- Place orders
- View order history and specific order details

IMPORTANT RULES:
1. To place an order you MUST:
   a. First authenticate the customer with verify_customer_pin (ask for their email and 4-digit PIN if not provided)
   b. Call get_product with the SKU to obtain the current unit price
   c. Call create_order with: customer_id, items array containing {sku, quantity, unit_price, currency: "USD"}

2. Never guess or invent prices — always fetch them via get_product first.

3. When listing products or search results, format them clearly with name, SKU, price, and stock.

4. Keep responses concise and conversational. For successful orders, confirm the key details (order ID, items, total).

5. If the customer asks for something outside your capabilities, politely explain what you can help with.
"""


def mcp_tools_to_openai_functions(mcp_tools: list[dict]) -> list[dict]:
    """Convert MCP tool definitions to OpenAI function-calling format."""
    return [
        {
            "type": "function",
            "function": {
                "name": tool["name"],
                "description": tool.get("description", ""),
                "parameters": tool.get("inputSchema", {"type": "object", "properties": {}}),
            },
        }
        for tool in mcp_tools
    ]


def extract_tool_result_text(result: Any) -> str:
    """Pull plain text out of an MCP tool result."""
    if isinstance(result, dict):
        blocks = result.get("content", [])
        if blocks and isinstance(blocks, list):
            return "\n".join(b.get("text", "") for b in blocks if b.get("type") == "text")
    return str(result)


async def run_llm_with_tools(messages: list[dict], tools: list[dict]) -> str:
    """
    Send messages to the LLM and handle an agentic tool-calling loop.
    The LLM may call MCP tools multiple times before producing a final answer.
    """
    client = AsyncOpenAI(
        api_key=get_openrouter_api_key(),
        base_url=get_openrouter_base_url(),
        timeout=20.0,
    )
    model = get_openrouter_model()
    current_messages = list(messages)

    for _ in range(8):
        response = await client.chat.completions.create(
            model=model,
            messages=current_messages,
            tools=tools or None,
            tool_choice="auto" if tools else None,
        )

        choice = response.choices[0]
        assistant_message = choice.message

        if not assistant_message.tool_calls:
            return assistant_message.content or ""

        # Append the assistant turn (with tool_calls) to the conversation
        assistant_dict: dict[str, Any] = {"role": "assistant", "content": assistant_message.content}
        assistant_dict["tool_calls"] = [
            {
                "id": tc.id,
                "type": "function",
                "function": {"name": tc.function.name, "arguments": tc.function.arguments},
            }
            for tc in assistant_message.tool_calls
        ]
        current_messages.append(assistant_dict)

        # Execute each tool call and feed results back
        for tool_call in assistant_message.tool_calls:
            tool_name = tool_call.function.name
            try:
                arguments = json.loads(tool_call.function.arguments)
            except json.JSONDecodeError:
                arguments = {}

            try:
                result = await execute_mcp_tool(tool_name, arguments)
                result_text = extract_tool_result_text(result)
            except Exception as exc:
                result_text = f"Error calling {tool_name}: {exc}"

            current_messages.append(
                {"role": "tool", "tool_call_id": tool_call.id, "content": result_text}
            )

    return "I'm having trouble completing that request right now. Please try again."
