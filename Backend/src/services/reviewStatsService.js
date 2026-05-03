import { Review } from '../models/Review.js';
import { Product } from '../models/Product.js';

export async function refreshProductReviewStats(productId) {
  const pid = productId;
  const agg = await Review.aggregate([
    { $match: { productId: pid, isApproved: true } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avg = agg[0] ? Math.round(agg[0].avg * 10) / 10 : 0;
  const count = agg[0] ? agg[0].count : 0;
  await Product.findByIdAndUpdate(pid, { averageRating: avg, reviewCount: count });
}
