import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === '' ? undefined : v)),
  password: z.string().min(6),
  role: z.enum(['customer', 'admin']).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/** Signup step 1 — same as register without role (customers only). */
export const registerSendOtpSchema = registerSchema.omit({ role: true });

export const registerVerifyOtpSchema = z.object({
  email: z.string().email(),
  code: z.string().trim().min(4).max(8),
});

export const guestCheckoutSendOtpSchema = z.object({
  email: z.string().email(),
});

export const cartItemInputSchema = z.object({
  productId: z.string(),
  variantId: z.string(),
  name: z.string().optional(),
  image: z.string().optional(),
  price: z.number().optional(),
  quantity: z.number().int().min(1),
  size: z.string().optional(),
  color: z.string().optional(),
});

const guestShippingAddressSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']).optional(),
  fullName: z.string().min(1),
  phone: z.string().min(1),
  line1: z.string().min(1),
  line2: z.string().optional(),
  city: z.string().min(1),
  province: z.string().min(1),
  postalCode: z.string().optional(),
  country: z.string().optional(),
});

/** Guest order after OTP — amounts are recomputed from live prices; items mirror cart merge payload. */
export const guestOrderBodySchema = z.object({
  shippingAddress: guestShippingAddressSchema,
  paymentMethod: z.enum(['COD', 'card', 'easypaisa', 'jazzcash']),
  deliverySlot: z.string().optional(),
  notes: z.string().optional(),
  couponCode: z.string().optional(),
  deliveryFee: z.coerce.number().optional(),
  tax: z.coerce.number().optional(),
  items: z.array(cartItemInputSchema).min(1),
});

export const cartMergeSchema = z.object({
  items: z.array(cartItemInputSchema).min(1),
});

const chatBubbleSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(6000),
});

export const chatRequestSchema = z
  .object({
    messages: z.array(chatBubbleSchema).min(1).max(32),
  })
  .refine((body) => body.messages[body.messages.length - 1]?.role === 'user', 'Last message must be from user');
