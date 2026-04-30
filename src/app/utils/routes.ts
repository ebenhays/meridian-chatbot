const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/$/, "");

function withApiBase(path: string): string {
  return apiBaseUrl ? `${apiBaseUrl}${path}` : path;
}

export const appRoutes = {
  chatMessages: withApiBase("/api/chat/messages"),
  mcpTools: withApiBase("/api/mcp/tools"),
  mcpToolsExecute: withApiBase("/api/mcp/tools/execute")
} as const;

