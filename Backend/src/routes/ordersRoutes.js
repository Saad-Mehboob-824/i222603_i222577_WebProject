import { Router } from 'express';
import { authenticateJWT, authenticateGuestCheckoutJWT, requireRole } from '../middleware/auth.js';
import * as o from '../controllers/ordersController.js';

export const ordersCustomerRouter = Router();
ordersCustomerRouter.post('/guest', authenticateGuestCheckoutJWT, o.postGuestOrder);
ordersCustomerRouter.use(authenticateJWT, requireRole('customer', 'admin'));
ordersCustomerRouter.post('/', o.postOrder);
ordersCustomerRouter.get('/', o.listMyOrders);
ordersCustomerRouter.get('/:id', o.getOrder);

export const ordersAdminRouter = Router();
ordersAdminRouter.use(authenticateJWT, requireRole('admin'));
ordersAdminRouter.get('/', o.listOrdersAdmin);
ordersAdminRouter.patch('/:id', o.patchOrderAdmin);
