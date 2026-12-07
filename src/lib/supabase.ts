import { createClient } from '@supabase/supabase-js';

// Placeholders keep the page from crashing when .env is missing (local editing).
// RSVPs and reactions won't save until real values are set in .env.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'http://localhost:54321',
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key',
);
