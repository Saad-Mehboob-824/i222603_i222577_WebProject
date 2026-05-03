import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as cart from '../controllers/cartController.js';

export const cartRouter = Router();
cartRouter.use(authenticateJWT, requireRole('customer', 'admin'));
cartRouter.get('/', cart.getMyCart);
cartRouter.put('/coupon', cart.putCartCoupon);
cartRouter.put('/items', cart.putCartItems);
cartRouter.post('/merge', cart.postCartMerge);
cartRouter.post('/items', cart.postCartLine);
cartRouter.patch('/items/:productId/:variantId', cart.patchCartLine);
cartRouter.delete('/items/:productId/:variantId', cart.deleteCartLine);
