import { expect, test } from "@playwright/test";

test("home page loads with structural markers", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: /Muhammad Ansyar Rafi Putra/ })
  ).toBeVisible();
  await expect(
    page.locator("header").getByRole("link", { name: "Projects", exact: true })
  ).toBeVisible();
});
