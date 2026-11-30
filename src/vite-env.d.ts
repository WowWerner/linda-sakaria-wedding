/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  /** Temporary: send RSVP texts through this URL (the Vercel /api/rsvp-sms function) instead of Supabase. */
  readonly VITE_SMS_ENDPOINT?: string;
}
