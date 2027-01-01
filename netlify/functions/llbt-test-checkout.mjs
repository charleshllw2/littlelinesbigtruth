import { timingSafeEqual } from 'node:crypto';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json', 'cache-control': 'no-store'}
});
const same = (a, b) => {
  const x = Buffer.from(a || ''), y = Buffer.from(b || '');
  return x.length === y.length && timingSafeEqual(x, y);
};
export default async function previewCheckout(req) {
  const env = process.env;
  if (!['deploy-preview','branch-deploy','dev'].includes(env.CONTEXT) ||
      env.LLBT_PREVIEW_CHECKOUT_ENABLED !== 'true' ||
      !(env.LLBT_STRIPE_TEST_SECRET_KEY || '').startsWith('sk_test_') ||
      !env.LLBT_STRIPE_TEST_ACCOUNT_ID || !env.LLBT_PREVIEW_TOKEN ||
      !env.LLBT_PREVIEW_ORIGIN) return json({error:'Preview disabled'}, 503);
  if (req.method !== 'POST') return json({error:'Method not allowed'}, 405);
  if (!same(req.headers.get('x-llbt-preview-token'), env.LLBT_PREVIEW_TOKEN))
    return json({error:'Unauthorized'}, 401);
  let origin;
  try { origin = new URL(env.LLBT_PREVIEW_ORIGIN); } catch {return json({error:'Preview origin invalid'},503);}
  if (origin.protocol !== 'https:' || origin.origin !== new URL(req.url).origin ||
      ['littlelinesbigtruth.com','www.littlelinesbigtruth.com','littlelinesbigtruth.store','www.littlelinesbigtruth.store'].includes(origin.hostname))
    return json({error:'Preview origin invalid'},503);
  const auth = {Authorization: 'Bearer ' + env.LLBT_STRIPE_TEST_SECRET_KEY};
  try {
    const account = await fetch('https://api.stripe.com/v1/account', {headers:auth});
    if (!account.ok || (await account.json()).id !== env.LLBT_STRIPE_TEST_ACCOUNT_ID)
      return json({error:'Stripe test account mismatch'},503);
    // Single verified product for a sandbox smoke test only. No real shipping, tax, or fulfillment.
    const form = new URLSearchParams({
      mode:'payment',
      success_url:origin.origin + '/shop?checkout_preview=success',
      cancel_url:origin.origin + '/shop?checkout_preview=cancel',
      'line_items[0][price_data][currency]':'usd',
      'line_items[0][price_data][product_data][name]':'TEST — Stick Together Tee',
      'line_items[0][price_data][unit_amount]':'2999',
      'line_items[0][quantity]':'1',
      'shipping_address_collection[allowed_countries][0]':'US',
      'phone_number_collection[enabled]':'true',
      'metadata[llbt_mode]':'sandbox_no_fulfillment'
    });
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method:'POST',headers:{...auth,'content-type':'application/x-www-form-urlencoded'},body:form
    });
    if (!res.ok) return json({error:'Unable to start Stripe test checkout'},502);
    const session = await res.json();
    if (session.livemode !== false || !session.url || new URL(session.url).hostname !== 'checkout.stripe.com')
      return json({error:'Invalid sandbox session'},502);
    return json({url:session.url, mode:'test', fulfillment:false});
  } catch { return json({error:'Sandbox integration unavailable'},502); }
}
