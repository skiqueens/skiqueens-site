import nodemailer from 'nodemailer';
import { PROVIDERS, TERMS } from './_providers.mjs';

// Sends from hello@skiqueens.co.uk through Google Workspace.
// Netlify env: SMTP_USER (the Workspace login, e.g. arina@skiqueens.co.uk) and SMTP_PASS (a Google app password).
const FROM = 'Ski Queens <hello@skiqueens.co.uk>';
const SITE = 'https://skiqueens.co.uk';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = (cents) => '€' + (cents / 100).toLocaleString('en-GB', { minimumFractionDigits: cents % 100 ? 2 : 0 });

function shell(title, inner) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head>
<body style="margin:0;background:#FBF6F1;font-family:'Helvetica Neue',Arial,sans-serif;color:#373737">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBF6F1"><tr><td align="center" style="padding:32px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff">
<tr><td align="center" style="padding:34px 30px 26px;border-bottom:1px solid #E6DDD5"><img src="${SITE}/images/ski-queens-logo.png" alt="Ski Queens" width="190" style="display:block;width:190px;height:auto"></td></tr>
${inner}
<tr><td style="background:#4A1920;color:#ffffff;padding:26px 34px;font-size:13px;line-height:1.7" align="center">
Questions or changes: <a href="mailto:hello@skiqueens.co.uk" style="color:#ffffff">hello@skiqueens.co.uk</a><br>
<a href="${SITE}" style="color:#E3C9CC;text-decoration:none;letter-spacing:2px;font-size:11px">SKIQUEENS.CO.UK</a>
</td></tr></table></td></tr></table></body></html>`;
}
const row = (k, v) => `<tr><td style="padding:11px 0;border-bottom:1px solid #E6DDD5;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#6B6B6B;width:38%;vertical-align:top">${esc(k)}</td><td style="padding:11px 0;border-bottom:1px solid #E6DDD5;font-size:15px;color:#373737">${v}</td></tr>`;
const h2 = (t) => `<p style="margin:30px 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:21px;color:#4A1920">${t}</p>`;

export function clientEmail(b) {
  const a = PROVIDERS[b.provider].contact;
  const first = (b.name || '').split(' ')[0];
  const inner = `<tr><td><img src="${SITE}/images/site/booking-thank-you-wide.jpg" alt="" width="600" style="display:block;width:100%;max-width:600px;height:auto"></td></tr>
<tr><td style="padding:34px 34px 10px">
<p style="margin:0 0 6px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#6B6B6B">Booking confirmed</p>
<p style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.2;color:#373737">Thank you${first ? ', ' + esc(first) : ''}.</p>
<p style="margin:0;font-size:15px;line-height:1.7">Your make-up booking in Courchevel is confirmed and paid in full. Here are your booking details and your artist's contact.</p>
${h2('Your booking')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${row('Service', esc(b.service))}${row('Date', esc(b.date))}${row('Time', esc(b.slot))}${row('Location', esc(b.details || 'Your chalet, Courchevel'))}${row('Paid', eur(b.paid))}${row('Reference', esc(b.ref))}
</table>
${h2('Your artist')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBF6F1"><tr><td style="padding:20px 22px;font-size:15px;line-height:1.8">
<b style="font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:normal;color:#4A1920">${esc(a.name)}</b><br>
${a.phone ? `Phone and WhatsApp: <a href="tel:${esc(a.phone.replace(/\s/g, ''))}" style="color:#6D1F33">${esc(a.phone)}</a><br>` : ''}${a.email ? `Email: <a href="mailto:${esc(a.email)}" style="color:#6D1F33">${esc(a.email)}</a><br>` : ''}
Please contact ${esc(a.name)} directly to confirm the exact time of your appointment.
</td></tr></table>
${h2('Terms and conditions')}
<ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.75;color:#6B6B6B">
<li>Your booking has been paid in full.</li>
<li>${esc(TERMS)}</li>
<li>Hair styling (soft waves) can be added for a small supplement, by arrangement with your artist.</li>
<li>To change or cancel your booking, please email <a href="mailto:hello@skiqueens.co.uk" style="color:#6D1F33">hello@skiqueens.co.uk</a> with your reference.</li>
<li>Your artist is an independent professional selected by Ski Queens. Our full terms apply: <a href="${SITE}/#terms" style="color:#6D1F33">skiqueens.co.uk/#terms</a>.</li>
</ul>
<p style="margin:30px 0 34px;font-size:15px;line-height:1.7">We hope you have a wonderful time in Courchevel.<br><br>Warm wishes,<br><span style="font-family:Georgia,'Times New Roman',serif;font-size:19px;color:#4A1920">Ski Queens</span></p>
</td></tr>`;
  return { subject: `Your make-up booking is confirmed · ${b.date}`, html: shell('Booking confirmed', inner) };
}

export function artistEmail(b) {
  const a = PROVIDERS[b.provider].contact;
  const inner = `<tr><td style="padding:34px">
<p style="margin:0 0 6px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#6B6B6B">New booking · paid</p>
<p style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:28px;color:#373737">Hello ${esc(a.name)},</p>
<p style="margin:0 0 10px;font-size:15px;line-height:1.7">You have a new booking through Ski Queens. The client has your contact details and will be in touch to confirm the time.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${row('Service', esc(b.service))}${row('Date', esc(b.date))}${row('Time', esc(b.slot))}${row('Client', esc(b.name))}${row('Phone', esc(b.phone || '—'))}${row('Email', esc(b.email || '—'))}${row('Chalet and time', esc(b.details || '—'))}${row('Reference', esc(b.ref))}
</table>
<p style="margin:26px 0 0;font-size:15px;line-height:1.7">Warm wishes,<br>Ski Queens</p>
</td></tr>`;
  return { subject: `New booking: ${b.service}, ${b.date} (${b.slot})`, html: shell('New booking', inner) };
}

export async function sendBookingEmails(b) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) { console.warn('Email not configured: SMTP_USER / SMTP_PASS missing'); return; }
  const t = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  const a = PROVIDERS[b.provider].contact, c = clientEmail(b);
  // Client confirmation, with a hidden copy to Ski Queens.
  if (b.email) await t.sendMail({ from: FROM, to: b.email, bcc: 'hello@skiqueens.co.uk', replyTo: 'hello@skiqueens.co.uk', subject: c.subject, html: c.html });
  // Booking alert to the artist.
  if (a.email) { const m = artistEmail(b); await t.sendMail({ from: FROM, to: a.email, replyTo: 'hello@skiqueens.co.uk', subject: m.subject, html: m.html }); }
}
