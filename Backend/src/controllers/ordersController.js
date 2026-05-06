import {
  createOrderFromCart,
  createGuestOrder,
  listOrdersForUser,
  listAllOrders,
  getOrderById,
  updateOrderAdmin,
} from '../services/orderService.js';
import { AppError } from '../middleware/error.js';
import { isValidObjectId } from '../utils/mongoId.js';
import { guestOrderBodySchema } from '../validation/schemas.js';

export async function postOrder(req, res, next) {
  try {
    const order = await createOrderFromCart(req.user.id, req.body);
    res.status(201).json(order);
  } catch (e) {
    next(e);
  }
}

export async function postGuestOrder(req, res, next) {
  try {
    const parsed = guestOrderBodySchema.safeParse(req.body);
    if (!parsed.success)
      return next(new AppError(parsed.error.errors.map((e) => e.message).join(', ')));

    const email = req.guestCheckout.email;
    const order = await createGuestOrder(email, parsed.data);
    res.status(201).json(order);
  } catch (e) {
    next(e);
  }
}

export async function listMyOrders(req, res, next) {
  try {
    const result = await listOrdersForUser(req.user.id, req.query);
    res.json(result);
  } catch (e) {
    next(e);
  }
}

export async function listOrdersAdmin(req, res, next) {
  try {
    const result = await listAllOrders(req.query);
    res.json(result);
  } catch (e) {
    next(e);
  }
}

export async function getOrder(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return next(new AppError('Invalid id', 400));
    const order = await getOrderById(req.params.id, req.user);
    if (!order) return next(new AppError('Not found', 404));
    res.json(order);
  } catch (e) {
    next(e);
  }
}

export async function patchOrderAdmin(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return next(new AppError('Invalid id', 400));
    const order = await updateOrderAdmin(req.params.id, req.body);
    if (!order) return next(new AppError('Not found', 404));
    res.json(order);
  } catch (e) {
    next(e);
  }
}
