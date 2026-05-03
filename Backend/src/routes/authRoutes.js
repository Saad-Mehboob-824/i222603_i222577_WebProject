import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { authLimiter, otpSendLimiter, otpVerifyLimiter } from '../middleware/rateLimit.js';

export const authRouter = Router();
authRouter.post('/register/send-otp', otpSendLimiter, auth.sendRegisterOtp);
authRouter.post('/register/verify', otpVerifyLimiter, auth.verifyRegisterOtp);
authRouter.post('/login', authLimiter, auth.login);
