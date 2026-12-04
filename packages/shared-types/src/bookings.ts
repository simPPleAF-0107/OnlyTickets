/** Booking, payment, and digital ticket types. */

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'PAYMENT_FAILED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export type PaymentMethodType = 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';

export interface HoldRequestPayload {
  schedule_id: string;
  seat_ids: string[];
}

export interface BookingHoldDTO {
  booking_id: string;
  booking_reference: string;
  status: BookingStatus;
  hold_expires_at: string;
  seat_count: number;
  subtotal_minor: number;
  fees_minor: number;
  tax_minor: number;
  total_minor: number;
  currency: string;
}

export interface BookingSummaryDTO {
  id: string;
  booking_reference: string;
  status: BookingStatus;
  seat_count: number;
  subtotal_minor: number;
  fees_minor: number;
  tax_minor: number;
  discount_minor: number;
  total_minor: number;
  currency: string;
  expires_at: string;
  confirmed_at: string | null;
  created_at: string;
}

export interface PaymentOrderDTO {
  order_id: string;
  booking_id: string;
  amount_minor: number;
  currency: string;
  payment_method: PaymentMethodType;
  status: string;
  gateway: string;
}
