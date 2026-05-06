import { Category } from '../models/Category.js';
import { AppError } from '../middleware/error.js';
import { slugify } from '../utils/slug.js';
import { isValidObjectId } from '../utils/mongoId.js';

async function ensureUniqueCategorySlug(base, excludeId) {
  let slug = base || 'category';
  let n = 0;
  while (true) {
    const q = { slug };
    if (excludeId) q._id = { $ne: excludeId };
    const exists = await Category.findOne(q).select('_id');
    if (!exists) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}

export async function listCategoriesPublic(req, res, next) {
  try {
    const data = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function getCategoryTree(req, res, next) {
  try {
    const all = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
    const byParent = new Map();
    for (const c of all) {
      const pid = c.parentId ? c.parentId.toString() : '';
      if (!byParent.has(pid)) byParent.set(pid, []);
      byParent.get(pid).push({ ...c, children: [] });
    }
    const attach = (nodes) => {
      for (const node of nodes) {
        const id = node._id.toString();
        node.children = byParent.get(id) || [];
        attach(node.children);
      }
    };
    const roots = byParent.get('') || [];
    attach(roots);
    res.json(roots);
  } catch (e) {
    next(e);
  }
}

export async function getCategoryPublic(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const query = isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
    const c = await Category.findOne({ ...query, isActive: true });
    if (!c) return next(new AppError('Not found', 404));
    res.json(c);
  } catch (e) {
    next(e);
  }
}

export async function listCategoriesAdmin(req, res, next) {
  try {
    const data = await Category.find().sort({ sortOrder: 1, name: 1 });
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function getCategoryAdmin(req, res, next) {
  try {
    const c = await Category.findById(req.params.id);
    if (!c) return next(new AppError('Not found', 404));
    res.json(c);
  } catch (e) {
    next(e);
  }
}

export async function createCategoryAdmin(req, res, next) {
  try {
    const slug = await ensureUniqueCategorySlug(slugify(req.body.slug || req.body.name));
    const c = await Category.create({ ...req.body, slug });
    res.status(201).json(c);
  } catch (e) {
    next(e);
  }
}

export async function updateCategoryAdmin(req, res, next) {
  try {
    const c = await Category.findById(req.params.id);
    if (!c) return next(new AppError('Not found', 404));
    const fields = ['name', 'parentId', 'image', 'icon', 'sortOrder', 'isActive', 'productCount'];
    for (const k of fields) {
      if (req.body[k] !== undefined) c[k] = req.body[k];
    }
    if (req.body.slug !== undefined || req.body.name !== undefined) {
      c.slug = await ensureUniqueCategorySlug(slugify(req.body.slug || req.body.name || c.name), c._id);
    }
    await c.save();
    res.json(c);
  } catch (e) {
    next(e);
  }
}

export async function deleteCategoryAdmin(req, res, next) {
  try {
    const c = await Category.findByIdAndDelete(req.params.id);
    if (!c) return next(new AppError('Not found', 404));
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
}
