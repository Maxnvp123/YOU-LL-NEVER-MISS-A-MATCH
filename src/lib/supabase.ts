import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const adminEmailsRaw = (import.meta.env.VITE_ADMIN_EMAILS || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const adminEmailAllowlist: string[] = adminEmailsRaw
  ? adminEmailsRaw
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  : [];

export function canManageMatches(
  userEmail: string | null | undefined,
  isProfileAdmin?: boolean
): boolean {
  if (!userEmail) return false;
  if (isProfileAdmin) return true;
  if (adminEmailAllowlist.length === 0) return true;
  return adminEmailAllowlist.includes(userEmail.toLowerCase());
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;
