import { getStore } from '@netlify/blobs';
import { json } from './_providers.mjs';

// POST /api/release { key, token } — a guest who backs out of checkout frees their slot straight away.
export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const store = getStore('bookings');
  const rec = b.key && (await store.get(b.key, { type: 'json' }));
  if (!rec || rec.status !== 'held' || !rec.token || rec.token !== b.token) return json({ ok: false });
  await fetch(`https://api.stripe.com/v1/checkout/sessions/${rec.session}/expire`, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }
  });
  const now = await store.get(b.key, { type: 'json' });
  if (now && now.status === 'held' && now.session === rec.session) await store.delete(b.key);
  return json({ ok: true });
};

export const config = { path: '/api/release' };
