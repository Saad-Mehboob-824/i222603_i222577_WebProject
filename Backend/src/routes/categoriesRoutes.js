import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as c from '../controllers/categoriesController.js';

export const categoriesPublicRouter = Router();
categoriesPublicRouter.get('/', c.listCategoriesPublic);
categoriesPublicRouter.get('/tree', c.getCategoryTree);
categoriesPublicRouter.get('/:idOrSlug', c.getCategoryPublic);

export const categoriesAdminRouter = Router();
categoriesAdminRouter.use(authenticateJWT, requireRole('admin'));
categoriesAdminRouter.get('/', c.listCategoriesAdmin);
categoriesAdminRouter.get('/:id', c.getCategoryAdmin);
categoriesAdminRouter.post('/', c.createCategoryAdmin);
categoriesAdminRouter.patch('/:id', c.updateCategoryAdmin);
categoriesAdminRouter.delete('/:id', c.deleteCategoryAdmin);
