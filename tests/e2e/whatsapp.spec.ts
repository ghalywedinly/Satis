import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { onboardWithSurvey } from "./helpers";

// Messages are written to the outbox by the development WhatsApp provider (WHATSAPP_PROVIDER=fake).
const outbox = process.env.E2E_EMAIL_OUTBOX;

async function messageTo(phone: string): Promise<{ surveyPath: string; business: string; locale: string }> {
  const dir = path.join(outbox!, "whatsapp");
  for (let i = 0; i < 20; i++) {
    const file = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(`-${phone}.json`)).sort().at(-1);
    if (file) return JSON.parse(await readFile(path.join(dir, file), "utf8"));
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No WhatsApp message to ${phone}`);
}

test.describe("WhatsApp requests", () => {
  test.skip(!outbox, "needs E2E_EMAIL_OUTBOX and WHATSAPP_PROVIDER=fake");

  test("a cashier sends a rating request and sees it answered", async ({ page, browser }) => {
    await onboardWithSurvey(page, "", "مقهى واتساب");
    // A different number every run, so the 24-hour repeat check never blocks a rerun.
    const local = `05${String(Date.now()).slice(-8)}`;
    const international = `966${local.slice(1)}`;

    await page.goto("/whatsapp");
    await expect(page.getByRole("heading", { name: "طلبات واتساب" })).toBeVisible();

    // A wrong number and no consent are both caught.
    await page.getByLabel("رقم جوال العميل").fill("12345");
    await page.getByRole("button", { name: "أرسل عبر واتساب" }).click();
    await expect(page.getByText("أدخل رقم جوال صحيحًا.")).toBeVisible();
    await expect(page.getByText("أكّد أن العميل وافق على استلام هذه الرسالة.")).toBeVisible();

    await page.getByLabel("رقم جوال العميل").fill(local);
    await page.getByLabel("رقم الفاتورة أو الطلب (اختياري)").fill("B-1042");
    await page.getByLabel("وافق العميل على استلام هذه الرسالة").check();
    await page.getByRole("button", { name: "أرسل عبر واتساب" }).click();
    await expect(page.getByRole("status").filter({ hasText: "أُرسلت." })).toBeVisible();
    const row = page.locator("main li").filter({ hasText: local.slice(-4) });
    await expect(row).toContainText("B-1042");
    await expect(row).toContainText("أُرسلت");

    // The same customer isn't messaged twice in a day.
    await page.getByLabel("رقم جوال العميل").fill(local);
    await page.getByLabel("وافق العميل على استلام هذه الرسالة").check();
    await page.getByRole("button", { name: "أرسل عبر واتساب" }).click();
    await expect(page.getByText("وصل هذا العميل طلب تقييم خلال آخر 24 ساعة.")).toBeVisible();

    // The customer opens the button in the message and answers.
    const message = await messageTo(international);
    expect(message.business).toBe("مقهى واتساب");
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const customer = await context.newPage();
    await customer.goto(`/s/${message.surveyPath}`);
    await customer.getByRole("radiogroup", { name: "كيف كانت زيارتك اليوم؟" }).getByRole("radio", { name: "5" }).click();
    await customer.getByRole("button", { name: "أرسل رأيك" }).click();
    await expect(customer.getByRole("button", { name: "أرسل رأيك" })).toBeHidden();
    await context.close();

    await expect(async () => {
      await page.reload();
      await expect(row).toContainText("أُجيبت", { timeout: 1000 });
    }).toPass({ timeout: 15_000 });
  });
});
