import { Router } from 'express';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import * as users from '../controllers/usersController.js';

export const usersRouter = Router();

usersRouter.get('/me', authenticateJWT, users.getMe);
usersRouter.patch('/me', authenticateJWT, users.updateMe);

usersRouter.get('/', authenticateJWT, requireRole('admin'), users.listUsers);
usersRouter.get('/:id', authenticateJWT, requireRole('admin'), users.getUserAdmin);
usersRouter.patch('/:id', authenticateJWT, requireRole('admin'), users.patchUserAdmin);
