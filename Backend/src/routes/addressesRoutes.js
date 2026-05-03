import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as a from '../controllers/addressesController.js';

export const addressesRouter = Router();
addressesRouter.use(authenticateJWT, requireRole('customer', 'admin'));
addressesRouter.get('/', a.listMyAddresses);
addressesRouter.post('/', a.createAddress);
addressesRouter.get('/:id', a.getAddress);
addressesRouter.patch('/:id', a.updateAddress);
addressesRouter.delete('/:id', a.deleteAddress);
