import { Router } from 'express';
import { authRouter } from '../modules/auth/auth.routes.js';
import { usersRouter } from '../modules/users/users.routes.js';
import { productsPublicRouter, productsAdminRouter } from '../modules/products/products.routes.js';
import { categoriesPublicRouter, categoriesAdminRouter } from '../modules/categories/categories.routes.js';
import { cartRouter } from '../modules/cart/cart.routes.js';
import { wishlistRouter } from '../modules/wishlist/wishlist.routes.js';
import { ordersCustomerRouter, ordersAdminRouter } from '../modules/orders/orders.routes.js';
import { addressesRouter } from '../modules/addresses/addresses.routes.js';
import { reviewsPublicRouter, reviewsCustomerRouter, reviewsAdminRouter } from '../modules/reviews/reviews.routes.js';
import { paymentsCustomerRouter, paymentsAdminRouter } from '../modules/payments/payments.routes.js';
import { couponsPublicRouter, couponsAdminRouter } from '../modules/coupons/coupons.routes.js';
import { notificationsCustomerRouter, notificationsAdminRouter } from '../modules/notifications/notifications.routes.js';
import { chatRouter } from '../modules/chat/chat.routes.js';
import { checkoutRouter } from '../modules/checkout/checkout.routes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/checkout', checkoutRouter);
apiRouter.use('/users', usersRouter);

apiRouter.use('/products', productsPublicRouter);
apiRouter.use('/admin/products', productsAdminRouter);

apiRouter.use('/categories', categoriesPublicRouter);
apiRouter.use('/admin/categories', categoriesAdminRouter);

apiRouter.use('/cart', cartRouter);
apiRouter.use('/wishlist', wishlistRouter);

apiRouter.use('/orders', ordersCustomerRouter);
apiRouter.use('/admin/orders', ordersAdminRouter);

apiRouter.use('/addresses', addressesRouter);

apiRouter.use('/reviews', reviewsPublicRouter);
apiRouter.use('/reviews', reviewsCustomerRouter);
apiRouter.use('/admin/reviews', reviewsAdminRouter);

apiRouter.use('/payments', paymentsCustomerRouter);
apiRouter.use('/admin/payments', paymentsAdminRouter);

apiRouter.use('/coupons', couponsPublicRouter);
apiRouter.use('/admin/coupons', couponsAdminRouter);

apiRouter.use('/notifications', notificationsCustomerRouter);
apiRouter.use('/admin/notifications', notificationsAdminRouter);

apiRouter.use('/chat', chatRouter);
