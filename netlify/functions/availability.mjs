import { getStore } from '@netlify/blobs';
import { PROVIDERS, json } from './_providers.mjs';

// GET /api/availability?provider=makeup-1 -> { taken: { '2026-12-23': ['evening'] } }
export default async (req) => {
  const id = new URL(req.url).searchParams.get('provider');
  if (!PROVIDERS[id]) return json({ error: 'Unknown provider' }, 404);
  const store = getStore('bookings');
  const { blobs } = await store.list({ prefix: id + '/' });
  const now = Date.now(), taken = {};
  for (const b of blobs) {
    const rec = await store.get(b.key, { type: 'json' });
    if (!rec) continue;
    if (rec.status === 'booked' || (rec.status === 'held' && rec.exp > now)) {
      const [, date, slot] = b.key.split('/');
      (taken[date] = taken[date] || []).push(slot);
    }
  }
  return json({ taken });
};

export const config = { path: '/api/availability' };
