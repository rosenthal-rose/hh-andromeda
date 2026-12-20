import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "./database.types.js";

export type UserRow = Tables<"users">;
export type SessionRow = Tables<"sessions">;

export interface TelegramUserProfile {
  telegramUserId: number;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

let supabaseInstance: SupabaseClient<Database> | null = null;

export function getSupabase(): SupabaseClient<Database> {
  if (!supabaseInstance) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
    if (!url) throw new Error("SUPABASE_URL environment variable is required");
    if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) environment variable is required");
    supabaseInstance = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseInstance;
}

export async function getUserByTelegramId(telegramUserId: number): Promise<UserRow | null> {
  const { data, error } = await getSupabase()
    .from("users").select("*").eq("telegram_user_id", telegramUserId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getActiveSessionForUser(userId: string): Promise<SessionRow | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase.from("sessions").select("*")
    .eq("user_id", userId).eq("is_active", true).maybeSingle();
  if (error) throw error;
  if (!data) return null;

  if (!data.expires_at || new Date(data.expires_at).getTime() <= Date.now()) {
    const { error: deactivateError } = await supabase.from("sessions")
      .update({ is_active: false }).eq("id", data.id).eq("is_active", true);
    if (deactivateError) throw deactivateError;
    return null;
  }
  return data;
}

export async function getUserAndActiveSession(telegramUserId: number): Promise<{
  user: UserRow | null;
  session: SessionRow | null;
}> {
  const user = await getUserByTelegramId(telegramUserId);
  if (!user) return { user: null, session: null };
  return { user, session: await getActiveSessionForUser(user.id) };
}

export async function touchSession(sessionId: string, telegramChatId?: number): Promise<void> {
  const update: { last_seen_at: string; telegram_chat_id?: number } = {
    last_seen_at: new Date().toISOString(),
  };
  if (telegramChatId !== undefined) update.telegram_chat_id = telegramChatId;
  const { error } = await getSupabase().from("sessions").update(update)
    .eq("id", sessionId).eq("is_active", true);
  if (error) throw error;
}

export async function upsertUserAndCreateOrRefreshSession(
  profile: TelegramUserProfile,
  telegramChatId: number
): Promise<{ user: UserRow; session: SessionRow; alreadyActive: boolean }> {
  const { data: user, error: userError } = await getSupabase().from("users")
    .upsert({
      telegram_user_id: profile.telegramUserId,
      username: profile.username ?? null,
      first_name: profile.firstName ?? null,
      last_name: profile.lastName ?? null,
    }, { onConflict: "telegram_user_id" }).select("*").single();
  if (userError) throw userError;

  const { data, error } = await getSupabase().rpc("login_telegram_user", {
    p_telegram_user_id: profile.telegramUserId,
    p_username: profile.username ?? null,
    p_first_name: profile.firstName ?? null,
    p_last_name: profile.lastName ?? null,
    p_telegram_chat_id: telegramChatId,
  });
  if (error) throw error;
  const payload = data as { session: SessionRow; already_active: boolean };
  return { user, session: payload.session, alreadyActive: payload.already_active };
}
