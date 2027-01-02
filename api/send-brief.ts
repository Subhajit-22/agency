import nodemailer from 'nodemailer';

interface BriefPayload {
  name?: string;
  email?: string;
  phone?: string;
  service?: string;
  budget?: string;
  message?: string;
  website?: string; // honeypot field — humans leave empty
}

const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map<string, number[]>();

const ALLOWED_ORIGINS = [
  'https://vyshual.vercel.app',
  'https://agency-phi-teal.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
];

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,63}$/;

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true; // allow same-origin server/curl checks without Origin header
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  // Allow Vercel preview deployments for this project
  if (/^https:\/\/(vyshual|agency)(-[a-z0-9-]+)?\.vercel\.app$/i.test(origin)) return true;
  return false;
}

function getClientIp(req: any): string {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.length > 0) return realIp.trim();
  return 'unknown';
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  // Keep memory bounded across warm containers
  if (rateBuckets.size > 500) {
    for (const [k, times] of rateBuckets.entries()) {
      if (times.every((t) => now - t >= RATE_WINDOW_MS)) rateBuckets.delete(k);
    }
  }
  return true;
}

/** Strip CR/LF control characters to prevent SMTP header injection */
function sanitizeHeader(value: string, maxLen: number): string {
  return value.replace(/[\r\n\t\0]+/g, ' ').trim().slice(0, maxLen);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const origin = req.headers?.origin;
  if (!isAllowedOrigin(origin)) {
    res.status(403).json({ ok: false, error: 'Forbidden origin' });
    return;
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(ip)) {
    res.status(429).json({
      ok: false,
      error: 'Too many briefs submitted recently. Please try again in a few minutes.',
    });
    return;
  }

  let body: BriefPayload = {};
  try {
    if (typeof req.body === 'string') {
      if (req.body.length > 16_000) {
        res.status(413).json({ ok: false, error: 'Request too large' });
        return;
      }
      body = JSON.parse(req.body);
    } else {
      body = req.body || {};
    }
  } catch {
    res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
    return;
  }

  // Honeypot trap: bots that fill hidden "website" field get silent 200 without sending email
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    res.status(200).json({ ok: true, method: 'filtered' });
    return;
  }

  const name = sanitizeHeader(String(body.name || ''), 100);
  const email = sanitizeHeader(String(body.email || ''), 120);
  const phone = sanitizeHeader(String(body.phone || ''), 30) || 'Not provided';
  const service = sanitizeHeader(String(body.service || ''), 80) || 'General Inquiry';
  const budget = sanitizeHeader(String(body.budget || ''), 60) || 'Not specified';
  const message = String(body.message || '').replace(/\0/g, '').trim().slice(0, 2000);

  if (name.length < 2 || !EMAIL_RE.test(email) || message.length < 5) {
    res.status(400).json({
      ok: false,
      error: 'Please provide a valid name, email address, and project brief.',
    });
    return;
  }

  const recipient = process.env.BRIEF_RECIPIENT_EMAIL || 'vyshual.service@gmail.com';
  const gmailUser = process.env.GMAIL_USER || recipient;
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const web3Key = process.env.WEB3FORMS_ACCESS_KEY || '';

  // Primary: Direct Gmail SMTP via App Password
  if (gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: gmailUser, pass: gmailPass },
      });

      const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#EFE6D8; padding:24px; color:#0D0B0A;">
          <div style="max-width:600px; margin:0 auto; background:#0D0B0A; color:#F7F2EA; border-radius:20px; overflow:hidden; border:2px solid #C22F4A;">
            <div style="background:#C22F4A; padding:18px 24px;">
              <p style="margin:0; font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#F7F2EA;">VYSHUAL® · NEW PROJECT BRIEF</p>
              <h1 style="margin:6px 0 0; font-size:22px; color:#F7F2EA;">${escapeHtml(service)}</h1>
            </div>
            <div style="padding:24px;">
              <table style="width:100%; border-collapse:collapse; font-size:14px;">
                <tr>
                  <td style="padding:8px 0; color:#DE4A64; width:120px; font-weight:600;">Client</td>
                  <td style="padding:8px 0; color:#F7F2EA;">${escapeHtml(name)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0; color:#DE4A64; font-weight:600;">Email</td>
                  <td style="padding:8px 0; color:#F7F2EA;"><a href="mailto:${escapeHtml(email)}" style="color:#F7F2EA;">${escapeHtml(email)}</a></td>
                </tr>
                <tr>
                  <td style="padding:8px 0; color:#DE4A64; font-weight:600;">Phone</td>
                  <td style="padding:8px 0; color:#F7F2EA;">${escapeHtml(phone)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0; color:#DE4A64; font-weight:600;">Budget</td>
                  <td style="padding:8px 0; color:#F7F2EA;">${escapeHtml(budget)}</td>
                </tr>
              </table>
              <div style="margin-top:20px; padding:16px; background:#161211; border:1px solid #382F2B; border-radius:12px;">
                <p style="margin:0 0 8px; font-size:11px; text-transform:uppercase; letter-spacing:1.5px; color:#DE4A64;">Project Brief</p>
                <p style="margin:0; font-size:14px; line-height:1.6; white-space:pre-wrap; color:#EFE6D8;">${escapeHtml(message)}</p>
              </div>
              <p style="margin:18px 0 0; font-size:12px; color:#93847B;">Hit Reply to respond directly to ${escapeHtml(name)} (${escapeHtml(email)}).</p>
            </div>
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: `"VYSHUAL Website" <${gmailUser}>`,
        to: recipient,
        replyTo: email,
        subject: `New VYSHUAL Brief — ${service} (${name})`,
        text: `Client: ${name}\nEmail: ${email}\nPhone: ${phone}\nService: ${service}\nBudget: ${budget}\n\n${message}`,
        html,
      });

      res.status(200).json({ ok: true, method: 'gmail-smtp' });
      return;
    } catch (err) {
      // Log internally, never leak raw SMTP server errors to clients
      console.error('Gmail SMTP failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({ ok: false, error: 'Unable to deliver email right now.' });
      return;
    }
  }

  // Optional fallback: Web3Forms
  if (web3Key) {
    try {
      const wfRes = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: web3Key,
          subject: `New VYSHUAL Brief — ${service} (${name})`,
          from_name: 'VYSHUAL Website',
          replyto: email,
          name,
          email,
          phone,
          service,
          budget,
          message,
        }),
      });
      const data = await wfRes.json();
      if (wfRes.ok && data.success) {
        res.status(200).json({ ok: true, method: 'web3forms' });
        return;
      }
      res.status(502).json({ ok: false, error: 'Unable to deliver email right now.' });
      return;
    } catch (err) {
      console.error('Web3Forms failed:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({ ok: false, error: 'Unable to deliver email right now.' });
      return;
    }
  }

  res.status(503).json({ ok: false, error: 'Email transport not configured.' });
}
