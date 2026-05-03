import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as c from '../controllers/couponsController.js';

export const couponsPublicRouter = Router();
couponsPublicRouter.get('/validate', c.validateCouponPublic);

export const couponsAdminRouter = Router();
couponsAdminRouter.use(authenticateJWT, requireRole('admin'));
couponsAdminRouter.get('/', c.listCouponsAdmin);
couponsAdminRouter.get('/:id', c.getCouponAdmin);
couponsAdminRouter.post('/', c.createCouponAdmin);
couponsAdminRouter.patch('/:id', c.updateCouponAdmin);
couponsAdminRouter.delete('/:id', c.deleteCouponAdmin);
