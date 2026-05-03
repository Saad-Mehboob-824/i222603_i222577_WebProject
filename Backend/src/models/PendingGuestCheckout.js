import mongoose from 'mongoose';

const pendingGuestCheckoutSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

pendingGuestCheckoutSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PendingGuestCheckout = mongoose.model('PendingGuestCheckout', pendingGuestCheckoutSchema);
