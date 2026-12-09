import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[name="email"]').fill(process.env.TEST_USER_EMAIL || "ananya@technova.in");
  await page.locator('input[name="password"]').fill(process.env.TEST_USER_PASSWORD || "Welcome@123");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => !url.pathname.includes("/login"));
});

test("attendance filters, export and responsive records remain usable", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/attendance");
  await expect(page.getByRole("heading", { name: /Attendance Dashboard/ })).toBeVisible();
  await expect(page.locator(".attendance-stats > button")).toHaveCount(5);
  const search = page.getByLabel("Search employee", { exact: true });
  await search.fill("Ananya");
  await expect.poll(() => page.locator(".attendance-records tbody").innerText()).toContain("Ananya");
  await page.getByRole("button", { name: "Clear Filters", exact: true }).click();
  await expect(search).toHaveValue("");
  await page.getByRole("button", { name: "Export Report", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Export/ }).last()).toBeVisible();
  await page.keyboard.press("Escape");
  // Reload to dismiss legacy dialogs without submitting or changing records.
  await page.reload();
  await expect(page.locator(".attendance-records")).toBeVisible();
  await page.screenshot({ path: "e2e/screenshots/attendance-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await expect(page.locator(".attendance-records")).toHaveCSS("overflow-x", "auto");
  await expect(search).toBeVisible();
  await page.screenshot({ path: "e2e/screenshots/attendance-mobile.png", fullPage: true });
});
