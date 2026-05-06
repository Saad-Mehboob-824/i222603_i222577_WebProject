import { Address } from '../models/Address.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';

export async function listMyAddresses(req, res, next) {
  try {
    const data = await Address.find({ userId: req.user.id }).sort({ isDefault: -1, _id: -1 });
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function createAddress(req, res, next) {
  try {
    const doc = await Address.create({ ...req.body, userId: req.user.id });
    if (req.body.isDefault) {
      await Address.updateMany({ userId: req.user.id, _id: { $ne: doc._id } }, { isDefault: false });
      await User.findByIdAndUpdate(req.user.id, { defaultAddressId: doc._id });
    }
    res.status(201).json(doc);
  } catch (e) {
    next(e);
  }
}

export async function getAddress(req, res, next) {
  try {
    const a = await Address.findOne({ _id: req.params.id, userId: req.user.id });
    if (!a) return next(new AppError('Not found', 404));
    res.json(a);
  } catch (e) {
    next(e);
  }
}

export async function updateAddress(req, res, next) {
  try {
    const a = await Address.findOne({ _id: req.params.id, userId: req.user.id });
    if (!a) return next(new AppError('Not found', 404));
    const fields = ['label', 'fullName', 'phone', 'line1', 'line2', 'city', 'province', 'postalCode', 'country', 'isDefault'];
    for (const k of fields) {
      if (req.body[k] !== undefined) a[k] = req.body[k];
    }
    await a.save();
    if (a.isDefault) {
      await Address.updateMany({ userId: req.user.id, _id: { $ne: a._id } }, { isDefault: false });
      await User.findByIdAndUpdate(req.user.id, { defaultAddressId: a._id });
    }
    res.json(a);
  } catch (e) {
    next(e);
  }
}

export async function deleteAddress(req, res, next) {
  try {
    const a = await Address.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!a) return next(new AppError('Not found', 404));
    await User.updateOne({ defaultAddressId: a._id }, { $unset: { defaultAddressId: 1 } });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
}
