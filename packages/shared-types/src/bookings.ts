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

export interface BookingSeatDTO {
  seat_id: string;
  section: string;
  row: string;
  number: string;
  category: string;
  price_minor: number;
}

export interface TicketDTO {
  id?: string;
  ticket_code: string;
  qr_data_hash: string;
  status: string;
  seat_label?: string;
  booking_id?: string;
  booking_reference?: string;
  issued_at?: string | null;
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
  promo_code?: string | null;
  expires_at: string;
  confirmed_at: string | null;
  created_at: string;
  event_schedule_id?: string;
  event_title?: string | null;
  event_slug?: string | null;
  cover_image_url?: string | null;
  venue_name?: string | null;
  schedule_starts_at?: string | null;
  seats?: BookingSeatDTO[];
  tickets?: TicketDTO[];
}

export interface FavoriteItemDTO {
  favorite_id: string;
  event_id: string;
  slug: string;
  title: string;
  cover_image_url: string | null;
  min_price_minor: number | null;
  saved_at: string;
}

export interface PaymentOrderDTO {
  order_id: string;
  payment_record_id?: string;
  booking_id: string;
  amount_minor: number;
  currency: string;
  payment_method: PaymentMethodType;
  status: string;
  gateway: string;
  sandbox_mode?: boolean;
  razorpay_key_id?: string | null;
}

export interface PaymentVerifyDTO {
  booking_id: string;
  booking_reference: string;
  status: BookingStatus;
  order_id?: string;
  gateway?: string;
  confirmed_at: string | null;
  tickets: TicketDTO[];
}
