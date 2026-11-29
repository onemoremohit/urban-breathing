import { expect, test } from "@playwright/test";

test.describe("UrbanBreathing End-to-End Verification", () => {
  test("loads home dashboard, switches personas, completes onboarding, checks calculators, and switches language", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");
    await expect(page.getByText("UrbanBreathing").locator("visible=true").first()).toBeVisible();

    // 1. Start onboarding wizard from Home CTA
    await page.getByRole("button", { name: /Setup Household Profile/i }).click();
    await expect(page.getByText("Where does your household live?")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Who lives in your household?")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Tell us each member's daily routine")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Skip Optional Step" }).click();
    await page.getByRole("button", { name: /Save & Launch My Plan/i }).click();

    // 2. Navigate to Air Quality and verify forecast & glossary
    await page.getByRole("button", { name: "Air Quality", exact: true }).locator("visible=true").first().click();
    await expect(page.getByText(/Live Air Quality Intelligence/i)).toBeVisible();
    await expect(page.getByText(/Plain-Language Air Glossary/i)).toBeVisible();

    // 3. Navigate to Indoor Air and test CADR calculator
    await page.getByRole("button", { name: "Indoor Air", exact: true }).locator("visible=true").first().click();
    await expect(page.getByText(/Air Purifier Sizing & CADR Assistant/i)).toBeVisible();
    await expect(page.getByText(/CFM/).first()).toBeVisible();

    // 4. Navigate to Sustainable Living and test Impact Calculator + Community Card
    await page.getByRole("button", { name: "Sustainable Living", exact: true }).locator("visible=true").first().click();
    await expect(page.getByText(/Transport & Habit Impact Calculator/i)).toBeVisible();
    await expect(page.getByText(/Community Clean-Air Awareness Card/i)).toBeVisible();

    // 5. Navigate to My Household and test Persona Switcher
    await page.getByRole("button", { name: "My Household", exact: true }).locator("visible=true").first().click();
    await page.getByRole("button", { name: /Senior Citizen Household/i }).click();
    await expect(page.getByText(/1 senior citizen/i)).toBeVisible();

    // 6. Switch to Hindi and verify localization
    await page.getByRole("button", { name: /Switch language/i }).locator("visible=true").first().click();
    await expect(page.getByText("मेरा परिवार और दिनचर्या")).toBeVisible();

    // Switch back to English
    await page.getByRole("button", { name: /Switch language/i }).locator("visible=true").first().click();
    await expect(page.getByText("My Household & Routine Intelligence")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });
});
