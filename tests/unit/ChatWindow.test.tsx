import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ChatWindow from "../../src/components/ChatWindow";


describe("ChatWindow", () => {
  it("renders chat title", () => {
    render(<ChatWindow />);
    expect(screen.getByText("MCP Chat")).toBeDefined();
  });
});

