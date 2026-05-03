import { verifyToken } from '../utils/jwt.js';
import { AppError } from './error.js';

export function authenticateJWT(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('Unauthorized', 401));
  }
  const token = header.slice(7);
  try {
    const decoded = verifyToken(token);
    if (!decoded.sub || !decoded.role) {
      return next(new AppError('Invalid token', 401));
    }
    req.user = { id: decoded.sub, role: decoded.role, email: decoded.email };
    next();
  } catch {
    next(new AppError('Invalid or expired token', 401));
  }
}

export function optionalJWT(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next();
  const token = header.slice(7);
  try {
    const decoded = verifyToken(token);
    if (decoded.sub && decoded.role) {
      req.user = { id: decoded.sub, role: decoded.role, email: decoded.email };
    }
  } catch {
    /* ignore */
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Unauthorized', 401));
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Forbidden', 403));
    }
    next();
  };
}

export function authenticateGuestCheckoutJWT(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('Guest checkout verification required', 401));
  }
  try {
    const decoded = verifyToken(header.slice(7));
    if (decoded.typ !== 'guest_checkout' || !decoded.email) {
      return next(new AppError('Invalid checkout session', 401));
    }
    req.guestCheckout = { email: String(decoded.email).trim().toLowerCase() };
    next();
  } catch {
    next(new AppError('Checkout verification expired — confirm your email again', 401));
  }
}
