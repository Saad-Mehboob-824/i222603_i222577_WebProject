import { Payment } from '../models/Payment.js';
import { Order } from '../models/Order.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';

export async function listMyPayments(req, res, next) {
  try {
    const data = await Payment.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(data);
  } catch (e) {
    next(e);
  }
}

export async function getPaymentByOrder(req, res, next) {
  try {
    const { orderId } = req.params;
    if (!isValidObjectId(orderId)) return next(new AppError('Invalid orderId', 400));
    const order = await Order.findById(orderId);
    if (!order || order.userId?.toString() !== req.user.id) return next(new AppError('Not found', 404));
    const p = await Payment.findOne({ orderId });
    if (!p) return next(new AppError('Not found', 404));
    res.json(p);
  } catch (e) {
    next(e);
  }
}

export async function listPaymentsAdmin(req, res, next) {
  try {
    const { page = 1, limit = 50, status } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const skip = (Number(page) - 1) * Number(limit);
    const [data, total] = await Promise.all([
      Payment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Payment.countDocuments(filter),
    ]);
    res.json({ data, total, page: Number(page), limit: Number(limit) });
  } catch (e) {
    next(e);
  }
}

export async function getPaymentAdmin(req, res, next) {
  try {
    const p = await Payment.findById(req.params.id);
    if (!p) return next(new AppError('Not found', 404));
    res.json(p);
  } catch (e) {
    next(e);
  }
}

export async function patchPaymentAdmin(req, res, next) {
  try {
    const p = await Payment.findById(req.params.id);
    if (!p) return next(new AppError('Not found', 404));
    const { status, gatewayRef, gatewayResponse, paidAt, refundedAt } = req.body;
    if (status !== undefined) p.status = status;
    if (gatewayRef !== undefined) p.gatewayRef = gatewayRef;
    if (gatewayResponse !== undefined) p.gatewayResponse = gatewayResponse;
    if (paidAt !== undefined) p.paidAt = paidAt ? new Date(paidAt) : null;
    if (refundedAt !== undefined) p.refundedAt = refundedAt ? new Date(refundedAt) : null;
    await p.save();
    res.json(p);
  } catch (e) {
    next(e);
  }
}
