import { Coupon } from '../models/Coupon.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { AppError } from '../middleware/error.js';

export async function findActiveCoupon(code) {
  if (!code) return null;
  const c = await Coupon.findOne({ code: code.toUpperCase().trim() });
  if (!c || !c.isActive) return null;
  if (c.expiresAt && c.expiresAt < new Date()) return null;
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return null;
  return c;
}

export async function validateCouponForUser(coupon, userId) {
  if (!coupon) throw new AppError('Invalid coupon', 400);
  const userUses = await Order.countDocuments({ userId, couponCode: coupon.code });
  if (userUses >= (coupon.usagePerUser ?? 1)) {
    throw new AppError('Coupon usage limit reached for this account', 400);
  }
}

export async function validateCouponForGuest(coupon, guestEmail) {
  if (!coupon) throw new AppError('Invalid coupon', 400);
  const normalized = String(guestEmail || '').trim().toLowerCase();
  if (!normalized) throw new AppError('Invalid coupon context', 400);
  const uses = await Order.countDocuments({
    guestEmail: normalized,
    couponCode: coupon.code,
  });
  if (uses >= (coupon.usagePerUser ?? 1)) {
    throw new AppError('Coupon usage limit reached for this email', 400);
  }
}

export async function computeCouponDiscount(coupon, subtotal, items, deliveryFee) {
  if (coupon.minOrderAmount > subtotal) {
    throw new AppError('Order subtotal below coupon minimum', 400);
  }

  const catIds = (coupon.applicableCategories || []).map((id) => id.toString());
  let applicableSubtotal = subtotal;
  if (catIds.length > 0) {
    const productIds = items.map((i) => i.productId);
    const products = await Product.find({ _id: { $in: productIds } }).select('categoryId');
    const map = new Map(products.map((p) => [p._id.toString(), p.categoryId.toString()]));
    applicableSubtotal = items.reduce((sum, line) => {
      const cid = map.get(line.productId.toString());
      if (cid && catIds.includes(cid)) {
        return sum + line.subtotal;
      }
      return sum;
    }, 0);
    if (applicableSubtotal <= 0) throw new AppError('Coupon not applicable to cart categories', 400);
  }

  let discountAmount = 0;
  let newDeliveryFee = deliveryFee;

  if (coupon.type === 'percent') {
    const base = catIds.length > 0 ? applicableSubtotal : subtotal;
    discountAmount = Math.floor((base * coupon.value) / 100);
    if (coupon.maxDiscount != null) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
  } else if (coupon.type === 'fixed') {
    const base = catIds.length > 0 ? applicableSubtotal : subtotal;
    discountAmount = Math.min(coupon.value, base);
  } else if (coupon.type === 'free_shipping') {
    newDeliveryFee = 0;
  }

  return { discountAmount, newDeliveryFee };
}

export async function incrementCouponUsed(code, session = null) {
  const upper = String(code).toUpperCase().trim();
  let q = Coupon.updateOne({ code: upper }, { $inc: { usedCount: 1 } });
  if (session) q = q.session(session);
  await q;
}
