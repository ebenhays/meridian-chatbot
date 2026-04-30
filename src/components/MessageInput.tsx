"use client";

import React, { FormEvent, useState, useRef, useEffect } from "react";

const MAX_CHARS = 1000;

type Props = {
  onSend: (text: string) => Promise<void>;
  disabled?: boolean;
};

export default function MessageInput({ onSend, disabled = false }: Props) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [text]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled || trimmed.length > MAX_CHARS) return;
    setText("");
    await onSend(trimmed);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as FormEvent);
    }
  }

  const charCount = text.length;
  const isOverLimit = charCount > MAX_CHARS;
  const isNearLimit = charCount >= MAX_CHARS * 0.9;
  const canSend = text.trim().length > 0 && !disabled && !isOverLimit;

  return (
    <div>
      <form onSubmit={handleSubmit} style={{ ...styles.form, ...(isOverLimit ? styles.formError : {}) }}>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about products, orders, or your account…"
          disabled={disabled}
          rows={1}
          style={styles.textarea}
          aria-label="message-input"
          maxLength={MAX_CHARS + 50}
        />
        <button
          type="submit"
          disabled={!canSend}
          style={{ ...styles.sendBtn, ...(canSend ? styles.sendBtnActive : styles.sendBtnDisabled) }}
          aria-label="Send message"
        >
          <SendIcon />
        </button>
      </form>
      {isNearLimit && (
        <div style={{ ...styles.charCounter, ...(isOverLimit ? styles.charCounterOver : styles.charCounterWarn) }}>
          {isOverLimit
            ? `${charCount - MAX_CHARS} characters over limit`
            : `${MAX_CHARS - charCount} characters remaining`}
        </div>
      )}
    </div>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

const styles: Record<string, React.CSSProperties> = {
  form: {
    display: "flex",
    alignItems: "flex-end",
    gap: 10,
    background: "#f8fafc",
    border: "1.5px solid #e2e8f0",
    borderRadius: 14,
    padding: "8px 8px 8px 16px",
    transition: "border-color 0.15s, box-shadow 0.15s",
  },
  formError: {
    borderColor: "#fca5a5",
    background: "#fff5f5",
  },
  charCounter: {
    fontSize: 11,
    textAlign: "right" as const,
    paddingTop: 4,
    paddingRight: 4,
  },
  charCounterWarn: {
    color: "#d97706",
  },
  charCounterOver: {
    color: "#dc2626",
    fontWeight: 600,
  },
  textarea: {
    flex: 1,
    resize: "none",
    border: "none",
    outline: "none",
    background: "transparent",
    fontFamily: "inherit",
    fontSize: 14,
    color: "#1e293b",
    lineHeight: 1.55,
    maxHeight: 120,
    overflowY: "auto",
    padding: 0,
  },
  sendBtn: {
    flexShrink: 0,
    width: 38,
    height: 38,
    borderRadius: 10,
    border: "none",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.15s, transform 0.1s",
  },
  sendBtnActive: {
    background: "#2563eb",
    color: "#ffffff",
  },
  sendBtnDisabled: {
    background: "#e2e8f0",
    color: "#94a3b8",
    cursor: "not-allowed",
  },
};
