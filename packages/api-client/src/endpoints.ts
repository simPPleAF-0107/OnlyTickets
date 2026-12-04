import type {
  AuthUser,
  BookingHoldDTO,
  BookingSummaryDTO,
  CitySummary,
  EventCategoryDTO,
  EventDetailDTO,
  EventScheduleDTO,
  EventSummaryDTO,
  HoldRequestPayload,
  LoginPayload,
  OTPSendPayload,
  OTPVerifyPayload,
  PaymentMethodType,
  PaymentOrderDTO,
  RegisterPayload,
  SeatMapDTO,
  TokenPair,
  VenueSummaryDTO,
} from '@venu/shared-types';
import { VenuHttpClient } from './client';

/** Typed API service facade wrapping all OnlyTickets v1 endpoints. */
export function createOnlyTicketsApi(client: VenuHttpClient) {
  return {
    auth: {
      register: (payload: RegisterPayload) =>
        client.post<AuthUser>('/auth/register', payload),
      login: (payload: LoginPayload) =>
        client.post<{ user: AuthUser; tokens: TokenPair }>('/auth/login', payload),
      sendOtp: (payload: OTPSendPayload) =>
        client.post<{ verification_id: string; expires_in: number }>('/auth/otp/send', payload),
      verifyOtp: (payload: OTPVerifyPayload) =>
        client.post<{ message?: string }>('/auth/otp/verify', payload),
      me: () => client.get<AuthUser>('/auth/me'),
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
      list: (filters?: { city_id?: string; category?: string; page?: number; page_size?: number }) =>
        client.get<EventSummaryDTO[]>('/events', filters),
      featured: () => client.get<EventSummaryDTO[]>('/events/featured'),
      upcoming: () => client.get<EventSummaryDTO[]>('/events/upcoming'),
      get: (idOrSlug: string) => client.get<EventDetailDTO>(`/events/${idOrSlug}`),
      schedules: (eventId: string) => client.get<EventScheduleDTO[]>(`/events/${eventId}/schedules`),
    },

    venues: {
      get: (venueIdOrSlug: string) => client.get<VenueSummaryDTO>(`/venues/${venueIdOrSlug}`),
      seatMap: (scheduleId: string) => client.get<SeatMapDTO>(`/schedules/${scheduleId}/seat-map`),
    },

    bookings: {
      hold: (payload: HoldRequestPayload) => client.post<BookingHoldDTO>('/bookings/hold', payload),
      list: () => client.get<BookingSummaryDTO[]>('/bookings'),
      get: (bookingId: string) => client.get<BookingSummaryDTO>(`/bookings/${bookingId}`),
    },

    payments: {
      createOrder: (bookingId: string, paymentMethod: PaymentMethodType = 'UPI') =>
        client.post<PaymentOrderDTO>('/payments/create-order', undefined, {
          booking_id: bookingId,
          payment_method: paymentMethod,
        }),
      verify: (bookingId: string, paymentId: string, signature = '') =>
        client.post<BookingSummaryDTO>('/payments/verify', undefined, {
          booking_id: bookingId,
          payment_id: paymentId,
          signature,
        }),
    },
  };
}

export type OnlyTicketsApi = ReturnType<typeof createOnlyTicketsApi>;
