export type SharedChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type SharedChatRequest = {
  message: string;
  history?: SharedChatMessage[];
  tool_name?: string;
  tool_arguments?: Record<string, unknown>;
};

export type SharedChatResponse = {
  answer: string;
  tool_result?: Record<string, unknown> | null;
};

