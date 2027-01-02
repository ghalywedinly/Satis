import { createHmac } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { chooseProduct, connectedSallaStore, signUpAndVerify, uniqueEmail } from "./helpers";

// The development webhook secret used with SALLA_PROVIDER=fake (lib/salla/client.ts).
const SECRET = "development-only-salla-secret";

/** The WhatsApp message the fake provider wrote for a phone number ending in `last4`. */
async function messageEndingIn(last4: string): Promise<{ surveyPath: string }> {
  const dir = path.join(process.env.E2E_EMAIL_OUTBOX!, "whatsapp");
  for (let i = 0; i < 40; i++) {
    const file = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(`${last4}.json`)).sort().at(-1);
    if (file) return JSON.parse(await readFile(path.join(dir, file), "utf8"));
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No WhatsApp message to …${last4}`);
}

test.describe("Salla stores", () => {
  test.skip(!process.env.E2E_EMAIL_OUTBOX, "needs WHATSAPP_PROVIDER=fake and SALLA_PROVIDER=fake");

  test("a connected store's delivered orders get a WhatsApp rating request, and customers rate the products", async ({ page, browser, baseURL }) => {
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
    // Each run has its own order, so parallel runs never read each other's message.
    const orderId = 1000 + Math.floor(Math.random() * 9000);
    const body = JSON.stringify({ event: "order.status.updated", merchant, data: { order: { id: orderId, reference_id: 200000 + orderId, status: { slug: "delivered" } } } });
    const unsigned = await page.request.post("/api/hooks/salla", { data: body, headers: { "content-type": "application/json", "x-salla-signature": "0".repeat(64) } });
    expect(unsigned.status()).toBe(401);
    const signed = await page.request.post("/api/hooks/salla", {
      data: body,
      headers: { "content-type": "application/json", "x-salla-signature": createHmac("sha256", SECRET).update(body).digest("hex") },
    });
    expect(signed.ok()).toBe(true);

    // The pretend order belongs to a customer whose number ends in the order id.
    const row = page.locator("main li").filter({ hasText: String(orderId) });
    await expect(async () => {
      await page.reload();
      await expect(row).toContainText("سلة", { timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await expect(row).toContainText("أُرسلت");

    // The customer answers, then rates each product of the order on the thank-you screen.
    const message = await messageEndingIn(String(orderId));
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const customer = await context.newPage();
    await customer.goto(`/s/${message.surveyPath}`);
    await customer.getByRole("radiogroup").first().getByRole("radio", { name: "5" }).click();
    await customer.locator('button[type="submit"]').click();
    await expect(customer.getByRole("heading", { name: "قيّم اللي طلبته" })).toBeVisible();
    await customer.getByRole("radiogroup", { name: "تقييمك لـ فستان سهرة كحلي" }).getByRole("radio", { name: "4" }).click();
    await customer.getByRole("radiogroup", { name: "تقييمك لـ عطر ورد الطائف" }).getByRole("radio", { name: "2" }).click();
    await customer.getByPlaceholder("وش رأيك؟ (اختياري)").first().fill("القماش ممتاز والمقاس مضبوط");
    await customer.getByLabel("اسمك الأول (اختياري)").fill("ريم");
    await customer.getByLabel(/اعرض تعليقاتي في متجر/).check();
    await customer.getByRole("button", { name: "أرسل تقييماتي" }).click();
    await expect(customer.getByText("شكرًا، حفظنا تقييماتك.")).toBeVisible();
    // Opening the link again offers nothing left to rate.
    await customer.goto(`/s/${message.surveyPath}`);
    await context.close();

    // Nothing shows on the store until a manager turns it on.
    const api = (product: string) => page.request.get(`/api/salla/reviews?store=${merchant}&product=${product}&lang=ar`);
    expect((await api("7001")).status()).toBe(404);
    await page.goto("/product-reviews");
    await expect(page.getByRole("cell", { name: /فستان سهرة كحلي/ })).toBeVisible();
    await expect(page.getByText("ما تظهر في متجرك بعد")).toBeVisible();
    await expect(page.getByText("القماش ممتاز والمقاس مضبوط")).toBeVisible();

    await page.goto("/whatsapp");
    await page.getByLabel("اعرض تقييمات المنتجات في متجري على سلة").check();
    await page.getByLabel("اعرض نوافذ التقييمات المنبثقة في متجري").check();
    await page.getByRole("radio", { name: "القسم الثاني" }).check();
    await page.getByRole("button", { name: "احفظ الإعدادات" }).click();
    await expect(page.getByText("تم الحفظ.")).toBeVisible();

    // Pop-ups show the published review; the seal waits until 5 orders were rated.
    const storeWide = await (await page.request.get(`/api/salla/store?store=${merchant}&lang=ar`)).json();
    expect(storeWide).toMatchObject({ seal: "off", popups: [{ name: "ريم", product: "فستان سهرة كحلي", rating: 4 }] });

    const dress = await (await api("7001")).json();
    expect(dress).toMatchObject({ ratings: 1, score: "4.0", reviews: [{ name: "ريم", comment: "القماش ممتاز والمقاس مضبوط" }] });
    // The perfume's rating counts, though it has no comment to publish.
    expect(await (await api("7002")).json()).toMatchObject({ ratings: 1, score: "2.0", reviews: [] });

    // The store's product page (a Salla theme) shows the rating and the reviews.
    const shop = await browser.newPage();
    await shop.setContent(`<!doctype html><html lang="ar" dir="rtl"><body><main><h1>فستان سهرة كحلي</h1></main>
      <script>window.Salla = { url: { is_page: (p) => p === "product.single" } };
      window.salla = { lang: { locale: "ar" }, config: { get: (k) => ({ "store.id": ${merchant}, "page.id": 7001 })[k] } };</script>
      <script src="${baseURL}/salla.js"></script></body></html>`);
    const section = shop.locator("[data-satis]").last();
    await expect(section.getByRole("heading", { name: "آراء العملاء" })).toBeVisible();
    await expect(section.getByText("القماش ممتاز والمقاس مضبوط")).toBeVisible();
    await expect(shop.getByRole("button", { name: /التقييم 4.0 من 5/ })).toBeVisible();
    await shop.close();
  });
});
