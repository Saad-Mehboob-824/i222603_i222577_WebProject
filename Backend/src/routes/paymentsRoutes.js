import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as p from '../controllers/paymentsController.js';

export const paymentsCustomerRouter = Router();
paymentsCustomerRouter.use(authenticateJWT, requireRole('customer', 'admin'));
paymentsCustomerRouter.get('/', p.listMyPayments);
paymentsCustomerRouter.get('/by-order/:orderId', p.getPaymentByOrder);

export const paymentsAdminRouter = Router();
paymentsAdminRouter.use(authenticateJWT, requireRole('admin'));
paymentsAdminRouter.get('/', p.listPaymentsAdmin);
paymentsAdminRouter.get('/:id', p.getPaymentAdmin);
paymentsAdminRouter.patch('/:id', p.patchPaymentAdmin);
