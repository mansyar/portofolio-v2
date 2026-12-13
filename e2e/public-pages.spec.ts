import { expect, test } from "@playwright/test";

test("home page loads with structural markers", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: /Muhammad Ansyar Rafi Putra/ })
  ).toBeVisible();
  await expect(
    page.locator("header").getByRole("link", { name: "Projects", exact: true })
  ).toBeVisible();
});

test("about page loads with structural markers", async ({ page }) => {
  await page.goto("/about");

  await expect(page).toHaveURL(/\/about\/?$/);
  await expect(page.getByRole("main")).toBeVisible();
  // The heading is the profile name when data is present and its "Full Name"
  // fallback otherwise, so either rendered text proves the page loaded.
  await expect(
    page.getByRole("heading", { level: 1, name: /Muhammad Ansyar Rafi Putra|Full Name/ })
  ).toBeVisible();
});

test("projects page loads with structural markers", async ({ page }) => {
  await page.goto("/projects");

  await expect(page).toHaveURL(/\/projects\/?$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: /Projects/ })).toBeVisible();
});

test("blog page loads with structural markers", async ({ page }) => {
  await page.goto("/blog");

  // Blog index defaults the ?page=1 search param, so tolerate a query string.
  await expect(page).toHaveURL(/\/blog\/?(?:\?.*)?$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: /Blog/ })).toBeVisible();
});
