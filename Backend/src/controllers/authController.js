import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { PendingRegistration } from '../models/PendingRegistration.js';
import { signToken } from '../utils/jwt.js';
import { AppError } from '../middleware/error.js';
import { registerSendOtpSchema, registerVerifyOtpSchema, loginSchema } from '../validation/schemas.js';
import { sendSignupOtpEmail } from '../services/mailService.js';

function otpDigits() {
  const len = Math.min(10, Math.max(4, Number(process.env.OTP_LENGTH) || 6));
  const min = 10 ** (len - 1);
  const max = 10 ** len; // crypto.randomInt upper bound is exclusive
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

/**
 * Step 1: validate details, store pending record, email OTP.
 */
export async function sendRegisterOtp(req, res, next) {
  try {
    const parsed = registerSendOtpSchema.safeParse(req.body);
    if (!parsed.success) return next(new AppError(parsed.error.errors.map((e) => e.message).join(', ')));

    const { name, email, phone, password } = parsed.data;

    const exists = await User.findOne({ email });
    if (exists) return next(new AppError('Email already registered', 409));

    if (phone) {
      const phoneTaken = await User.findOne({ phone });
      if (phoneTaken) return next(new AppError('Phone already in use', 409));
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const code = otpDigits();
    const otpHash = await bcrypt.hash(code, 10);

    const ttlMin = otpTtlMinutes();
    const expiresAt = new Date(Date.now() + ttlMin * 60 * 1000);

    await PendingRegistration.findOneAndDelete({ email });
    await PendingRegistration.create({
      email,
      name,
      phone: phone || '',
      passwordHash,
      otpHash,
      attempts: 0,
      expiresAt,
    });

    try {
      await sendSignupOtpEmail(email, code, name);
    } catch (mailErr) {
      await PendingRegistration.deleteMany({ email });
      console.error('[auth] send OTP email failed:', mailErr.message || mailErr);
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

/**
 * Step 2: verify OTP and create user.
 */
export async function verifyRegisterOtp(req, res, next) {
  try {
    const parsed = registerVerifyOtpSchema.safeParse(req.body);
    if (!parsed.success) return next(new AppError(parsed.error.errors.map((e) => e.message).join(', ')));

    const { email, code } = parsed.data;
    const pending = await PendingRegistration.findOne({ email });
    if (!pending) return next(new AppError('No pending signup for this email. Request a new code.', 404));

    if (pending.expiresAt.getTime() < Date.now()) {
      await PendingRegistration.deleteMany({ email });
      return next(new AppError('Code expired. Request a new one.', 400));
    }

    const maxAttempts = maxOtpAttempts();
    if (pending.attempts >= maxAttempts) {
      await PendingRegistration.deleteMany({ email });
      return next(new AppError('Too many failed attempts. Start signup again.', 429));
    }

    const match = await bcrypt.compare(code.trim(), pending.otpHash);
    if (!match) {
      pending.attempts += 1;
      await pending.save();
      return next(new AppError('Invalid verification code', 400));
    }

    const existing = await User.findOne({ email });
    if (existing) {
      await PendingRegistration.deleteMany({ email });
      return next(new AppError('Email already registered', 409));
    }

    if (pending.phone) {
      const phoneTaken = await User.findOne({ phone: pending.phone });
      if (phoneTaken) {
        await PendingRegistration.deleteMany({ email });
        return next(new AppError('Phone already in use', 409));
      }
    }

    const user = await User.create({
      name: pending.name,
      email: pending.email,
      phone: pending.phone || undefined,
      passwordHash: pending.passwordHash,
      role: 'customer',
      isVerified: true,
    });

    await PendingRegistration.deleteMany({ email });

    const token = signToken({ sub: user._id.toString(), role: user.role, email: user.email });
    const u = await User.findById(user._id).select('-passwordHash');
    res.status(201).json({ token, user: u });
  } catch (e) {
    next(e);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return next(new AppError(parsed.error.errors.map((e) => e.message).join(', ')));

    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) return next(new AppError('Invalid credentials', 401));

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return next(new AppError('Invalid credentials', 401));

    const token = signToken({ sub: user._id.toString(), role: user.role, email: user.email });
    const u = await User.findById(user._id).select('-passwordHash');
    res.json({ token, user: u });
  } catch (e) {
    next(e);
  }
}
