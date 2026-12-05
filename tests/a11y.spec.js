import { readdirSync } from "node:fs";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Every built HTML page is tested automatically, including new ones
const pages = readdirSync("_site", { recursive: true })
  .filter((file) => file.endsWith(".html"))
  .map((file) => "/" + file.replace(/index\.html$/, ""));

for (const path of pages) {
  for (const colorScheme of ["light", "dark"]) {
    test(`${path} (${colorScheme}) has no detectable WCAG violations`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test("skip link is the first stop and is visible when focused", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
});
