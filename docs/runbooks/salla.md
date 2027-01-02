# Salla stores

Online businesses on Salla connect their store once. After that, every order Salla marks
**delivered** or **completed** gets a WhatsApp rating request on its own, a chosen number of days
later (sent through the WhatsApp setup in `docs/runbooks/whatsapp.md`).

## How it works

1. **Connect.** On the WhatsApp page, a manager clicks *Connect Salla store*
   (`/api/salla/connect`), approves Satis on Salla, and comes back to
   `/api/salla/callback`. A random state in a short-lived cookie ties the return to the
   business that started it. Installing Satis from the Salla App Store also lands on the callback;
   the manager then confirms *Link store* on the WhatsApp page (a signed, one-hour claim).
2. **Keys.** Salla's access and refresh keys are encrypted with `SALLA_TOKEN_KEY` (AES-256-GCM)
   and stored in `private.salla_tokens`, reachable only by the server
   (`salla_save_tokens`, `salla_tokens_for`, `salla_delete_tokens`).
3. **Settings.** The manager picks the survey, the delay (same day to 7 days) and the language,
   and turns on automatic messages, confirming the store's customers agreed to order messages
   (who and when is recorded on `salla_connections`).
4. **Orders.** Salla calls `/api/hooks/salla` (signed: `X-Salla-Signature`, HMAC-SHA256 of the
   body with the webhook secret). Delivered and completed orders join `salla_orders` with a send
   time, moved into 10:00–21:00 Riyadh time. **The customer's number is not stored.**
5. **Sending.** The daily job (`/api/cron/salla-send`, 13:00 UTC) and each incoming Salla event
   send what's due: Satis reads the order from Salla again (skipping it if it was cancelled or
   returned since), sends, and records the request like a manual one (`source = 'salla'`).
   The usual rules apply: opt-outs, one request per customer per day, 300 per business per day.
6. **Uninstall.** When the store removes the app on Salla (`app.uninstalled`), or a manager clicks
   *Disconnect*, the connection and the keys are deleted. Orders still waiting aren't sent.

## Product reviews

7. **Products.** When a request goes out, the order's products (Salla product id, name and
   picture, nothing about the customer) are kept in `order_products`.
8. **Rating.** After answering the survey, the thank-you screen asks the customer to rate each
   product (stars, optional comment) and whether to show their comments on the store under a
   first name they type (`submit_product_reviews`, tied to the request by the link's token, one
   review per product per order, for 30 days).
9. **Honest by design.** Every rating counts in the product's average; teams can read reviews
   but can't hide, edit or delete them. A comment is public only with the customer's consent.
   Only the Satis team can hide one (`public_hidden_at`, no grant) for abuse or personal details.
10. **On the store.** A manager turns on *Show product reviews on my Salla store* (the Salla card).
    `public/salla.js`, added to every page of stores with the app, reads Salla's storefront
    config (`Salla.url.is_page("product.single")`, `salla.config.get("store.id")` and
    `salla.config.get("page.id")`) and asks `/api/salla/reviews?store=…&product=…` for the
    product's rating and published comments. It adds the stars, score and a *Verified by Satis*
    seal under the product title, and a dark Satis *Customer reviews* card before Salla's own
    comments: the score, the AI summary, and the reviews as cards that scroll sideways. Themes can place them with
    `<div data-satis-summary>` and `<div data-satis-reviews>`. Nothing shows while a product has
    no ratings, or while the setting is off.
11. **AI summary.** The daily AI job (`/api/cron/ai-analyze`) writes a short summary, what
    customers like and what some mention, for each product with 3 or more published comments
    (`product_summaries_due`, `modules/product-reviews/summary.ts`). It reads only comments the
    customer agreed to publish, removes contact details first, rejects numbers the reviews don't
    contain, and is rewritten when the number of published comments changes. When the Satis team
    hides a review, the summary is rewritten (or removed) at the next run; to remove it at once,
    delete the product's row in `product_review_summaries`.
12. **Pop-ups and homepage seal.** In the Salla card, a manager can also turn on pop-up reviews
    and choose where the Satis seal goes on the homepage: in the hero (a pill on the bottom edge
    of the top banner) or as the second section (satisfied customers, average rating, verified
    buyers). `salla.js` reads `/api/salla/store` on every page. Pop-ups show recent reviews
    (4 or 5 stars, published, last 60 days) in the bottom corner: the first after 6 seconds, 3 at
    most per page, never on the cart or checkout, and gone for the visit once closed. The seal
    waits until 5 orders were rated. It goes after the theme's first block (`.s-block`, or the
    first section in `main`); themes can place it with `<div data-satis-seal></div>`. Satisfied
    customers are orders whose products were rated 4 or 5 on average.
13. **Team page.** *Product reviews* (Online businesses) lists products by number of ratings over
    90 days, flags the ones customers love and the ones that need attention, and shows the latest
    reviews with their order number.

## Setting up the Satis app on Salla (once)

1. In the Salla Partners portal, create a **public app** named Satis, with **Custom mode**
   authorization.
2. **Permissions (scopes):** orders, read only. Add `offline_access` to get refresh keys.
   Product reviews need nothing more: the order already lists its products.
3. **Callback URL:** `https://satis-app.com/api/salla/callback`.
4. **Webhooks:** URL `https://satis-app.com/api/hooks/salla`, security strategy **Signature**.
   Subscribe to `order.status.updated`, `order.updated` and `app.uninstalled`.
5. **App snippet (product reviews):** in the app's *App Snippets*, add to all storefront pages:
   `<script src="https://satis-app.com/salla.js" async></script>`.
6. Save in Vercel (Production), never in the repository or in chat:

   | Variable | Value |
   | --- | --- |
   | `SALLA_PROVIDER` | `salla` |
   | `SALLA_CLIENT_ID` | App's client ID |
   | `SALLA_CLIENT_SECRET` | App's client secret |
   | `SALLA_WEBHOOK_SECRET` | App's webhook secret |
   | `SALLA_TOKEN_KEY` | `openssl rand -base64 32`. **Never change it**: stored keys depend on it |

   With `SALLA_PROVIDER=salla` the app refuses to start if any of them is missing. Until they are
   set, the Salla card says connecting isn't turned on yet.
7. Test with a Salla demo store: connect it, turn messages on with *The day it's delivered*,
   mark a test order delivered in Salla, and check the request appears on the WhatsApp page.
   Answer it, rate the products, turn on *Show product reviews*, and check the product page.
8. Submit the app for the Salla App Store review.

## Checks before going live

The Salla payloads here follow Salla's starter kits and SDKs (order `status.slug`,
`customer.mobile` + `mobile_code`, `reference_id`). On the first real test, look at a delivered
order event in the Salla Partners webhook log and confirm those fields are where
`lib/salla/webhook.ts` reads them. For product reviews, check that the order's `items` carry the
product id (`product.id` or `product_id`), name and picture where `sallaOrderProducts` looks,
and that a product page on a Twilight theme shows the section (check another theme too). Check
the homepage seal lands right after the top banner on Twilight and one other theme.

## Development and tests

`SALLA_PROVIDER=fake` (development only) pretends to be Salla: *Connect* returns straight away
with a new pretend store, the webhook secret is `development-only-salla-secret`, order N belongs
to a customer whose number ends in N and has two products (7001 and 7002), and sending hours are
ignored.
`tests/e2e/salla.spec.ts` uses it in CI.
