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
  test("scores, charts, locations and per-question results", async ({ page, browser }) => {
    const url = await onboardWithSurvey(page, "", "مقهى الأرقام");
    await page.goto("/dashboard");
    await expect(page.getByText("لا توجد إجابات في هذه الفترة", { exact: true })).toBeVisible();

    await answer(browser, url, 5, 10);
    await answer(browser, url, 4, 8);
    await answer(browser, url, 2, 3);
    await page.reload();

    // 3 responses; ratings 5, 4, 2: average 3.7, 2 of 3 rated 4–5; NPS 1 promoter − 1 detractor = 0.
    await expect(page.getByRole("region", { name: "تقييم ساتيس" })).toContainText("3.7");
    const metric = (label: RegExp) => page.getByRole("tab", { name: label }).locator(".font-display");
    await expect(metric(/^الإجابات/)).toHaveText("3");
    await expect(metric(/^الرضا/)).toHaveText("67%");
    await expect(metric(/^صافي نقاط الترشيح/)).toHaveText("0");

    // The metric cards switch the chart.
    await expect(page.getByRole("heading", { name: "الرضا يوميًا" })).toBeVisible();
    await page.getByRole("tab", { name: /^الإجابات/ }).click();
    await expect(page.getByRole("heading", { name: "الإجابات يوميًا" })).toBeVisible();

    await expect(page.getByRole("heading", { name: "متى يتضايق العملاء؟" })).toBeVisible();
    await expect(page.getByRole("img", { name: "توزيع NPS" })).toBeVisible();
    await expect(page.getByText("المروّجون (9–10)")).toBeVisible();
    const location = page.getByRole("link", { name: /جدة - التحلية/ });
    await expect(location).toContainText("3.7");
    await expect(location).toContainText("67%");

    // Pick the survey to see each question.
    await expect(page.getByText("اختر استبيانًا من الأعلى لترى نتائج كل سؤال.")).toBeVisible();
    await page.getByLabel("الاستبيان").selectOption({ index: 1 });
    await expect(page).toHaveURL(/survey=/);
    const questions = page.locator("main ol > li");
    await expect(questions.first()).toContainText("كيف كانت زيارتك اليوم؟");
    await expect(questions.first()).toContainText("المتوسط 3.7 من 5");
    // Nobody wrote a comment.
    await expect(questions.last()).toContainText("لا توجد إجابات في هذه الفترة.");

    // Periods: today still counts everything; a custom range in the past is empty.
    await page.getByRole("radio", { name: "اليوم" }).check({ force: true });
    await expect(page).toHaveURL(/period=today/);
    await expect(metric(/^الإجابات/)).toHaveText("3");
    await page.getByRole("radio", { name: "فترة مخصصة" }).check({ force: true });
    await page.getByLabel("من", { exact: true }).fill("2026-01-01");
    await page.getByLabel("إلى", { exact: true }).fill("2026-01-31");
    await page.getByRole("button", { name: "طبّق" }).click();
    await expect(page).toHaveURL(/period=custom&from=2026-01-01&to=2026-01-31/);
    await expect(page.getByText("لا توجد إجابات في هذه الفترة", { exact: true })).toBeVisible();
  });

  test("the dashboard works in English", async ({ page }) => {
    await onboardWithSurvey(page, "/en", "Numbers Café");
    await page.goto("/en/dashboard?period=7&survey=not-a-uuid");
    await expect(page.getByRole("heading", { level: 1, name: /^Hello/ })).toBeVisible();
    await expect(page.getByText("No responses in this period")).toBeVisible();
    await expect(page.getByRole("link", { name: /Share QR codes/ })).toBeVisible();
  });
});
