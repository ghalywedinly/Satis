import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { chooseProduct, connectedSallaStore, signUpAndVerify, uniqueEmail } from "./helpers";

// The development webhook secret used with SALLA_PROVIDER=fake (lib/salla/client.ts).
const SECRET = "development-only-salla-secret";

test.describe("Salla stores", () => {
  test.skip(!process.env.E2E_EMAIL_OUTBOX, "needs WHATSAPP_PROVIDER=fake and SALLA_PROVIDER=fake");

  test("a connected store's delivered orders get a WhatsApp rating request", async ({ page }) => {
    const business = `متجر سلة ${Date.now()}`;
    await signUpAndVerify(page, { email: uniqueEmail("salla"), name: "Owner", localePrefix: "" });
    await page.getByRole("button", { name: "ابدأ الإعداد" }).click();
    await chooseProduct(page, "online");
    await page.locator('input[name="name"]').fill(business);
    await page.getByRole("button", { name: "التالي" }).click();
    await page.locator('label:has(input[name="businessType"][value="retail"])').click();
    await page.getByRole("button", { name: "التالي" }).click();
    await page.locator('input[name="locationName"]').fill("المتجر الإلكتروني");
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/onboarding\/survey$/);
    await page.getByRole("button", { name: "أنشئ الاستبيان وانشره" }).click();
    await expect(page).toHaveURL(/\/onboarding\/(qr|done)/);

    // Connect the (pretend) Salla store.
    await page.goto("/whatsapp");
    await page.getByRole("link", { name: "اربط متجر سلة" }).click();
    await expect(page.getByText("تم ربط متجرك على سلة.", { exact: false })).toBeVisible();

    // Turning messages on needs a survey and the store's confirmation that customers agreed.
    await page.getByLabel("أرسل طلبات التقييم تلقائيًا للطلبات التي تم توصيلها").check();
    await page.getByRole("button", { name: "احفظ الإعدادات" }).click();
    await expect(page.getByText("هذا الحقل مطلوب.")).toBeVisible();
    await page.getByLabel("الاستبيان في الرسالة").selectOption({ index: 1 });
    await page.getByLabel("وقت الإرسال").selectOption("0");
    await page.getByRole("button", { name: "احفظ الإعدادات" }).click();
    await expect(page.getByText("أكّد أن عملاءك وافقوا على استلام رسائل الطلبات.")).toBeVisible();
    await page.getByLabel("وافق عملاء متجري على استلام رسائل الطلبات عبر واتساب").check();
    await page.getByRole("button", { name: "احفظ الإعدادات" }).click();
    await expect(page.getByText("تم الحفظ.")).toBeVisible();

    // Salla reports an order as delivered; unsigned calls are turned away.
    const merchant = await connectedSallaStore(business);
    const body = JSON.stringify({ event: "order.status.updated", merchant, data: { order: { id: 7731, reference_id: 207731, status: { slug: "delivered" } } } });
    const unsigned = await page.request.post("/api/hooks/salla", { data: body, headers: { "content-type": "application/json", "x-salla-signature": "0".repeat(64) } });
    expect(unsigned.status()).toBe(401);
    const signed = await page.request.post("/api/hooks/salla", {
      data: body,
      headers: { "content-type": "application/json", "x-salla-signature": createHmac("sha256", SECRET).update(body).digest("hex") },
    });
    expect(signed.ok()).toBe(true);

    // The pretend order belongs to a customer whose number ends in 7731.
    const row = page.locator("main li").filter({ hasText: "7731" });
    await expect(async () => {
      await page.reload();
      await expect(row).toContainText("سلة", { timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await expect(row).toContainText("أُرسلت");
  });
});
