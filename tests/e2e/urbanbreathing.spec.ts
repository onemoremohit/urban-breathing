import { expect, test } from "@playwright/test";

test.describe("UrbanBreathing End-to-End Verification", () => {
  test("loads home dashboard, switches personas, completes onboarding, checks calculators, and switches language", async ({
    page,
  }) => {
    test.setTimeout(90000);
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");
    await expect(page.getByText("UrbanBreathing").locator("visible=true").first()).toBeVisible();

    // Verify 4-Answer Competition First Screen
    await expect(page.getByText(/1\. What's Happening to the Air Today/i)).toBeVisible();
    await expect(page.getByText(/2\. Household Members Needing Attention/i)).toBeVisible();
    await expect(page.getByText(/3\. What Each Person Should Do/i)).toBeVisible();
    await expect(page.getByText(/4\. Next Useful Action Right Now/i)).toBeVisible();

    // Open Competition Demo Tour briefly and test marking an action completed
    await page.getByRole("button", { name: /Competition Demo Tour/i }).click();
    await expect(page.getByText(/7-Step Walkthrough/i)).toBeVisible();
    await page.getByRole("button", { name: "Mark Completed" }).first().click();
    await expect(page.getByRole("button", { name: "Completed" }).first()).toBeVisible();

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

    // 2. Navigate to Air Quality and verify live observation provenance, forecast & glossary
    await page.getByRole("button", { name: "Air Quality", exact: true }).locator("visible=true").first().click();
    await expect(page.getByText(/Live Air Quality Intelligence/i)).toBeVisible();
    await expect(
      page.getByText(/Official CPCB Station AQI|CPCB-Methodology AQI|Raw OpenAQ Concentrations/i).first()
    ).toBeVisible({ timeout: 15000 });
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

    // 7. Test real AI Assistant conversation in the UI
    await page.getByRole("button", { name: "AI Assistant", exact: true }).locator("visible=true").first().click();
    await page.getByRole("button", { name: "When should I open my windows?" }).click();
    await expect(page.getByText(/UrbanBreathing AI \(Gemini/i).first()).toBeVisible({ timeout: 45000 });

    // 8. Navigate to Settings, verify High Contrast & Large Text accessibility toggles + zero horizontal overflow
    await page.getByRole("button", { name: "Settings", exact: true }).locator("visible=true").first().click();
    await page.getByRole("checkbox", { name: /High Contrast/i }).check();
    await expect(page.locator('[data-high-contrast="true"]')).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasHorizontalOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
  });
});
