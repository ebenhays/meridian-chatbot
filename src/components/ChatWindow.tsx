"use client";

import React, { useState, useRef, useEffect } from "react";
import { appRoutes } from "../app/utils/routes";
import type { ChatMessage, ChatResponse } from "../lib/types";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";

const SUGGESTIONS = [
  { label: "🛍️ Browse all products", text: "Show me all available products" },
  { label: "💻 Shop computers", text: "List all computers" },
  { label: "🖥️ Shop monitors", text: "List all monitors" },
  { label: "🔍 Search products", text: "Search for wireless keyboard" },
  { label: "📋 View all orders", text: "Show all orders" },
  { label: "🔐 Sign in", text: "I am a returning customer" },
];

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  async function sendMessage(text: string): Promise<ChatResponse> {
    const response = await fetch(appRoutes.chatMessages, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history: messages }),
    });
    if (!response.ok) throw new Error("Request failed");

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let answer = "";
    let toolResult: ChatResponse["tool_result"] = null;
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
        try {
          const data = JSON.parse(line.slice(6)) as Partial<ChatResponse & { status: string }>;
          if (data.answer !== undefined) {
            answer = data.answer;
            toolResult = data.tool_result ?? null;
          }
        } catch {
          // ignore malformed SSE lines
        }
      }
    }

    if (!answer) throw new Error("No answer received");
    return { answer, tool_result: toolResult };
  }

  async function handleSend(text: string) {
    setError("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setIsTyping(true);
    try {
      const response = await sendMessage(text);
      setMessages((prev) => [...prev, { role: "assistant", content: response.answer }]);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsTyping(false);
    }
  }

  const isEmpty = messages.length === 0;

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.avatarWrap}>
            <div style={styles.avatar}>🤖</div>
            <div style={styles.onlineDot} />
          </div>
          <div>
            <div style={styles.botName}>ShopBot</div>
            <div style={styles.botStatus}>Online · AI Shopping Assistant</div>
          </div>
        </div>

        {/* Messages area */}
        <div style={styles.messagesArea}>
          {isEmpty && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>🛍️</div>
              <div style={styles.emptyTitle}>How can I help you today?</div>
              <div style={styles.emptySubtitle}>
                Browse products, check stock, view orders, or sign in to place an order.
                I&apos;ll ask you for anything I need along the way.
              </div>
            </div>
          )}
          {!isEmpty && <MessageList messages={messages} />}
          {isTyping && <TypingIndicator />}
          {error && <div style={styles.errorBanner}>{error}</div>}
          <div ref={bottomRef} />
        </div>

        {/* Persistent suggestion chips */}
        <div style={styles.chipsBar}>
          {SUGGESTIONS.map((s) => (
            <button
              key={s.text}
              style={styles.chip}
              disabled={isTyping}
              onClick={() => handleSend(s.text)}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "#dbeafe";
                (e.currentTarget as HTMLButtonElement).style.borderColor = "#93c5fd";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "#f0f4ff";
                (e.currentTarget as HTMLButtonElement).style.borderColor = "#dde3f0";
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Input */}
        <div style={styles.inputArea}>
          <MessageInput onSend={handleSend} disabled={isTyping} />
        </div>
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0 8px" }}>
      <div style={dotWrapStyle}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ ...dotStyle, animationDelay: `${i * 0.18}s` }} />
        ))}
      </div>
    </div>
  );
}

const dotWrapStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 4,
  background: "#f1f5f9",
  borderRadius: 16,
  padding: "10px 16px",
};

const dotStyle: React.CSSProperties = {
  display: "inline-block",
  width: 7,
  height: 7,
  borderRadius: "50%",
  background: "#94a3b8",
  animation: "bounce 1.2s infinite ease-in-out",
};

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 50%, #0f172a 100%)",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 760,
    height: "92vh",
    maxHeight: 860,
    display: "flex",
    flexDirection: "column",
    borderRadius: 20,
    overflow: "hidden",
    boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
    background: "#ffffff",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "16px 24px",
    background: "linear-gradient(90deg, #0f172a 0%, #1e40af 100%)",
    flexShrink: 0,
  },
  avatarWrap: { position: "relative", flexShrink: 0 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: "50%",
    background: "#1d4ed8",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 22,
    border: "2px solid rgba(255,255,255,0.2)",
  },
  onlineDot: {
    position: "absolute",
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: "50%",
    background: "#22c55e",
    border: "2px solid #0f172a",
  },
  botName: {
    color: "#ffffff",
    fontWeight: 700,
    fontSize: 16,
    letterSpacing: 0.2,
  },
  botStatus: {
    color: "#93c5fd",
    fontSize: 12,
    marginTop: 1,
  },
  messagesArea: {
    flex: 1,
    overflowY: "auto",
    padding: "24px 20px 8px",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    background: "#f8fafc",
  },
  emptyState: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
    padding: "32px 16px",
    gap: 12,
  },
  emptyIcon: { fontSize: 52, lineHeight: 1 },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 700,
    color: "#0f172a",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#64748b",
    maxWidth: 420,
    lineHeight: 1.6,
  },
  chipsBar: {
    display: "flex",
    flexWrap: "nowrap",
    overflowX: "auto",
    gap: 8,
    padding: "10px 16px",
    background: "#ffffff",
    borderTop: "1px solid #e2e8f0",
    flexShrink: 0,
    scrollbarWidth: "none",
  },
  chip: {
    flexShrink: 0,
    padding: "7px 14px",
    borderRadius: 99,
    border: "1.5px solid #dde3f0",
    background: "#f0f4ff",
    color: "#1e40af",
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer",
    whiteSpace: "nowrap",
    transition: "background 0.15s, border-color 0.15s",
    outline: "none",
    fontFamily: "inherit",
  },
  inputArea: {
    padding: "10px 16px 14px",
    background: "#ffffff",
    flexShrink: 0,
  },
  errorBanner: {
    background: "#fef2f2",
    color: "#dc2626",
    border: "1px solid #fecaca",
    borderRadius: 10,
    padding: "10px 14px",
    fontSize: 13,
    textAlign: "center",
    marginTop: 4,
  },
};
