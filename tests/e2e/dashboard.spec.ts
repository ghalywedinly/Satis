import { expect, test, type Browser } from "@playwright/test";
import { onboardWithSurvey } from "./helpers";

/** A customer answers the default survey: a rating (1–5) and a recommendation score (0–10). */
async function answer(browser: Browser, url: string, rating: number, nps: number) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole("radiogroup", { name: "كيف كانت زيارتك اليوم؟" }).getByRole("radio", { name: String(rating) }).click();
  await page.getByRole("radiogroup", { name: /توصي/ }).getByRole("radio", { name: String(nps), exact: true }).click();
  await page.getByRole("button", { name: "أرسل رأيك" }).click();
  await expect(page.getByRole("status")).toContainText("شكرًا على رأيك");
  await context.close();
}

test.describe("analytics dashboard", () => {
  test("stores see their score, who is waiting, branches and per-question results", async ({ page, browser }) => {
    const url = await onboardWithSurvey(page, "", "مقهى الأرقام");
    await page.goto("/dashboard");
    await expect(page.getByText("أول تقييماتك على بُعد مسحة واحدة")).toBeVisible();

    await answer(browser, url, 5, 10);
    await answer(browser, url, 4, 8);
    await answer(browser, url, 2, 3);
    await page.reload();

    // 3 responses; ratings 5, 4, 2: average 3.7, below the default 4.2 goal.
    const score = page.getByRole("region", { name: "تقييم ساتيس" });
    await expect(score).toContainText("3.7");
    await expect(score).toContainText("الهدف 4.2");
    await expect(page.getByText("تقييمات اليوم")).toBeVisible();

    // The unhappy customer is waiting for follow-up.
    const winBack = page.locator("main section").filter({ hasText: "استعد هؤلاء العملاء" });
    await expect(winBack.getByRole("link", { name: "تابِع" })).toHaveCount(1);

    // The branch row links to that branch only.
    const branch = page.getByRole("link", { name: /جدة - التحلية/ }).first();
    await expect(page.locator("main section").filter({ hasText: "الفروع" }).first()).toContainText("3.7");
    await branch.click();
    await expect(page).toHaveURL(/location=/);
    await page.goto("/dashboard");

    // Details stay one click away: NPS (1 promoter − 1 detractor = 0) and each question.
    await page.getByText("صافي نقاط الترشيح", { exact: true }).click();
    await expect(page.getByRole("img", { name: "توزيع NPS" })).toBeVisible();
    await page.getByLabel("الاستبيان").selectOption({ index: 1 });
    await expect(page).toHaveURL(/survey=/);
    await page.getByText("النتائج حسب السؤال", { exact: true }).click();
    const questions = page.locator("main ol > li");
    await expect(questions.first()).toContainText("كيف كانت زيارتك اليوم؟");
    await expect(questions.first()).toContainText("المتوسط 3.7 من 5");

    // Follow up opens the comment; only changing its status takes it off the list.
    await winBack.getByRole("link", { name: "تابِع" }).click();
    await expect(page).toHaveURL(/\/inbox\//);
    await page.goto("/dashboard");
    await expect(winBack.getByRole("link", { name: "تابِع" })).toHaveCount(1);

    // A custom range in the past is empty.
    await page.getByRole("radio", { name: "فترة مخصصة" }).check({ force: true });
    await page.getByLabel("من", { exact: true }).fill("2026-01-01");
    await page.getByLabel("إلى", { exact: true }).fill("2026-01-31");
    await page.getByRole("button", { name: "طبّق" }).click();
    await expect(page).toHaveURL(/period=custom&from=2026-01-01&to=2026-01-31/);
    await expect(page.getByText("أول تقييماتك على بُعد مسحة واحدة")).toBeVisible();
  });

  test("the dashboard works in English", async ({ page }) => {
    await onboardWithSurvey(page, "/en", "Numbers Café");
    await page.goto("/en/dashboard?period=7&survey=not-a-uuid");
    await expect(page.getByRole("heading", { level: 1, name: /^Hello/ })).toBeVisible();
    await expect(page.getByText("Your first ratings are one scan away")).toBeVisible();
    await expect(page.getByRole("link", { name: /Share QR codes/ }).first()).toBeVisible();
  });
});
