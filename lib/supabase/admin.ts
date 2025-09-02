//```ts file="lib/supabase/admin.ts"
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js"

export function createAdminClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRole) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  }
  // NOTE: Service role bypasses RLS. Only use in server-only contexts (API routes, server actions).
  return createSupabaseClient(url, serviceRole, { auth: { persistSession: false, autoRefreshToken: false } })
}
