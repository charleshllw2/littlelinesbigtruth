# Little Lines Big Truth — branded checkout migration
Status: prototype only; production storefront and all existing Printify links remain untouched. No live charge, fulfillment, email, or domain change has been made.

## Sandbox setup
- Use a dedicated LLBT Stripe sandbox/test account, not PrintFlow Studio. In a private Netlify preview, set LLBT_STRIPE_TEST_SECRET_KEY, LLBT_STRIPE_TEST_ACCOUNT_ID, LLBT_PREVIEW_ORIGIN, LLBT_PREVIEW_TOKEN and LLBT_PREVIEW_CHECKOUT_ENABLED=true using the secure environment settings. Never commit values or paste them into a public repo. Do not set any preview variables for production.
- POST to /.netlify/functions/llbt-test-checkout using x-llbt-preview-token. This only creates a test-mode Stripe session for the verified $29.99 Stick Together Tee. The prototype does not include shipping/tax or create an order. It is disabled without credentials; the endpoint is not a public checkout UI.
- Verify the LLBT account, hosted checkout branding, test payment and cancel path.

## Integration stages before launch
1. Create or identify a separate Printify custom/API store with authorized API access. Verify its approval settings, and copy the five tees, five hoodies and five embroidered caps from the Pop-Up Store. Match all fifteen product records, available variants, pricing, photos and shipping destinations; do not infer API IDs from public storefront IDs.
2. Implement cart, server-side catalog and variant validation, shipping quote, tax configuration, Stripe payment session creation and verified webhooks. Persist orders and events durably; use unique order identifiers, retries and reconciliation so duplicate events cannot trigger duplicate production or payment.
3. After confirmed payment, enqueue Printify order creation using matched product/variant IDs and verified shipping details. Keep production approval manual during sandbox validation; no real purchase or production without explicit approval.
4. Configure an authenticated sender at hello@littlelinesbigtruth.com. Send branded receipts and updates using a transactional email provider, and use verified tracking events or reconciliation from Printify. Confirm customer-support and returns responsibility moves to LLBT. Distinguish carrier or provider notices from LLBT emails.
5. Verify declined payments, tax, shipping, duplicate events, missing variants, failed fulfillment, refunds, and tracking; validate one explicitly approved live order before making the new checkout public.
6. Maintain the existing Pop-Up Store as fallback until release is approved. No production merge, live keys, or checkout URL changes until the new integration passes the above checks.

References: https://developers.printify.com/ ; https://docs.stripe.com/api/checkout/sessions/create ; https://docs.netlify.com/build/functions/configuration/
