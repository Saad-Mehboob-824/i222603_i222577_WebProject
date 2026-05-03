import { Notification } from '../models/Notification.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';

export async function listMyNotifications(req, res, next) {
  try {
    const { unreadOnly } = req.query;
    const filter = { userId: req.user.id };
    if (unreadOnly === 'true') filter.isRead = false;
    const data = await Notification.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function patchNotificationRead(req, res, next) {
  try {
    const n = await Notification.findOne({ _id: req.params.id, userId: req.user.id });
    if (!n) return next(new AppError('Not found', 404));
    if (req.body.isRead !== undefined) n.isRead = req.body.isRead;
    await n.save();
    res.json(n);
  } catch (e) {
    next(e);
  }
}

export async function createNotificationAdmin(req, res, next) {
  try {
    const { userId, type, title, body, link } = req.body;
    if (!isValidObjectId(userId)) return next(new AppError('Invalid userId', 400));
    const n = await Notification.create({ userId, type, title, body, link });
    res.status(201).json(n);
  } catch (e) {
    next(e);
  }
}

export async function listNotificationsAdmin(req, res, next) {
  try {
    const { userId, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (userId) filter.userId = userId;
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Notification.countDocuments(filter),
    ]);
    res.json({ data, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    next(e);
  }
}

export async function deleteNotificationAdmin(req, res, next) {
  try {
    const n = await Notification.findByIdAndDelete(req.params.id);
    if (!n) return next(new AppError('Not found', 404));
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
}
