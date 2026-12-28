# WhatsApp rating requests

Stores and Online businesses send customers a WhatsApp message after a visit or an order, with a
button that opens the survey of one location. The message comes from **Satis's own WhatsApp
Business number** (Meta Cloud API), in the business's name, so businesses need no setup.

## How it works

1. A team member (staff and up) opens **WhatsApp** in the app, types the customer's number, ticks
   that the customer agreed, and sends (`modules/whatsapp/actions.ts`).
2. Satis sends the approved template. The button links to `/s/{code}?w={token}`.
3. The number is never stored: `whatsapp_requests` keeps a salted hash (repeat check and opt-outs)
   and the last 4 digits. The same customer gets at most one request per business per 24 hours,
   and each business at most 300 a day (`RATE_LIMITS.whatsappSend`).
4. Meta's webhook (`/api/hooks/whatsapp`) moves the status to delivered, read or failed.
   A reply of STOP / إيقاف opts the number out of every Satis message.
5. When the customer answers from the link, the request is marked **answered** and linked to the
   response (`link_whatsapp_answer`).

## Setting up the Satis number (once)

1. In Meta Business Manager, create a WhatsApp Business account and add the Satis number.
   Create a **System user** with a permanent access token (`whatsapp_business_messaging`).
2. Create the message template **`satis_feedback_request`**, category *Utility*, in **Arabic (ar)**
   and **English (en)**:
   - Body, one variable (the business name):
     - ar: `شكرًا لاختيارك {{1}}. كيف كانت تجربتك؟ التقييم يأخذ 30 ثانية.`
     - en: `Thanks for choosing {{1}}. How was it? Your rating takes 30 seconds.`
   - Footer: `أرسل «إيقاف» لإيقاف هذه الرسائل.` / `Reply STOP to stop these messages.`
   - Button, *Visit website*, dynamic URL: `https://satis-app.com/s/{{1}}`, text `قيّم الآن` / `Rate now`.
3. Webhook: callback URL `https://satis-app.com/api/hooks/whatsapp`, verify token = the value of
   `WHATSAPP_VERIFY_TOKEN`; subscribe to the **messages** field.
4. Save these in Vercel (Production), never in the repository or in chat:

   | Variable | Value |
   | --- | --- |
   | `WHATSAPP_PROVIDER` | `meta` |
   | `WHATSAPP_PHONE_NUMBER_ID` | Phone number ID from WhatsApp → API setup |
   | `WHATSAPP_ACCESS_TOKEN` | System user token |
   | `WHATSAPP_APP_SECRET` | App settings → Basic → App secret |
   | `WHATSAPP_VERIFY_TOKEN` | Any long random string (also entered in step 3) |
   | `WHATSAPP_PHONE_SALT` | Any long random string. **Never change it**: opt-outs depend on it |
   | `WHATSAPP_TEMPLATE` | Optional, defaults to `satis_feedback_request` |

   With `WHATSAPP_PROVIDER=meta` the app refuses to start if any of them is missing. Until they
   are set, the WhatsApp page shows "WhatsApp sending isn't on yet" and the Send button is off.

## Development and tests

`WHATSAPP_PROVIDER=fake` writes each message to `EMAIL_OUTBOX_DIR/whatsapp/*.json` instead of
sending it (rejected outside development). CI uses it for `tests/e2e/whatsapp.spec.ts`.

## Billing

Meta charges per conversation. Plans count `whatsapp_requests` rows with status other than
`failed` (billing is not built yet).
