import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { AppError } from '../middleware/error.js';

function findVariant(product, variantId) {
  return product.variants?.find((v) => v.variantId === variantId);
}

export async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }
  return cart;
}

export async function getCart(userId) {
  return getOrCreateCart(userId);
}

export async function setCartCoupon(userId, couponCode) {
  const cart = await getOrCreateCart(userId);
  cart.couponCode = couponCode || '';
  await cart.save();
  return cart;
}

export async function replaceCartItems(userId, items) {
  const resolved = [];
  for (const line of items) {
    resolved.push(
      await resolveLineFromServer(String(line.productId), line.variantId, Number(line.quantity) || 1)
    );
  }
  const cart = await getOrCreateCart(userId);
  cart.items = resolved;
  await cart.save();
  return cart;
}

export async function clearCart(userId) {
  await Cart.findOneAndUpdate({ userId }, { items: [], couponCode: '', updatedAt: new Date() });
}

async function resolveLineFromServer(productId, variantId, quantity) {
  const product = await Product.findById(productId);
  if (!product || !product.isActive) throw new AppError('Product not available', 400);
  const variant = findVariant(product, variantId);
  if (!variant) throw new AppError('Invalid variant', 400);
  if (variant.stock < quantity) throw new AppError('Insufficient stock', 400);
  const thumb = product.images?.[0] || '';
  return {
    productId: product._id,
    variantId,
    name: product.name,
    image: thumb,
    price: variant.price,
    quantity,
    size: variant.size || '',
    color: variant.color || '',
  };
}

export async function mergeGuestItems(userId, guestItems) {
  const cart = await getOrCreateCart(userId);
  const resolved = [];
  for (const line of guestItems) {
    const qty = line.quantity;
    const resolvedLine = await resolveLineFromServer(line.productId, line.variantId, qty);
    resolved.push(resolvedLine);
  }

  const byKey = new Map();
  const key = (i) => `${i.productId}:${i.variantId}`;
  for (const it of cart.items) {
    byKey.set(key(it), { ...it.toObject?.() ?? it });
  }
  for (const it of resolved) {
    const k = key(it);
    if (byKey.has(k)) {
      const cur = byKey.get(k);
      cur.quantity += it.quantity;
      const again = await resolveLineFromServer(it.productId, it.variantId, cur.quantity);
      byKey.set(k, again);
    } else {
      byKey.set(k, it);
    }
  }
  cart.items = Array.from(byKey.values());
  await cart.save();
  return cart;
}

export async function addOrUpdateLine(userId, productId, variantId, quantity) {
  const line = await resolveLineFromServer(productId, variantId, quantity);
  const cart = await getOrCreateCart(userId);
  const idx = cart.items.findIndex(
    (i) => i.productId.toString() === productId && i.variantId === variantId
  );
  if (idx >= 0) {
    const mergedQty = cart.items[idx].quantity + quantity;
    cart.items[idx] = await resolveLineFromServer(productId, variantId, mergedQty);
  } else {
    cart.items.push(line);
  }
  await cart.save();
  return cart;
}

export async function updateLineQuantity(userId, productId, variantId, quantity) {
  if (quantity < 1) throw new AppError('quantity must be at least 1', 400);
  const cart = await getOrCreateCart(userId);
  const idx = cart.items.findIndex(
    (i) => i.productId.toString() === productId && i.variantId === variantId
  );
  if (idx < 0) throw new AppError('Line not found', 404);
  cart.items[idx] = await resolveLineFromServer(productId, variantId, quantity);
  await cart.save();
  return cart;
}

export async function removeLine(userId, productId, variantId) {
  const cart = await getOrCreateCart(userId);
  cart.items = cart.items.filter(
    (i) => !(i.productId.toString() === productId && i.variantId === variantId)
  );
  await cart.save();
  return cart;
}

/** Resolve submitted guest cart lines against live product/stock/prices before placing an order. */
export async function resolveGuestCheckoutItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { items: [] };
  }
  const resolved = [];
  for (const line of rawItems) {
    const qty = Number(line.quantity) || 1;
    resolved.push(await resolveLineFromServer(String(line.productId), line.variantId, qty));
  }
  return { items: resolved };
}

export async function validateCartStock(cart, session = null) {
  for (const line of cart.items) {
    const q = Product.findById(line.productId);
    if (session) q.session(session);
    const product = await q;
    if (!product || !product.isActive) throw new AppError('Product not available', 400);
    const variant = findVariant(product, line.variantId);
    if (!variant) throw new AppError('Invalid variant', 400);
    if (variant.stock < line.quantity) throw new AppError('Insufficient stock', 400);
  }
}
