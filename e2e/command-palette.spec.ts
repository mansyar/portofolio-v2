import { expect, test, type Page } from "@playwright/test";

// The keydown listener attaches after hydration, so a single early press can
// be lost. Re-press until the dialog is visible: the visibility check runs
// before every press, so an already-open dialog (which a second press would
// toggle closed) is never pressed again.
async function openCommandPalette(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect
    .poll(
      async () => {
        if (await dialog.isVisible()) {
          return true;
        }
        await page.keyboard.press("Control+k");
        return dialog.isVisible();
      },
      { timeout: 10_000 }
    )
    .toBe(true);
  return dialog;
}

test("command palette keyboard flow filters, navigates, and closes", async ({ page }) => {
  await page.goto("/");

  const dialog = await openCommandPalette(page);
  await expect(dialog).toBeVisible();

  const search = dialog.getByRole("combobox", { name: /Search pages, projects, posts/ });
  await expect(search).toBeFocused();
  // "about" matches only the About static page entry among pages, and pages
  // group first, so About is deterministically the active (first) entry.
  await search.fill("about");
  await expect(dialog.getByRole("option", { name: /About/ })).toBeVisible();

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/about\/?$/);
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("main")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: /Muhammad Ansyar Rafi Putra|Full Name/ })
  ).toBeVisible();

  const reopenedDialog = await openCommandPalette(page);
  await page.keyboard.press("Escape");
  await expect(reopenedDialog).toBeHidden();
});
