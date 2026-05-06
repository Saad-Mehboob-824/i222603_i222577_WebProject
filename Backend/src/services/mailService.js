import nodemailer from 'nodemailer';

function buildTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!host || !user || !pass) return null;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const DEFAULT_OTP_LOGO =
  'https://i.ibb.co/DHgwDZVh/Gemini-Generated-Image-huhri5huhri5huhr-removebg-preview.png';

/** Only allow https image URLs so `src` is safe and valid. */
function safeLogoSrc(url, fallback) {
  const raw = (url || '').trim() || fallback;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return fallback;
    return u.href;
  } catch {
    return fallback;
  }
}

function buildOtpHtml({ code, ttlMinutes, brandName, logoUrl, headline, intro }) {
  const safeCode = escapeHtml(code);
  const safeBrand = escapeHtml(brandName);
  const logoSrc = safeLogoSrc(logoUrl, DEFAULT_OTP_LOGO);
  const safeHeadline = escapeHtml(headline || 'Verify Your Identity');
  const safeIntro = escapeHtml(
    intro || 'Use the One-Time Password (OTP) below to complete your authentication:'
  );

  return `<div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; background-color: #f4f7f5; padding: 10px;">
  <div style="max-width: 420px; width: 100%; margin: auto; background: #ffffff; border-radius: 12px; padding: 20px 16px; text-align: center;">
    <img src="${logoSrc}" alt="${safeBrand}" style="width: 140px; margin-bottom: 16px;">
    <h2 style="color: #1f7a63; font-size: 20px; margin-bottom: 10px;">
      ${safeHeadline}
    </h2>
    <p style="color: #555; font-size: 13px; margin-bottom: 18px; line-height: 1.5;">
      ${safeIntro}
    </p>
    <div style="background: #e8f5f1; border: 1px dashed #1f7a63; border-radius: 8px; padding: 14px 10px; margin: 18px 0;">
      <span style="font-size: 24px; font-weight: bold; color: #1f7a63; letter-spacing: 3px; display: block;">
        ${safeCode}
      </span>
    </div>
    <p style="color: #777; font-size: 12px; margin-bottom: 16px;">
      This OTP is valid for <strong>${ttlMinutes} minutes</strong>.
    </p>
    <p style="color: #999; font-size: 11.5px; line-height: 1.6; margin-bottom: 18px;">
      Do not share this code with anyone. If you didn’t request this, you can safely ignore this email.<br>
      We will never ask for your OTP or login details.
    </p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;">
    <p style="color: #555; font-size: 12px;">
      Thanks for visiting <strong>${safeBrand}</strong>!
    </p>
  </div>
</div>`;
}

/**
 * @param {string} to
 * @param {string} code
 * @param {string} name
 */
export async function sendSignupOtpEmail(to, code, name) {
  const from =
    process.env.MAIL_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    '';
  if (!from) {
    throw new Error('MAIL_FROM or SMTP_USER must be set for outbound email');
  }

  const ttl = Number(process.env.OTP_TTL_MINUTES) || 15;
  const subject = process.env.SMTP_OTP_SUBJECT || 'Your GreenBasket verification code';
  const brandName = (process.env.MAIL_BRAND_NAME || 'GreenBasket').trim();
  const logoUrl = (process.env.MAIL_OTP_LOGO_URL || DEFAULT_OTP_LOGO).trim();

  const text = `Hi ${name},

Your verification code is: ${code}

This code expires in ${ttl} minutes. If you did not request this, you can ignore this email.

— ${brandName}`;

  const html = buildOtpHtml({
    code,
    ttlMinutes: ttl,
    brandName,
    logoUrl,
  });

  const transporter = buildTransporter();
  const allowConsole =
    process.env.SMTP_CONSOLE_FALLBACK === 'true' && process.env.NODE_ENV !== 'production';

  if (!transporter) {
    if (allowConsole) {
      console.warn(`[mail] SMTP not configured; console fallback OTP for ${to}: ${code}`);
      return;
    }
    throw new Error('Email service is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS)');
  }

  await transporter.sendMail({ from, to, subject, text, html });
}

/**
 * Guest checkout email verification (OTP only; no signup).
 */
export async function sendGuestCheckoutOtpEmail(to, code) {
  const from =
    process.env.MAIL_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    '';
  if (!from) {
    throw new Error('MAIL_FROM or SMTP_USER must be set for outbound email');
  }

  const ttl = Number(process.env.OTP_TTL_MINUTES) || 15;
  const subject = process.env.SMTP_GUEST_CHECKOUT_SUBJECT?.trim() || 'Confirm your checkout — verification code';
  const brandName = (process.env.MAIL_BRAND_NAME || 'GreenBasket').trim();
  const logoUrl = (process.env.MAIL_OTP_LOGO_URL || DEFAULT_OTP_LOGO).trim();

  const text = `Your checkout verification code is: ${code}

This code expires in ${ttl} minutes. If you did not try to place an order, you can ignore this email.

— ${brandName}`;

  const html = buildOtpHtml({
    code,
    ttlMinutes: ttl,
    brandName,
    logoUrl,
    headline: 'Confirm your email',
    intro: 'Use this code to finish placing your order as a guest:',
  });

  const transporter = buildTransporter();
  const allowConsole =
    process.env.SMTP_CONSOLE_FALLBACK === 'true' && process.env.NODE_ENV !== 'production';

  if (!transporter) {
    if (allowConsole) {
      console.warn(`[mail] SMTP not configured; console fallback guest OTP for ${to}: ${code}`);
      return;
    }
    throw new Error('Email service is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS)');
  }

  await transporter.sendMail({ from, to, subject, text, html });
}
