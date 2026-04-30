import { expect, test } from "@playwright/test";


test("chat page loads", async ({ page }) => {
  await page.goto("http://localhost:3000");
  await expect(page.getByText("MCP Chat")).toBeVisible();
});

