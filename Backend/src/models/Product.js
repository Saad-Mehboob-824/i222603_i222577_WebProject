import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema(
  {
    variantId: { type: String, required: true },
    size: { type: String, default: '' },
    color: { type: String, default: '' },
    colorHex: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    sku: { type: String, required: true, trim: true },
  },
  { _id: false }
);

function computeDiscount(basePrice, comparePrice) {
  if (comparePrice == null || comparePrice <= 0) return 0;
  if (basePrice >= comparePrice) return 0;
  return Math.round(((comparePrice - basePrice) / comparePrice) * 100);
}

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    brand: { type: String, default: '', trim: true, index: true },
    description: { type: String, default: '' },
    images: [{ type: String }],
    variants: { type: [variantSchema], default: [] },
    basePrice: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, min: 0, default: null },
    discount: { type: Number, default: 0, min: 0, max: 100 },
    unit: { type: String, default: '' },
    stock: { type: Number, required: true, min: 0 },
    tags: [{ type: String, index: true }],
    badge: {
      type: String,
      default: null,
      index: true,
      validate: {
        validator(v) {
          return v == null || ['New', 'Sale', 'Popular'].includes(v);
        },
        message: 'Invalid badge',
      },
    },
    isActive: { type: Boolean, default: true, index: true },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

productSchema.index({ createdAt: -1 });

productSchema.pre('save', function (next) {
  this.discount = computeDiscount(this.basePrice, this.comparePrice);
  next();
});

export function computeProductDiscount(basePrice, comparePrice) {
  return computeDiscount(basePrice, comparePrice);
}

export const Product = mongoose.model('Product', productSchema);
