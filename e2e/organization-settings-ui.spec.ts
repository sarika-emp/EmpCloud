import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[name="email"]').fill(process.env.TEST_USER_EMAIL || "ananya@technova.in");
  await page.locator('input[name="password"]').fill(process.env.TEST_USER_PASSWORD || "Welcome@123");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => !url.pathname.includes("/login"));
});

test("organization settings remains usable on desktop and mobile", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Organization Settings", exact: true })).toBeVisible();
  const company = page.locator(".settings-company");
  await expect(company).toContainText("TechNova Solutions");
  await company.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("TechNova Solutions");
  await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
  await company.getByRole("button", { name: "Cancel", exact: true }).click();
  const departments = page.locator(".settings-directory").first();
  await departments.getByRole("button", { name: "Add", exact: true }).click();
  await expect(departments.locator("form input")).toBeVisible();
  // No settings, departments, locations, or API keys are modified.
  await page.reload();
  await expect(page.locator(".settings-directory li").first()).toBeVisible();
  await page.screenshot({ path: "e2e/screenshots/settings-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await expect(page.getByRole("heading", { name: "API Keys", exact: true })).toBeVisible();
  await page.screenshot({ path: "e2e/screenshots/settings-mobile.png", fullPage: true });
});

test("large directories search and paginate independently", async ({ page }) => {
  const departments = Array.from({ length: 23 }, (_, index) => ({ id: index + 1, name: `Department ${String(index + 1).padStart(2, "0")}` }));
  const locations = Array.from({ length: 31 }, (_, index) => ({ id: index + 1, name: `Office ${String(index + 1).padStart(2, "0")}`, timezone: "Asia/Kolkata" }));
  await page.route("**/api/v1/organizations/me/departments", route => route.fulfill({ json: { success: true, data: departments } }));
  await page.route("**/api/v1/organizations/me/locations", route => route.fulfill({ json: { success: true, data: locations } }));
  await page.goto("/settings");
  const dept = page.locator(".settings-directory").first();
  const loc = page.locator(".settings-directory").last();
  await expect(dept.getByRole("heading")).toHaveText("Departments (23)");
  await expect(loc.getByRole("heading")).toHaveText("Locations (31)");
  await expect(dept.locator("li")).toHaveCount(10);
  await expect(loc.locator("li")).toHaveCount(10);
  await dept.getByRole("button", { name: "Next", exact: true }).click();
  await expect(dept.locator("li").first()).toContainText("Department 11");
  await expect(loc.locator("li").first()).toContainText("Office 01");
  await dept.getByRole("button", { name: "Next", exact: true }).click();
  await expect(dept.locator("li")).toHaveCount(3);
  await expect(dept.getByRole("button", { name: "Next", exact: true })).toBeDisabled();
  await dept.getByRole("searchbox").fill("Department 23");
  await expect(dept.locator("li")).toHaveCount(1);
  await expect(dept.locator(".settings-directory-pagination")).toContainText("Page 1 of 1");
  await dept.getByRole("searchbox").fill("missing-department");
  await expect(dept.getByRole("status")).toContainText("No matches found");
  await dept.getByRole("searchbox").fill("");
  await expect(dept.locator("li")).toHaveCount(10);
  await loc.getByRole("searchbox").fill("office 31");
  await expect(loc.locator("li")).toHaveCount(1);
  await expect(dept.locator("li")).toHaveCount(10);
  await loc.getByRole("searchbox").fill("");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});
