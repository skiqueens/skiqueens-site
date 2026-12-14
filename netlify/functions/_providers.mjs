// Bookable providers. Prices are what the guest pays (provider rate + Ski Queens 20%), in euro cents.
// To update Katerina's free dates, edit `dates` here AND in index.html (SV['Make-up'], id makeup-1).
// The artist's name stays off the site and the checkout; the client receives her details after payment.
export const PROVIDERS = {
  'makeup-1': {
    name: 'Katerina', // internal only — never shown to guests
    public: 'your Ski Queens make-up artist',
    category: 'Make-up',
    dates: ['2026-12-14','2026-12-15','2026-12-16','2026-12-23','2026-12-24','2026-12-25','2026-12-26'],
    slots: { morning: 'Morning', evening: 'Evening' },
    services: {
      day:      { name: 'Day make-up',             amount: 22000 },
      evening:  { name: 'Evening make-up',         amount: 27000 },
      bridal:   { name: 'Bridal make-up',          amount: 36000 },
      trial:    { name: 'Bridal trial',            amount: 22000 },
      newyear:  { name: 'New Year’s Eve make-up', amount: 36000 }
    }
  }
};

export const TERMS = 'Cancellation: more than 7 days before your booking, full refund. 2 to 7 days before, 50% refund. Within 48 hours, no refund. If your artist has to cancel, you receive a full refund and we will do our best to find you a replacement.';

export function todayParis() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
}

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
