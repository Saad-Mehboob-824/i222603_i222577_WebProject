import { Review } from '../models/Review.js';
import { Order } from '../models/Order.js';
import { refreshProductReviewStats } from '../services/reviewStatsService.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';

export async function listReviewsForProduct(req, res, next) {
  try {
    const { productId } = req.params;
    if (!isValidObjectId(productId)) return next(new AppError('Invalid productId', 400));
    const data = await Review.find({ productId, isApproved: true })
      .sort({ createdAt: -1 })
      .populate('userId', 'name')
      .lean();
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function listMyReviews(req, res, next) {
  try {
    const data = await Review.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function createReview(req, res, next) {
  try {
    const { productId, orderId, rating, title, body, images } = req.body;
    if (!isValidObjectId(productId)) return next(new AppError('Invalid productId', 400));
    const rNum = Number(rating);
    if (!Number.isFinite(rNum) || rNum < 1 || rNum > 5 || !Number.isInteger(rNum)) {
      return next(new AppError('Rating must be an integer from 1 to 5', 400));
    }
    let isVerified = false;
    if (orderId && isValidObjectId(orderId)) {
      const order = await Order.findOne({
        _id: orderId,
        userId: req.user.id,
        orderStatus: 'delivered',
        'items.productId': productId,
      });
      isVerified = Boolean(order);
    }
    const doc = await Review.create({
      productId,
      userId: req.user.id,
      orderId: orderId && isValidObjectId(orderId) ? orderId : null,
      rating: rNum,
      title,
      body,
      images,
      isVerified,
      isApproved: true,
    });
    await refreshProductReviewStats(productId);
    res.status(201).json(doc);
  } catch (e) {
    if (e.code === 11000) return next(new AppError('You already reviewed this product', 409));
    next(e);
  }
}

export async function updateReview(req, res, next) {
  try {
    const r = await Review.findOne({ _id: req.params.id, userId: req.user.id });
    if (!r) return next(new AppError('Not found', 404));
    const { rating, title, body, images } = req.body;
    if (rating !== undefined) r.rating = rating;
    if (title !== undefined) r.title = title;
    if (body !== undefined) r.body = body;
    if (images !== undefined) r.images = images;
    await r.save();
    await refreshProductReviewStats(r.productId);
    res.json(r);
  } catch (e) {
    next(e);
  }
}

export async function deleteReview(req, res, next) {
  try {
    const r = await Review.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!r) return next(new AppError('Not found', 404));
    await refreshProductReviewStats(r.productId);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
}

export async function listReviewsAdmin(req, res, next) {
  try {
    const { productId, isApproved, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (productId) filter.productId = productId;
    if (isApproved !== undefined) filter.isApproved = isApproved === 'true';
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Review.countDocuments(filter),
    ]);
    res.json({ data, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    next(e);
  }
}

export async function patchReviewAdmin(req, res, next) {
  try {
    const r = await Review.findById(req.params.id);
    if (!r) return next(new AppError('Not found', 404));
    if (req.body.isApproved !== undefined) r.isApproved = req.body.isApproved;
    await r.save();
    await refreshProductReviewStats(r.productId);
    res.json(r);
  } catch (e) {
    next(e);
  }
}

export async function deleteReviewAdmin(req, res, next) {
  try {
    const r = await Review.findByIdAndDelete(req.params.id);
    if (!r) return next(new AppError('Not found', 404));
    await refreshProductReviewStats(r.productId);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
}
