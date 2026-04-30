import { describe, expect, it } from "vitest";

import type { SharedChatRequest } from "../chat";


describe("shared contracts", () => {
  it("accepts message in chat request", () => {
    const request: SharedChatRequest = { message: "hello" };
    expect(request.message).toBe("hello");
  });
});

