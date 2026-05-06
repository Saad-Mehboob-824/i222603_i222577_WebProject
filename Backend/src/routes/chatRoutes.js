import { Router } from 'express';
import * as chat from '../controllers/chatController.js';
import { chatLimiter } from '../middleware/rateLimit.js';

export const chatRouter = Router();
chatRouter.post('/', chatLimiter, chat.chat);
