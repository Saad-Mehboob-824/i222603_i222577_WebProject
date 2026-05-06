import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';

export async function adjustCategoryProductCount(categoryId, delta) {
  if (!categoryId) return;
  await Category.findByIdAndUpdate(categoryId, { $inc: { productCount: delta } });
}

export async function onProductCategoryOrActiveChange(prev, nextDoc) {
  const prevId = prev?.categoryId?.toString();
  const nextId = nextDoc?.categoryId?.toString();
  const prevActive = prev?.isActive !== false;
  const nextActive = nextDoc?.isActive !== false;

  if (!prev && nextDoc) {
    if (nextActive && nextId) await adjustCategoryProductCount(nextDoc.categoryId, 1);
    return;
  }
  if (prev && !nextDoc) {
    if (prevActive && prev.categoryId) await adjustCategoryProductCount(prev.categoryId, -1);
    return;
  }
  if (!prev || !nextDoc) return;

  if (prevId !== nextId) {
    if (prevActive && prev.categoryId) await adjustCategoryProductCount(prev.categoryId, -1);
    if (nextActive && nextDoc.categoryId) await adjustCategoryProductCount(nextDoc.categoryId, 1);
    return;
  }
  if (prevActive !== nextActive && nextId) {
    await adjustCategoryProductCount(nextDoc.categoryId, nextActive ? 1 : -1);
  }
}

export async function recalcCategoryProductCount(categoryId) {
  const count = await Product.countDocuments({ categoryId, isActive: true });
  await Category.findByIdAndUpdate(categoryId, { productCount: count });
}
