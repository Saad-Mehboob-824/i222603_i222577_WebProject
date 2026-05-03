import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { PendingGuestCheckout } from '../models/PendingGuestCheckout.js';
import { signGuestCheckoutToken } from '../utils/jwt.js';
import { AppError } from '../middleware/error.js';
import { guestCheckoutSendOtpSchema, registerVerifyOtpSchema } from '../validation/schemas.js';
import { sendGuestCheckoutOtpEmail } from '../services/mailService.js';

function otpDigits() {
  const len = Math.min(10, Math.max(4, Number(process.env.OTP_LENGTH) || 6));
  const min = 10 ** (len - 1);
  const max = 10 ** len;
  const n = crypto.randomInt(min, max);
  return String(n);
}

function otpTtlMinutes() {
  const m = Number(process.env.OTP_TTL_MINUTES);
  return Number.isFinite(m) && m > 0 && m <= 60 ? m : 15;
}

function maxOtpAttempts() {
  const n = Number(process.env.OTP_MAX_ATTEMPTS);
  return Number.isFinite(n) && n > 0 && n <= 20 ? n : 8;
}

export async function sendGuestCheckoutOtp(req, res, next) {
  try {
    const parsed = guestCheckoutSendOtpSchema.safeParse(req.body);
    if (!parsed.success)
      return next(new AppError(parsed.error.errors.map((e) => e.message).join(', ')));

    const { email } = parsed.data;
    const code = otpDigits();
    const otpHash = await bcrypt.hash(code, 10);
    const ttlMin = otpTtlMinutes();
    const expiresAt = new Date(Date.now() + ttlMin * 60 * 1000);

    await PendingGuestCheckout.findOneAndDelete({ email });
    await PendingGuestCheckout.create({
      email,
      otpHash,
      attempts: 0,
      expiresAt,
    });

    try {
      await sendGuestCheckoutOtpEmail(email, code);
    } catch (mailErr) {
      await PendingGuestCheckout.deleteMany({ email });
      console.error('[guest-checkout] send OTP email failed:', mailErr.message || mailErr);
      return next(new AppError('Could not send verification email. Check SMTP settings.', 503));
    }

    res.status(200).json({
      ok: true,
      message: 'Verification code sent to your email.',
      expiresInMinutes: ttlMin,
    });
  } catch (e) {
    next(e);
  }
}

export async function verifyGuestCheckoutOtp(req, res, next) {
  try {
    const parsed = registerVerifyOtpSchema.safeParse(req.body);
    if (!parsed.success)
      return next(new AppError(parsed.error.errors.map((e) => e.message).join(', ')));

    const { email, code } = parsed.data;
    const pending = await PendingGuestCheckout.findOne({ email });
    if (!pending)
      return next(new AppError('No pending verification for this email. Request a new code.', 404));

    if (pending.expiresAt.getTime() < Date.now()) {
      await PendingGuestCheckout.deleteMany({ email });
      return next(new AppError('Code expired. Request a new one.', 400));
    }

    const maxAttempts = maxOtpAttempts();
    if (pending.attempts >= maxAttempts) {
      await PendingGuestCheckout.deleteMany({ email });
      return next(new AppError('Too many failed attempts. Request a new code.', 429));
    }

    const match = await bcrypt.compare(code.trim(), pending.otpHash);
    if (!match) {
      pending.attempts += 1;
      await pending.save();
      return next(new AppError('Invalid verification code', 400));
    }

    await PendingGuestCheckout.deleteMany({ email });
    const guestCheckoutToken = signGuestCheckoutToken(email);
    res.status(200).json({
      ok: true,
      guestCheckoutToken,
      email: String(email).trim().toLowerCase(),
    });
  } catch (e) {
    next(e);
  }
}
