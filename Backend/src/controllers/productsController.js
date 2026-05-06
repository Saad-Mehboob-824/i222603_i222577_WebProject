import { Product } from '../models/Product.js';
import { createProduct, updateProduct, deleteProduct } from '../services/productService.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';

export async function listProductsPublic(req, res, next) {
  try {
    const { q, categoryId, page = 1, limit = 24 } = req.query;
    const filter = { isActive: true };
    if (categoryId) {
      if (!isValidObjectId(categoryId)) return next(new AppError('Invalid categoryId', 400));
      filter.categoryId = categoryId;
    }
    if (q) {
      const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { tags: rx }, { brand: rx }];
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Product.countDocuments(filter),
    ]);
    res.json({ data, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    next(e);
  }
}

export async function getProductPublic(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const query = isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
    const p = await Product.findOne({ ...query, isActive: true });
    if (!p) return next(new AppError('Not found', 404));
    res.json(p);
  } catch (e) {
    next(e);
  }
}

export async function listProductsAdmin(req, res, next) {
  try {
    const { page = 1, limit = 50, isActive } = req.query;
    const filter = {};
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Product.countDocuments(filter),
    ]);
    res.json({ data, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    next(e);
  }
}

export async function getProductAdmin(req, res, next) {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return next(new AppError('Not found', 404));
    res.json(p);
  } catch (e) {
    next(e);
  }
}

export async function createProductAdmin(req, res, next) {
  try {
    const doc = await createProduct(req.body);
    res.status(201).json(doc);
  } catch (e) {
    next(e);
  }
}

export async function updateProductAdmin(req, res, next) {
  try {
    const doc = await updateProduct(req.params.id, req.body);
    if (!doc) return next(new AppError('Not found', 404));
    res.json(doc);
  } catch (e) {
    next(e);
  }
}

export async function removeProductAdmin(req, res, next) {
  try {
    const prev = await deleteProduct(req.params.id);
    if (!prev) return next(new AppError('Not found', 404));
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
}
