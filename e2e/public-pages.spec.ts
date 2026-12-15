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
  // Degraded empty states: with the backend unreachable the home sections
  // render their empty copy from loader data instead of suspending forever.
  await expect(page.getByText("No skills found.")).toBeVisible();
  await expect(page.getByText("No featured projects found.").first()).toBeVisible();
  await expect(page.getByText("No blog posts found.")).toBeVisible();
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
  // Degraded empty states from loader data (backend unreachable in e2e).
  await expect(page.getByText("No experience data found.")).toBeVisible();
  await expect(page.getByText("No education data found.")).toBeVisible();
});

test("projects page loads with structural markers", async ({ page }) => {
  await page.goto("/projects");

  await expect(page).toHaveURL(/\/projects\/?$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: /Projects/ })).toBeVisible();
  // Degraded empty state from loader data (backend unreachable in e2e).
  await expect(page.getByText("No projects found.")).toBeVisible();
});

test("blog page loads with structural markers", async ({ page }) => {
  await page.goto("/blog");

  // Blog index defaults the ?page=1 search param, so tolerate a query string.
  await expect(page).toHaveURL(/\/blog\/?(?:\?.*)?$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: /Blog/ })).toBeVisible();
  // Degraded empty state from loader data (backend unreachable in e2e).
  await expect(page.getByText("No posts found.")).toBeVisible();
});

test("resume page loads with structural markers", async ({ page }) => {
  await page.goto("/resume");

  await expect(page).toHaveURL(/\/resume\/?$/);
  await expect(page.getByRole("main")).toBeVisible();
  // The heading is the profile name when data is present and its "Full Name"
  // fallback otherwise, so either rendered text proves the page loaded.
  await expect(
    page.getByRole("heading", { level: 1, name: /Muhammad Ansyar Rafi Putra|Full Name/ })
  ).toBeVisible();
  // Section headings are structural markers, independent of live CMS data.
  await expect(
    page.getByRole("heading", { level: 2, name: "Certifications", exact: true })
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Skills", exact: true })).toBeVisible();
  // Degraded empty states from loader data (backend unreachable in e2e).
  await expect(page.getByText("No experience data found.")).toBeVisible();
  await expect(page.getByText("No education data found.")).toBeVisible();
  await expect(page.getByText("No certifications data found.")).toBeVisible();
  await expect(page.getByText("No skills found in this category.")).toBeVisible();
});
