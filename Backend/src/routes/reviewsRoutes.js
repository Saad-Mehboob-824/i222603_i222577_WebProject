import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as r from '../controllers/reviewsController.js';

export const reviewsPublicRouter = Router();
reviewsPublicRouter.get('/product/:productId', r.listReviewsForProduct);

export const reviewsCustomerRouter = Router();
reviewsCustomerRouter.use(authenticateJWT, requireRole('customer', 'admin'));
reviewsCustomerRouter.get('/me', r.listMyReviews);
reviewsCustomerRouter.post('/', r.createReview);
reviewsCustomerRouter.patch('/:id', r.updateReview);
reviewsCustomerRouter.delete('/:id', r.deleteReview);

export const reviewsAdminRouter = Router();
reviewsAdminRouter.use(authenticateJWT, requireRole('admin'));
reviewsAdminRouter.get('/', r.listReviewsAdmin);
reviewsAdminRouter.patch('/:id', r.patchReviewAdmin);
reviewsAdminRouter.delete('/:id', r.deleteReviewAdmin);
