import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "../lib/types";

type Props = { messages: ChatMessage[] };

export default function MessageList({ messages }: Props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {messages.map((msg, i) => (
        <MessageBubble key={i} message={msg} />
      ))}
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div
      style={{
        display: "flex",
        flexDirection: isUser ? "row-reverse" : "row",
        alignItems: "flex-end",
        gap: 8,
        animation: "fadeSlideUp 0.2s ease-out",
      }}
    >
      <div style={isUser ? userAvatar : botAvatar}>
        {isUser ? "👤" : "🤖"}
      </div>

      <div style={{ maxWidth: "72%", display: "flex", flexDirection: "column", alignItems: isUser ? "flex-end" : "flex-start", gap: 2 }}>
        <div style={isUser ? userBubble : botBubble}>
          {isUser ? (
            message.content
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p: ({ children }) => <p style={mdStyles.p}>{children}</p>,
                ul: ({ children }) => <ul style={mdStyles.ul}>{children}</ul>,
                ol: ({ children }) => <ol style={mdStyles.ol}>{children}</ol>,
                li: ({ children }) => <li style={mdStyles.li}>{children}</li>,
                strong: ({ children }) => <strong style={mdStyles.strong}>{children}</strong>,
                em: ({ children }) => <em style={mdStyles.em}>{children}</em>,
                code: ({ children }) => <code style={mdStyles.inlineCode}>{children}</code>,
                pre: ({ children }) => <pre style={mdStyles.pre}>{children}</pre>,
                h1: ({ children }) => <h1 style={mdStyles.h}>{children}</h1>,
                h2: ({ children }) => <h2 style={mdStyles.h}>{children}</h2>,
                h3: ({ children }) => <h3 style={mdStyles.h3}>{children}</h3>,
                a: ({ href, children }) => (
                  <a href={href} style={mdStyles.a} target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                ),
                hr: () => <hr style={mdStyles.hr} />,
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>
        <span style={timestampStyle}>{timeLabel()}</span>
      </div>
    </div>
  );
}

function timeLabel() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const baseAvatar: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: 14,
  flexShrink: 0,
};

const botAvatar: React.CSSProperties = {
  ...baseAvatar,
  background: "#dbeafe",
};

const userAvatar: React.CSSProperties = {
  ...baseAvatar,
  background: "#e0e7ff",
};

const baseBubble: React.CSSProperties = {
  padding: "10px 15px",
  borderRadius: 16,
  fontSize: 14,
  lineHeight: 1.55,
  wordBreak: "break-word",
};

const botBubble: React.CSSProperties = {
  ...baseBubble,
  background: "#ffffff",
  color: "#1e293b",
  borderBottomLeftRadius: 4,
  boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
};

const userBubble: React.CSSProperties = {
  ...baseBubble,
  background: "linear-gradient(135deg, #1d4ed8, #2563eb)",
  color: "#ffffff",
  borderBottomRightRadius: 4,
  whiteSpace: "pre-wrap",
};

const timestampStyle: React.CSSProperties = {
  fontSize: 11,
  color: "#94a3b8",
  padding: "0 4px",
};

const mdStyles = {
  p: {
    margin: "0 0 6px",
    lineHeight: 1.6,
  } as React.CSSProperties,
  ul: {
    margin: "4px 0 6px",
    paddingLeft: 20,
  } as React.CSSProperties,
  ol: {
    margin: "4px 0 6px",
    paddingLeft: 20,
  } as React.CSSProperties,
  li: {
    margin: "2px 0",
    lineHeight: 1.5,
  } as React.CSSProperties,
  strong: {
    fontWeight: 600,
    color: "#0f172a",
  } as React.CSSProperties,
  em: {
    fontStyle: "italic",
  } as React.CSSProperties,
  inlineCode: {
    background: "#f1f5f9",
    color: "#0f172a",
    borderRadius: 4,
    padding: "1px 5px",
    fontSize: 13,
    fontFamily: "ui-monospace, monospace",
  } as React.CSSProperties,
  pre: {
    background: "#f1f5f9",
    borderRadius: 8,
    padding: "10px 14px",
    overflowX: "auto" as const,
    fontSize: 13,
    fontFamily: "ui-monospace, monospace",
    margin: "6px 0",
  } as React.CSSProperties,
  h: {
    fontSize: 15,
    fontWeight: 700,
    color: "#0f172a",
    margin: "8px 0 4px",
  } as React.CSSProperties,
  h3: {
    fontSize: 14,
    fontWeight: 600,
    color: "#1e293b",
    margin: "6px 0 2px",
  } as React.CSSProperties,
  a: {
    color: "#2563eb",
    textDecoration: "underline",
  } as React.CSSProperties,
  hr: {
    border: "none",
    borderTop: "1px solid #e2e8f0",
    margin: "8px 0",
  } as React.CSSProperties,
};
