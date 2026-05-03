import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';

export async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return next(new AppError('User not found', 404));
    res.json(user);
  } catch (e) {
    next(e);
  }
}

export async function updateMe(req, res, next) {
  try {
    const { name, phone, avatar, defaultAddressId, loyaltyPoints } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return next(new AppError('User not found', 404));
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone || undefined;
    if (avatar !== undefined) user.avatar = avatar;
    if (defaultAddressId !== undefined) {
      if (defaultAddressId && !isValidObjectId(defaultAddressId)) {
        return next(new AppError('Invalid defaultAddressId', 400));
      }
      user.defaultAddressId = defaultAddressId || null;
    }
    if (loyaltyPoints !== undefined && req.user.role === 'admin') {
      user.loyaltyPoints = loyaltyPoints;
    }
    if (req.body.password) {
      user.passwordHash = await bcrypt.hash(req.body.password, 10);
    }
    await user.save();
    const u = await User.findById(user._id).select('-passwordHash');
    res.json(u);
  } catch (e) {
    next(e);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { page = 1, limit = 20, role } = req.query;
    const filter = {};
    if (role) filter.role = role;
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(filter),
    ]);
    res.json({ data, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    next(e);
  }
}

export async function getUserAdmin(req, res, next) {
  try {
    const u = await User.findById(req.params.id).select('-passwordHash');
    if (!u) return next(new AppError('Not found', 404));
    res.json(u);
  } catch (e) {
    next(e);
  }
}

export async function patchUserAdmin(req, res, next) {
  try {
    const u = await User.findById(req.params.id);
    if (!u) return next(new AppError('Not found', 404));
    const { name, email, phone, role, isVerified, loyaltyPoints } = req.body;
    if (name !== undefined) u.name = name;
    if (email !== undefined) u.email = String(email).toLowerCase();
    if (phone !== undefined) u.phone = phone;
    if (role !== undefined) u.role = role;
    if (isVerified !== undefined) u.isVerified = isVerified;
    if (loyaltyPoints !== undefined) u.loyaltyPoints = loyaltyPoints;
    if (req.body.password) u.passwordHash = await bcrypt.hash(req.body.password, 10);
    await u.save();
    res.json(await User.findById(u._id).select('-passwordHash'));
  } catch (e) {
    next(e);
  }
}
