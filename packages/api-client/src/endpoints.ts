import type {
  AuthUser,
  BookingHoldDTO,
  BookingSummaryDTO,
  CitySummary,
  EventCategoryDTO,
  EventDetailDTO,
  EventScheduleDTO,
  EventSummaryDTO,
  FavoriteItemDTO,
  HoldRequestPayload,
  LoginPayload,
  OTPSendPayload,
  OTPVerifyPayload,
  PaymentMethodType,
  PaymentOrderDTO,
  PaymentVerifyDTO,
  RegisterPayload,
  SeatMapDTO,
  TicketDTO,
  TokenPair,
  VenueSummaryDTO,
} from '@venu/shared-types';
import { VenuHttpClient } from './client';

/** Typed API service facade wrapping all OnlyTickets v1 endpoints. */
export function createOnlyTicketsApi(client: VenuHttpClient) {
  return {
    auth: {
      register: (payload: RegisterPayload) =>
        client.post<AuthUser & { tokens?: TokenPair }>('/auth/register', payload),
      login: (payload: LoginPayload) =>
        client.post<{ user: AuthUser; tokens: TokenPair }>('/auth/login', payload),
      sendOtp: (payload: OTPSendPayload) =>
        client.post<{ verification_id: string; expires_in: number }>('/auth/otp/send', payload),
      verifyOtp: (payload: OTPVerifyPayload) =>
        client.post<{ verified: boolean; user?: AuthUser; tokens?: TokenPair }>('/auth/otp/verify', payload),
      me: () => client.get<AuthUser>('/auth/me'),
      updateCity: (city: string) =>
        client.put<{ id: string; name: string; slug: string }>('/auth/me/city', { city }),
      logout: () => client.post<void>('/auth/logout'),
    },

    cities: {
      list: () => client.get<CitySummary[]>('/cities'),
      popular: () => client.get<CitySummary[]>('/cities/popular'),
      search: (q: string) => client.get<CitySummary[]>('/cities/search', { q }),
    },

    categories: {
      list: () => client.get<EventCategoryDTO[]>('/categories'),
    },

    events: {
      list: (filters?: {
        city_id?: string;
        category?: string;
        q?: string;
        language?: string;
        upcoming?: boolean;
        sort?: 'date' | 'price' | 'name';
        page?: number;
        page_size?: number;
      }) => client.get<EventSummaryDTO[]>('/events', filters),
      featured: (city_id?: string) => client.get<EventSummaryDTO[]>('/events/featured', { city_id }),
      upcoming: (city_id?: string) => client.get<EventSummaryDTO[]>('/events/upcoming', { city_id }),
      get: (idOrSlug: string) => client.get<EventDetailDTO>(`/events/${idOrSlug}`),
      schedules: (eventIdOrSlug: string) =>
        client.get<EventScheduleDTO[]>(`/events/${eventIdOrSlug}/schedules`),
    },

    venues: {
      list: () => client.get<VenueSummaryDTO[]>('/venues'),
      get: (venueIdOrSlug: string) => client.get<VenueSummaryDTO>(`/venues/${venueIdOrSlug}`),
      sections: (venueIdOrSlug: string) =>
        client.get<Array<{ id: string; name: string; section_code: string; section_type: string; capacity: number | null; display_order: number }>>(
          `/venues/${venueIdOrSlug}/sections`,
        ),
      seatMap: (scheduleId: string) => client.get<SeatMapDTO>(`/schedules/${scheduleId}/seat-map`),
    },

    bookings: {
      hold: (payload: HoldRequestPayload) => client.post<BookingHoldDTO>('/bookings/hold', payload),
      applyPromo: (bookingId: string, promoCode: string) =>
        client.post<BookingSummaryDTO>(`/bookings/${bookingId}/promo`, { promo_code: promoCode }),
      tickets: (bookingId: string) => client.get<TicketDTO[]>(`/bookings/${bookingId}/tickets`),
      list: () => client.get<BookingSummaryDTO[]>('/bookings'),
      get: (bookingIdOrRef: string) => client.get<BookingSummaryDTO>(`/bookings/${bookingIdOrRef}`),
    },

    payments: {
      createOrder: (bookingId: string, paymentMethod: PaymentMethodType = 'UPI') =>
        client.post<PaymentOrderDTO>('/payments/create-order', {
          booking_id: bookingId,
          payment_method: paymentMethod,
        }),
      verify: (bookingId: string, paymentId: string, signature = '', orderId?: string) =>
        client.post<PaymentVerifyDTO>('/payments/verify', {
          booking_id: bookingId,
          order_id: orderId,
          payment_id: paymentId,
          signature,
        }),
    },

    favorites: {
      list: () => client.get<FavoriteItemDTO[]>('/favorites'),
      add: (eventIdOrSlug: string) =>
        client.post<{ event_id: string; slug: string; saved: boolean }>(
          `/favorites/${eventIdOrSlug}`,
        ),
      remove: (eventIdOrSlug: string) =>
        client.delete<{ event_id: string; slug: string; saved: boolean }>(
          `/favorites/${eventIdOrSlug}`,
        ),
    },

    tickets: {
      get: (ticketCode: string) => client.get<TicketDTO>(`/tickets/${ticketCode}`),
    },
  };
}

export type OnlyTicketsApi = ReturnType<typeof createOnlyTicketsApi>;
