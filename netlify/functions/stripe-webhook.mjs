import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';
import { json } from './_providers.mjs';
import { sendBookingEmails } from './_email.mjs';

// Stripe webhook: checkout.session.completed -> slot booked; checkout.session.expired -> hold released.
// If two guests ever pay for the same slot, the second payment is refunded automatically.
function verify(raw, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map((x) => x.split('=')));
  if (!parts.t || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 600) return false;
  const sig = crypto.createHmac('sha256', secret).update(`${parts.t}.${raw}`).digest('hex');
  const a = Buffer.from(sig), b = Buffer.from(parts.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export default async (req) => {
  const raw = await req.text();
  if (!verify(raw, req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET)) return json({ error: 'Bad signature' }, 400);
  const ev = JSON.parse(raw), s = ev.data && ev.data.object;
  const key = s && s.metadata && s.metadata.booking_key;
  if (!key) return json({ ok: true });
  const store = getStore('bookings');
  const rec = await store.get(key, { type: 'json' });

  if (ev.type === 'checkout.session.completed' && s.payment_status === 'paid') {
    if (rec && rec.status === 'booked' && rec.session !== s.id) {
      await fetch('https://api.stripe.com/v1/refunds', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ payment_intent: s.payment_intent, reason: 'duplicate' })
      });
      console.warn('Double booking refunded', key, s.id);
      return json({ ok: true, refunded: true });
    }
    const details = (s.custom_fields || []).map((c) => c.text && c.text.value).filter(Boolean).join(' ');
    await store.setJSON(key, {
      status: 'booked', session: s.id, paid: s.amount_total, at: new Date().toISOString(),
      name: s.customer_details && s.customer_details.name, email: s.customer_details && s.customer_details.email,
      phone: s.customer_details && s.customer_details.phone, details, service: s.metadata.service, when: s.metadata.when
    });
    const [provider, , slot] = key.split('/');
    const day = s.metadata.when.split(' · ')[0];
    try {
      await sendBookingEmails({
        provider, service: s.metadata.service, date: day, slot: s.metadata.when.split(' · ')[1] || slot,
        name: s.customer_details && s.customer_details.name, email: s.customer_details && s.customer_details.email,
        phone: s.customer_details && s.customer_details.phone, details, paid: s.amount_total,
        ref: 'SQ-' + s.id.slice(-8).toUpperCase()
      });
    } catch (err) { console.error('Booking email failed', err && err.message); }
  }
  if (ev.type === 'checkout.session.expired' && rec && rec.status === 'held' && rec.session === s.id) await store.delete(key);
  return json({ ok: true });
};

export const config = { path: '/api/stripe-webhook' };
