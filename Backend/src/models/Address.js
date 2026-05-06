import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    label: { type: String, enum: ['Home', 'Work', 'Other'], default: 'Home' },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, default: '' },
    city: { type: String, required: true, trim: true, index: true },
    province: { type: String, required: true, trim: true },
    postalCode: { type: String, default: '' },
    country: { type: String, default: 'PK' },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: false }
);

export const Address = mongoose.model('Address', addressSchema);
