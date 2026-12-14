import { getStore } from '@netlify/blobs';
import { PROVIDERS, TERMS, todayParis, json } from './_providers.mjs';

// POST /api/book { provider, date, slot, service } -> { url } (Stripe Checkout, payment in full)
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const p = PROVIDERS[b.provider];
  if (!p) return json({ error: 'Unknown provider' }, 400);
  if (!p.dates.includes(b.date) || b.date < todayParis()) return json({ error: 'This date is no longer available.' }, 409);
  const slots = (p.slotsByDate && p.slotsByDate[b.date]) || p.slots;
  if (!slots[b.slot]) return json({ error: 'Please choose a time.' }, 400);
  const svc = p.services[b.service];
  if (!svc) return json({ error: 'Please choose a service.' }, 400);
  const only = p.servicesByDate && p.servicesByDate[b.date];
  if ((only && !only.includes(b.service)) || (p.onlyOn && p.onlyOn[b.service] && p.onlyOn[b.service] !== b.date)) return json({ error: 'This service is not available on that date.' }, 400);

  const store = getStore('bookings');
  const key = `${b.provider}/${b.date}/${b.slot}`;
  const rec = await store.get(key, { type: 'json' });
  const now = Date.now();
  if (rec && (rec.status === 'booked' || (rec.status === 'held' && rec.exp > now)))
    return json({ error: 'Sorry, this slot has just been taken. Please choose another.' }, 409);

  const site = process.env.URL || 'https://skiqueens.co.uk';
  const day = new Date(b.date + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
  const when = `${day} · ${slots[b.slot]}`;
  const exp = Math.floor(now / 1000) + 31 * 60; // Stripe minimum is 30 minutes
  const f = new URLSearchParams({
    mode: 'payment',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'eur',
    'line_items[0][price_data][unit_amount]': String(svc.amount),
    'line_items[0][price_data][product_data][name]': `${svc.name} · Ski Queens`,
    'line_items[0][price_data][product_data][description]': `${when} · Courchevel`,
    success_url: `${site}/?booking=success#services`,
    cancel_url: `${site}/?booking=cancelled&k=${encodeURIComponent(key)}#services`,
    expires_at: String(exp),
    'phone_number_collection[enabled]': 'true',
    'custom_fields[0][key]': 'details',
    'custom_fields[0][label][type]': 'custom',
    'custom_fields[0][label][custom]': 'Chalet address and preferred time',
    'custom_fields[0][type]': 'text',
    'custom_text[submit][message]': TERMS,
    'metadata[booking_key]': key,
    'metadata[provider]': p.name, // internal: visible to Ski Queens in Stripe only
    'metadata[service]': svc.name,
    'metadata[when]': when,
    'payment_intent_data[description]': `${svc.name} — ${when}`,
    'payment_intent_data[metadata][booking_key]': key,
    'payment_intent_data[metadata][provider]': p.name
  });
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: f
  });
  const s = await r.json();
  if (!r.ok) { console.error('Stripe error', s.error && s.error.message); return json({ error: 'Payment could not be started. Please try again or send us an enquiry.' }, 502); }
  await store.setJSON(key, { status: 'held', exp: exp * 1000, session: s.id, token: String(b.token || '').slice(0, 64) });
  return json({ url: s.url });
};

export const config = { path: '/api/book' };
