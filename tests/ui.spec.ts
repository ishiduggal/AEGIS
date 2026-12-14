import { test, expect } from "@playwright/test";
test("demo to replay to export", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByText("Demo", { exact: true }).click();
  await page.getByText("New experiment").click();
  await page.getByText("Run experiment").click();
  await expect(page.locator(".status")).toContainText("completed");
  await expect(page.locator(".status")).toContainText("544 / 544");
  await expect(page.locator("h1")).toHaveText("AI Mission Control");
  await page.getByLabel("Trace trial").selectOption({ index: 1 });
  await page.locator(".stage").first().click();
  await expect(page.locator(".readout")).toContainText("Input");
  await page.locator("aside").getByText("Failure Intelligence").click();
  await page.getByLabel("Filter pipeline").selectOption("strict");
  await page.getByText("Invalid citation", { exact: true }).click();
  await expect(page.locator(".stage.failed").first()).toBeVisible();
  await page.locator("aside").getByText("Overview").click();
  await expect(page.locator(".kpi").first()).toContainText("528 trials");
  await page.getByText("AI Flight Recorder", { exact: true }).click();
  await page.getByLabel("Event filter").selectOption("Failures");
  await page.getByLabel("Search events").fill("injection-01");
  await page.getByText("Replay", { exact: true }).click();
  await page.getByLabel("Temperature").fill("0.3");
  await page.getByText("Run experiment").click();
  await expect(page.locator(".status")).toContainText("1 / 1");
  await page.getByText("Research Reports", { exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByText("JSON", { exact: true }).click();
  expect((await download).suggestedFilename()).toContain("aegis-demo");
  for (const title of [
    "Settings",
    "Experiment History",
    "Stress Testing Lab",
    "Model Arena",
  ]) {
    await page.locator("aside").getByText(title).click();
    await expect(page.locator("h1")).toHaveText(title);
  }
  await page.getByText("Live", { exact: true }).click();
  await expect(page.getByText("Start your first experiment")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Toggle navigation").click();
  await page.locator("aside").getByText("Overview").click();
  await expect(page.locator("aside")).toBeHidden();
  expect(errors).toEqual([]);
});
test("corrective history, held-out scope and exports", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Demo", { exact: true }).click();
  await page.getByText("New experiment").click();
  await page.getByText("Held-out only").click();
  await page.getByLabel("Max repairs").fill("1");
  await page.getByText("Run experiment").click();
  await expect(page.locator(".status")).toContainText("96 / 96", {
    timeout: 10000,
  });
  await page
    .getByLabel("Trace trial")
    .selectOption({ label: "#10 · study-1-3 · corrective · pass" });
  await expect(page.getByText("Correction", { exact: true })).toBeVisible();
  await expect(page.getByText("Initial generation")).toBeVisible();
  await page.locator("aside").getByText("Research Reports").click();
  const wait = page.waitForEvent("download");
  await page.getByText("CSV", { exact: true }).click();
  expect((await wait).suggestedFilename()).toMatch(/demo.*csv/);
});
