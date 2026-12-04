import { z } from 'zod';

export const holdSeatsSchema = z.object({
  scheduleId: z.string().min(1, 'Schedule ID is required'),
  seatIds: z
    .array(z.string().min(1))
    .min(1, 'Select at least 1 seat')
    .max(10, 'Maximum 10 seats allowed per booking'),
});

export const promoCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, 'Promo code must be at least 3 characters')
    .max(32, 'Promo code is too long'),
});

export const paymentMethodSchema = z.enum([
  'upi',
  'card',
  'netbanking',
  'wallet',
]);

export type HoldSeatsInput = z.infer<typeof holdSeatsSchema>;
export type PromoCodeInput = z.infer<typeof promoCodeSchema>;
export type PaymentMethodInput = z.infer<typeof paymentMethodSchema>;
