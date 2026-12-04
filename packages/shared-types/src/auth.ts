/** Authentication and user account types mirroring FastAPI schemas. */

export interface AuthUser {
  id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  avatar_url: string | null;
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  is_phone_verified: boolean;
  created_at: string;
  selected_city?: { id: string; name: string; slug: string } | null;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface OTPSendPayload {
  phone_number: string;
  purpose: 'REGISTRATION' | 'LOGIN' | 'RESET';
}

export interface OTPVerifyPayload {
  verification_id: string;
  otp: string;
}

export interface CitySummary {
  id: string;
  name: string;
  state: string;
  slug: string;
  is_popular: boolean;
  image_url?: string | null;
}
