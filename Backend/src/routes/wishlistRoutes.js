import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as w from '../controllers/wishlistController.js';

export const wishlistRouter = Router();
wishlistRouter.use(authenticateJWT, requireRole('customer', 'admin'));
wishlistRouter.get('/', w.getWishlist);
wishlistRouter.post('/items', w.postWishlistItem);
wishlistRouter.delete('/items/:productId', w.deleteWishlistItem);
wishlistRouter.delete('/', w.clearWishlist);
