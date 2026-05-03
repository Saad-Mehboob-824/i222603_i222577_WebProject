import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Product } from '../models/Product.js';
import { Cart } from '../models/Cart.js';
import { AppError } from '../middleware/error.js';
import { nextOrderNumber } from './orderNumberService.js';
import { validateCartStock, resolveGuestCheckoutItems } from './cartService.js';
import {
  findActiveCoupon,
  validateCouponForUser,
  validateCouponForGuest,
  computeCouponDiscount,
  incrementCouponUsed,
} from './couponService.js';

function findVariant(product, variantId) {
  return product.variants?.find((v) => v.variantId === variantId);
}

function buildOrderItems(cartItems) {
  return cartItems.map((line) => {
    const subtotal = line.price * line.quantity;
    return {
      productId: line.productId,
      name: line.name,
      image: line.image,
      price: line.price,
      quantity: line.quantity,
      size: line.size,
      color: line.color,
      variantId: line.variantId,
      subtotal,
    };
  });
}

async function decrementStocks(items, session = null) {
  for (const line of items) {
    let q = Product.findById(line.productId);
    if (session) q = q.session(session);
    const product = await q;
    if (!product) throw new AppError('Product missing during stock update', 500);
    const v = findVariant(product, line.variantId);
    if (!v || v.stock < line.quantity) throw new AppError('Stock changed, please retry', 409);
    v.stock -= line.quantity;
    product.stock = Math.max(0, (product.stock || 0) - line.quantity);
    product.soldCount = (product.soldCount || 0) + line.quantity;
    await product.save(session ? { session } : {});
  }
}

export async function createOrderFromCart(userId, payload) {
  const {
    shippingAddress,
    paymentMethod,
    deliverySlot = '',
    notes = '',
    couponCode = '',
    deliveryFee = 0,
    tax = 0,
  } = payload;

  if (!shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.province) {
    throw new AppError('shippingAddress incomplete', 400);
  }
  if (!paymentMethod) throw new AppError('paymentMethod required', 400);

  // Standalone MongoDB (no replica set) does not support multi-document transactions.
  // Run without a session so local/dev single-node clusters work. For strict atomicity
  // in production, use MongoDB Atlas replica set or a self-hosted replica set and
  // wrap this flow in startSession + transaction.
  const cart = await Cart.findOne({ userId });
  if (!cart || !cart.items.length) throw new AppError('Cart is empty', 400);

  await validateCartStock(cart, null);

  const items = buildOrderItems(cart.items);
  const subtotal = items.reduce((s, i) => s + i.subtotal, 0);

  let discount = 0;
  let fee = Number(deliveryFee) || 0;
  const appliedCode = (couponCode || cart.couponCode || '').trim();
  let appliedCoupon = null;

  if (appliedCode) {
    const coupon = await findActiveCoupon(appliedCode);
    if (coupon) {
      await validateCouponForUser(coupon, userId);
      const computed = await computeCouponDiscount(coupon, subtotal, items, fee);
      discount = computed.discountAmount;
      fee = computed.newDeliveryFee;
      appliedCoupon = coupon;
    }
  }

  const total = Math.max(0, subtotal - discount + fee + (Number(tax) || 0));

  const orderNumber = await nextOrderNumber(null);
  const now = new Date();
  const order = new Order({
    orderNumber,
    userId,
    items,
    shippingAddress,
    paymentMethod,
    paymentStatus: 'pending',
    orderStatus: 'placed',
    deliverySlot,
    subtotal,
    discount,
    deliveryFee: fee,
    tax: Number(tax) || 0,
    total,
    couponCode: appliedCode,
    notes,
    statusHistory: [{ status: 'placed', timestamp: now, note: 'Order placed' }],
  });
  await order.save();

  await decrementStocks(items, null);

  await Payment.create([
    {
      orderId: order._id,
      userId,
      method: paymentMethod,
      amount: total,
      currency: 'PKR',
      status: 'pending',
    },
  ]);

  if (appliedCoupon) {
    await incrementCouponUsed(appliedCoupon.code, null);
  }

  await Cart.findOneAndUpdate(
    { userId },
    { items: [], couponCode: '', updatedAt: new Date() }
  );

  return order;
}

/** Guest checkout: OTP-JWT establishes email; cart lines are supplied and re-priced server-side. */
export async function createGuestOrder(guestEmail, payload) {
  const normalizedEmail = String(guestEmail || '').trim().toLowerCase();
  if (!normalizedEmail) throw new AppError('Guest email missing', 400);

  const {
    shippingAddress,
    paymentMethod,
    deliverySlot = '',
    notes = '',
    couponCode = '',
    deliveryFee = 0,
    tax = 0,
    items: rawItems,
  } = payload;

  if (!shippingAddress?.line1 || !shippingAddress?.city || !shippingAddress?.province) {
    throw new AppError('shippingAddress incomplete', 400);
  }
  if (!paymentMethod) throw new AppError('paymentMethod required', 400);

  const cartLike = await resolveGuestCheckoutItems(rawItems);
  if (!cartLike.items.length) throw new AppError('Cart is empty', 400);

  await validateCartStock(cartLike, null);

  const items = buildOrderItems(cartLike.items);
  const subtotal = items.reduce((s, i) => s + i.subtotal, 0);

  let discount = 0;
  let fee = Number(deliveryFee) || 0;
  const appliedCode = (couponCode || '').trim();
  let appliedCoupon = null;

  if (appliedCode) {
    const coupon = await findActiveCoupon(appliedCode);
    if (coupon) {
      await validateCouponForGuest(coupon, normalizedEmail);
      const computed = await computeCouponDiscount(coupon, subtotal, items, fee);
      discount = computed.discountAmount;
      fee = computed.newDeliveryFee;
      appliedCoupon = coupon;
    }
  }

  const total = Math.max(0, subtotal - discount + fee + (Number(tax) || 0));

  const orderNumber = await nextOrderNumber(null);
  const now = new Date();
  const order = new Order({
    orderNumber,
    userId: null,
    guestEmail: normalizedEmail,
    items,
    shippingAddress,
    paymentMethod,
    paymentStatus: 'pending',
    orderStatus: 'placed',
    deliverySlot,
    subtotal,
    discount,
    deliveryFee: fee,
    tax: Number(tax) || 0,
    total,
    couponCode: appliedCode,
    notes,
    statusHistory: [{ status: 'placed', timestamp: now, note: 'Guest order placed' }],
  });
  await order.save();

  await decrementStocks(items, null);

  await Payment.create([
    {
      orderId: order._id,
      userId: null,
      guestEmail: normalizedEmail,
      method: paymentMethod,
      amount: total,
      currency: 'PKR',
      status: 'pending',
    },
  ]);

  if (appliedCoupon) {
    await incrementCouponUsed(appliedCoupon.code, null);
  }

  return order;
}

export async function listOrdersForUser(userId, query) {
  const { page = 1, limit = 20 } = query;
  const skip = (Number(page) - 1) * Number(limit);
  const [data, total] = await Promise.all([
    Order.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Order.countDocuments({ userId }),
  ]);
  return { data, total, page: Number(page), limit: Number(limit) };
}

export async function listAllOrders(query) {
  const { page = 1, limit = 20, orderStatus, paymentStatus } = query;
  const filter = {};
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  const skip = (Number(page) - 1) * Number(limit);
  const [data, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Order.countDocuments(filter),
  ]);
  return { data, total, page: Number(page), limit: Number(limit) };
}

export async function getOrderById(id, user) {
  const order = await Order.findById(id);
  if (!order) return null;
  if (user.role !== 'admin') {
    const ownerId = order.userId?.toString();
    if (!ownerId || ownerId !== user.id) return null;
  }
  return order;
}

export async function updateOrderAdmin(id, patch) {
  const allowed = [
    'paymentStatus',
    'orderStatus',
    'deliverySlot',
    'notes',
  ];
  const update = {};
  for (const k of allowed) {
    if (patch[k] !== undefined) update[k] = patch[k];
  }
  const order = await Order.findById(id);
  if (!order) return null;

  if (update.orderStatus && update.orderStatus !== order.orderStatus) {
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status: update.orderStatus,
      timestamp: new Date(),
      note: patch.statusNote || '',
    });
  }
  Object.assign(order, update);
  await order.save();
  return order;
}
