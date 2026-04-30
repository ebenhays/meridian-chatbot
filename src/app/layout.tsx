import React from "react";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "ShopBot", description: "AI-powered shopping assistant" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
