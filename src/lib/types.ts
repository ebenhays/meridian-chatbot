export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ChatRequest = {
  message: string;
  history?: ChatMessage[];
  tool_name?: string;
  tool_arguments?: Record<string, unknown>;
};

export type ChatResponse = {
  answer: string;
  tool_result?: Record<string, unknown> | null;
};

