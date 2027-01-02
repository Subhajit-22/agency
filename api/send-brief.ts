import nodemailer from 'nodemailer';

interface BriefPayload {
  name?: string;
  email?: string;
  phone?: string;
  service?: string;
  budget?: string;
  message?: string;
  recipient?: string;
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
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  let body: BriefPayload = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  } catch {
    res.status(400).json({ ok: false, error: 'Invalid JSON payload' });
    return;
  }

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim() || 'Not provided';
  const service = String(body.service || '').trim() || 'General Inquiry';
  const budget = String(body.budget || '').trim() || 'Not specified';
  const message = String(body.message || '').trim();

  if (name.length < 2 || !email.includes('@') || message.length < 5) {
    res.status(400).json({ ok: false, error: 'Please provide name, valid email, and message.' });
    return;
  }

  const recipient = process.env.BRIEF_RECIPIENT_EMAIL || 'vyshual.service@gmail.com';
  const gmailUser = process.env.GMAIL_USER || recipient;
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const web3Key = process.env.WEB3FORMS_ACCESS_KEY || '';

  // Primary: Direct Gmail SMTP via App Password (zero third-party middleman)
  if (gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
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
      const msg = err instanceof Error ? err.message : 'SMTP error';
      console.error('Gmail SMTP failed:', msg);
      res.status(502).json({ ok: false, error: msg });
      return;
    }
  }

  // Fallback: Web3Forms (free Cloudflare-backed endpoint)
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
      res.status(502).json({ ok: false, error: data.message || 'Web3Forms failed' });
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Web3Forms error';
      res.status(502).json({ ok: false, error: msg });
      return;
    }
  }

  res.status(503).json({
    ok: false,
    needsSetup: true,
    error: 'Email transport not configured yet (add GMAIL_APP_PASSWORD or WEB3FORMS_ACCESS_KEY in Vercel env vars).',
  });
}
