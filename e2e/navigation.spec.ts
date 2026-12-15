import { expect, test } from "@playwright/test";

test("header navigation reaches Projects, Resume and Blog", async ({ page }) => {
  await page.goto("/");

  const header = page.locator("header");

  await header.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/?$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: /Projects/ })).toBeVisible();

  await header.getByRole("link", { name: /ansyar\.dev/i }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { level: 1, name: /Muhammad Ansyar Rafi Putra/ })
  ).toBeVisible();

  await header.getByRole("link", { name: "Blog", exact: true }).click();
  // Blog index defaults the ?page=1 search param, so tolerate a query string.
  await expect(page).toHaveURL(/\/blog\/?(?:\?.*)?$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: /Blog/ })).toBeVisible();

  // Resume sits between About and Skills in the shared NAV_DESTINATIONS row.
  await header.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(page).toHaveURL(/\/resume\/?$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: /Muhammad Ansyar Rafi Putra|Full Name/ })
  ).toBeVisible();
});
