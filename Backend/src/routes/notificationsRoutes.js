import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as n from '../controllers/notificationsController.js';

export const notificationsCustomerRouter = Router();
notificationsCustomerRouter.use(authenticateJWT, requireRole('customer', 'admin'));
notificationsCustomerRouter.get('/', n.listMyNotifications);
notificationsCustomerRouter.patch('/:id', n.patchNotificationRead);

export const notificationsAdminRouter = Router();
notificationsAdminRouter.use(authenticateJWT, requireRole('admin'));
notificationsAdminRouter.post('/', n.createNotificationAdmin);
notificationsAdminRouter.get('/', n.listNotificationsAdmin);
notificationsAdminRouter.delete('/:id', n.deleteNotificationAdmin);
