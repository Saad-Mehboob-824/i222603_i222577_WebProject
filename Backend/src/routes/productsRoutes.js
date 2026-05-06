import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as p from '../controllers/productsController.js';

export const productsPublicRouter = Router();
productsPublicRouter.get('/', p.listProductsPublic);
productsPublicRouter.get('/:idOrSlug', p.getProductPublic);

export const productsAdminRouter = Router();
productsAdminRouter.use(authenticateJWT, requireRole('admin'));
productsAdminRouter.get('/', p.listProductsAdmin);
productsAdminRouter.get('/:id', p.getProductAdmin);
productsAdminRouter.post('/', p.createProductAdmin);
productsAdminRouter.patch('/:id', p.updateProductAdmin);
productsAdminRouter.delete('/:id', p.removeProductAdmin);
