import { Router } from 'express';
import { otpSendLimiter, otpVerifyLimiter } from '../middleware/rateLimit.js';
import * as guest from '../controllers/guestCheckoutController.js';

export const checkoutRouter = Router();
checkoutRouter.post('/guest/send-otp', otpSendLimiter, guest.sendGuestCheckoutOtp);
checkoutRouter.post('/guest/verify-otp', otpVerifyLimiter, guest.verifyGuestCheckoutOtp);
