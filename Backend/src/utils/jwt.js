import jwt from 'jsonwebtoken';

export function signToken(payload) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(payload, secret, { expiresIn });
}

export function verifyToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  return jwt.verify(token, secret);
}

/** Short-lived token after guest email OTP — used only for POST /api/orders/guest */
export function signGuestCheckoutToken(email) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not set');
  const mins = Number(process.env.GUEST_CHECKOUT_JWT_MINUTES);
  const expiresIn = Number.isFinite(mins) && mins > 5 && mins <= 120 ? `${mins}m` : '30m';
  return jwt.sign(
    { typ: 'guest_checkout', email: String(email).trim().toLowerCase() },
    secret,
    { expiresIn }
  );
}
