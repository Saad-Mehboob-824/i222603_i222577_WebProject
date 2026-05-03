import { Wishlist } from '../models/Wishlist.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';

async function getOrCreate(userId) {
  let w = await Wishlist.findOne({ userId });
  if (!w) w = await Wishlist.create({ userId, items: [] });
  return w;
}

export async function getWishlist(req, res, next) {
  try {
    const w = await getOrCreate(req.user.id);
    res.json(w);
  } catch (e) {
    next(e);
  }
}

export async function postWishlistItem(req, res, next) {
  try {
    const { productId } = req.body;
    if (!isValidObjectId(productId)) return next(new AppError('Invalid productId', 400));
    const w = await getOrCreate(req.user.id);
    if (w.items.some((i) => i.productId.toString() === productId)) {
      return res.json(w);
    }
    w.items.push({ productId, addedAt: new Date() });
    await w.save();
    res.status(201).json(w);
  } catch (e) {
    next(e);
  }
}

export async function deleteWishlistItem(req, res, next) {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) return next(new AppError('Invalid productId', 400));
    const w = await getOrCreate(req.user.id);
    w.items = w.items.filter((i) => i.productId.toString() !== productId);
    await w.save();
    res.json(w);
  } catch (e) {
    next(e);
  }
}

export async function clearWishlist(req, res, next) {
  try {
    const w = await getOrCreate(req.user.id);
    w.items = [];
    await w.save();
    res.json(w);
  } catch (e) {
    next(e);
  }
}
