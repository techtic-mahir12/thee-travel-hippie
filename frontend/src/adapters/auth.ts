/**
 * AuthAdapter (spec, architecture): how a visitor signs up and in.
 *
 * Today: email and password. Later: Google and Apple. The sign-up sheet renders `socialProviders` (disabled until
 * `enabled` is true) and calls only these functions, so adding a provider does not touch the sheet's logic.
 * The matching API adapter is backend/app/adapters/auth.py.
 */
import * as api from "../api";
import type { User } from "../types";

export interface AuthAdapter {
  provider: "email";
  signUp(d: { email: string; password: string; display_name: string }): Promise<User>;
  signIn(d: { email: string; password: string }): Promise<User>;
  signOut(): Promise<void>;
}

export const emailAuth: AuthAdapter = {
  provider: "email",
  signUp: async (d) => (await api.signUp(d)).user,
  signIn: async (d) => (await api.signIn(d)).user,
  signOut: () => api.signOut(),
};

/** Providers the sheet shows as "coming soon". Mirrors SOCIAL_PROVIDERS in the API adapter. */
export const socialProviders = [
  { id: "google", label: "Google", enabled: false },
  { id: "apple", label: "Apple", enabled: false },
] as const;

/** The adapter in use. */
export const authAdapter: AuthAdapter = emailAuth;
