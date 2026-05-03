import { cartMergeSchema } from '../validation/schemas.js';
import {
  getCart,
  setCartCoupon,
  replaceCartItems,
  mergeGuestItems,
  addOrUpdateLine,
  updateLineQuantity,
  removeLine,
} from '../services/cartService.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';

export async function getMyCart(req, res, next) {
  try {
    const cart = await getCart(req.user.id);
    res.json(cart);
  } catch (e) {
    next(e);
  }
}

export async function putCartCoupon(req, res, next) {
  try {
    const cart = await setCartCoupon(req.user.id, req.body.couponCode);
    res.json(cart);
  } catch (e) {
    next(e);
  }
}

export async function putCartItems(req, res, next) {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return next(new AppError('items array required', 400));
    const cart = await replaceCartItems(req.user.id, items);
    res.json(cart);
  } catch (e) {
    next(e);
  }
}

export async function postCartMerge(req, res, next) {
  try {
    const parsed = cartMergeSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError(parsed.error.errors.map((x) => x.message).join(', '), 400));
    }
    const cart = await mergeGuestItems(req.user.id, parsed.data.items);
    res.json(cart);
  } catch (e) {
    next(e);
  }
}

export async function postCartLine(req, res, next) {
  try {
    const { productId, variantId, quantity = 1 } = req.body;
    if (!isValidObjectId(productId) || !variantId) {
      return next(new AppError('productId and variantId required', 400));
    }
    const cart = await addOrUpdateLine(req.user.id, productId, variantId, Number(quantity));
    res.json(cart);
  } catch (e) {
    next(e);
  }
}

export async function patchCartLine(req, res, next) {
  try {
    const { productId, variantId } = req.params;
    const { quantity } = req.body;
    if (!isValidObjectId(productId) || !variantId) return next(new AppError('Invalid params', 400));
    const cart = await updateLineQuantity(req.user.id, productId, variantId, Number(quantity));
    res.json(cart);
  } catch (e) {
    next(e);
  }
}

export async function deleteCartLine(req, res, next) {
  try {
    const { productId, variantId } = req.params;
    if (!isValidObjectId(productId) || !variantId) return next(new AppError('Invalid params', 400));
    const cart = await removeLine(req.user.id, productId, variantId);
    res.json(cart);
  } catch (e) {
    next(e);
  }
}
