import { Product, computeProductDiscount } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { onProductCategoryOrActiveChange } from './categoryCountService.js';
import { AppError } from '../middleware/error.js';
import { slugify } from '../utils/slug.js';

async function ensureUniqueSlug(base, excludeId) {
  let slug = base || 'item';
  let n = 0;
  while (true) {
    const q = { slug };
    if (excludeId) q._id = { $ne: excludeId };
    const exists = await Product.findOne(q).select('_id');
    if (!exists) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}

export async function createProduct(body) {
  const category = await Category.findById(body.categoryId);
  if (!category) throw new AppError('Invalid category', 400);

  const slug = await ensureUniqueSlug(slugify(body.slug || body.name));
  const doc = new Product({ ...body, slug });
  doc.discount = computeProductDiscount(doc.basePrice, doc.comparePrice);
  await doc.save();
  await onProductCategoryOrActiveChange(null, doc.toObject());
  return doc;
}

const mutableFields = [
  'name',
  'slug',
  'categoryId',
  'brand',
  'description',
  'images',
  'variants',
  'basePrice',
  'comparePrice',
  'unit',
  'stock',
  'tags',
  'badge',
  'isActive',
];

export async function updateProduct(id, body) {
  const prev = await Product.findById(id).lean();
  if (!prev) return null;

  if (body.categoryId) {
    const c = await Category.findById(body.categoryId);
    if (!c) throw new AppError('Invalid category', 400);
  }

  const doc = await Product.findById(id);
  for (const k of mutableFields) {
    if (body[k] !== undefined) doc[k] = body[k];
  }
  if (body.slug !== undefined || body.name !== undefined) {
    doc.slug = await ensureUniqueSlug(slugify(body.slug || doc.slug || doc.name), id);
  }
  doc.discount = computeProductDiscount(doc.basePrice, doc.comparePrice);
  await doc.save();
  await onProductCategoryOrActiveChange(prev, doc.toObject());
  return doc;
}

export async function deleteProduct(id) {
  const prev = await Product.findById(id).lean();
  if (!prev) return null;
  await Product.findByIdAndDelete(id);
  await onProductCategoryOrActiveChange(prev, null);
  return prev;
}
