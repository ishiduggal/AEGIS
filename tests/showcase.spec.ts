import { test, expect } from "@playwright/test";
test("standalone demo isolates fixtures and recorded study", async ({
  page,
}) => {
  const unexpected: string[] = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:8791/showcase/") ||
      r.url().includes("/api/") ||
      r.method() !== "GET"
    )
      unexpected.push(r.url());
  });
  page.on("pageerror", (e) => unexpected.push(e.message));
  await page.goto("http://127.0.0.1:8791/showcase/");
  await expect(page.getByText(/Recorded study/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Research report ↗/ }),
  ).toHaveAttribute("href", "./AEGIS-report.pdf");
  await expect(page.getByRole("link", { name: /GitHub/ })).toHaveAttribute(
    "href",
    "https://github.com/ishiduggal/AEGIS",
  );
  await expect(page.getByText("New experiment")).toHaveCount(0);
  await expect(
    page.getByLabel("Selected experiment").locator("option"),
  ).toHaveCount(3);
  for (const name of [
    "AI Mission Control",
    "Failure Intelligence",
    "Research Reports",
    "AI Flight Recorder",
    "Model Arena",
  ]) {
    await page.locator("aside").getByText(name).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("button", { name: "Replay" })).toHaveCount(0);
  }
  await page.getByText("Fixtures", { exact: true }).click();
  await expect(page.getByText(/Fixture playback/)).toBeVisible();
  await expect(
    page.getByLabel("Selected experiment").locator("option"),
  ).toHaveCount(1);
  await page.locator("aside").getByText("AI Mission Control").click();
  await page.getByLabel("Trace trial").selectOption("9");
  await expect(page.getByText("Correction", { exact: true })).toBeVisible();
  await page.getByText("Recorded", { exact: true }).click();
  await expect(
    page.getByLabel("Selected experiment").locator("option"),
  ).toHaveCount(3);
  expect(unexpected).toEqual([]);
});
