import { Coupon } from '../models/Coupon.js';
import { findActiveCoupon } from '../services/couponService.js';
import { AppError } from '../middleware/error.js';

export async function validateCouponPublic(req, res, next) {
  try {
    const code = String(req.query.code || '').trim();
    if (!code) return next(new AppError('code query required', 400));
    const c = await findActiveCoupon(code);
    if (!c) return res.json({ valid: false, reason: 'not_found' });

    const subtotalQ = req.query.subtotal;
    if (subtotalQ !== undefined && subtotalQ !== '') {
      const s = Number(subtotalQ);
      if (
        !Number.isNaN(s) &&
        c.minOrderAmount != null &&
        s < Number(c.minOrderAmount)
      ) {
        return res.json({
          valid: false,
          reason: 'below_minimum',
          minOrderAmount: c.minOrderAmount,
        });
      }
    }

    res.json({
      valid: true,
      code: c.code,
      type: c.type,
      value: c.value,
      minOrderAmount: c.minOrderAmount,
      maxDiscount: c.maxDiscount,
      expiresAt: c.expiresAt,
      applicableCategories: c.applicableCategories,
    });
  } catch (e) {
    next(e);
  }
}

export async function listCouponsAdmin(req, res, next) {
  try {
    const data = await Coupon.find().sort({ code: 1 });
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function getCouponAdmin(req, res, next) {
  try {
    const c = await Coupon.findById(req.params.id);
    if (!c) return next(new AppError('Not found', 404));
    res.json(c);
  } catch (e) {
    next(e);
  }
}

export async function createCouponAdmin(req, res, next) {
  try {
    const body = { ...req.body };
    if (body.code) body.code = String(body.code).toUpperCase().trim();
    const c = await Coupon.create(body);
    res.status(201).json(c);
  } catch (e) {
    next(e);
  }
}

export async function updateCouponAdmin(req, res, next) {
  try {
    const c = await Coupon.findById(req.params.id);
    if (!c) return next(new AppError('Not found', 404));
    const fields = [
      'code',
      'type',
      'value',
      'minOrderAmount',
      'maxDiscount',
      'usageLimit',
      'usagePerUser',
      'usedCount',
      'applicableCategories',
      'expiresAt',
      'isActive',
    ];
    for (const k of fields) {
      if (req.body[k] !== undefined) c[k] = req.body[k];
    }
    if (req.body.code) c.code = String(req.body.code).toUpperCase().trim();
    await c.save();
    res.json(c);
  } catch (e) {
    next(e);
  }
}

export async function deleteCouponAdmin(req, res, next) {
  try {
    const c = await Coupon.findByIdAndDelete(req.params.id);
    if (!c) return next(new AppError('Not found', 404));
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
}
