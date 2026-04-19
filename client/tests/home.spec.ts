import { expect, test } from "@playwright/test";

test("homepage shows the current landing text", async ({ page }) => {
  await page.goto("http://localhost:3001/");

  await expect(page.getByText("hello world")).toBeVisible();

  await expect(page.getByText("i am tanmay")).toBeVisible();
});
