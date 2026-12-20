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
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

    if (!url) {
      throw new Error("SUPABASE_URL environment variable is required");
    }

    if (!key) {
      throw new Error(
        "SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) environment variable is required"
      );
    }

    supabaseInstance = createClient<Database>(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return supabaseInstance;
}

function isSessionExpired(session: SessionRow, nowMs = Date.now()): boolean {
  if (!session.expires_at) {
    return false;
  }

  return new Date(session.expires_at).getTime() <= nowMs;
}

export async function getUserByTelegramId(
  telegramUserId: number
): Promise<UserRow | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("telegram_user_id", telegramUserId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function getActiveSessionForUser(
  userId: string
): Promise<SessionRow | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data || isSessionExpired(data)) {
    return null;
  }

  return data;
}

export async function getUserAndActiveSession(telegramUserId: number): Promise<{
  user: UserRow | null;
  session: SessionRow | null;
}> {
  const user = await getUserByTelegramId(telegramUserId);
  if (!user) {
    return { user: null, session: null };
  }

  const session = await getActiveSessionForUser(user.id);
  return { user, session };
}

export async function touchSession(
  sessionId: string,
  telegramChatId?: number
): Promise<void> {
  const supabase = getSupabase();
  const update: { last_seen_at: string; telegram_chat_id?: number } = {
    last_seen_at: new Date().toISOString(),
  };

  if (telegramChatId !== undefined) {
    update.telegram_chat_id = telegramChatId;
  }

  const { error } = await supabase
    .from("sessions")
    .update(update)
    .eq("id", sessionId);

  if (error) {
    throw error;
  }
}

export async function upsertUserAndCreateOrRefreshSession(
  profile: TelegramUserProfile,
  telegramChatId: number
): Promise<{
  user: UserRow;
  session: SessionRow;
  alreadyActive: boolean;
}> {
  const supabase = getSupabase();
  const nowIso = new Date().toISOString();

  // Only update profile fields so existing credit balances and limits are preserved.
  const { data: user, error: userError } = await supabase
    .from("users")
    .upsert(
      {
        telegram_user_id: profile.telegramUserId,
        username: profile.username ?? null,
        first_name: profile.firstName ?? null,
        last_name: profile.lastName ?? null,
      },
      { onConflict: "telegram_user_id" }
    )
    .select("*")
    .single();

  if (userError) {
    throw userError;
  }

  const { data: existingSession, error: sessionLookupError } = await supabase
    .from("sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (sessionLookupError) {
    throw sessionLookupError;
  }

  if (existingSession && !isSessionExpired(existingSession)) {
    const { data: refreshedSession, error: refreshError } = await supabase
      .from("sessions")
      .update({
        telegram_chat_id: telegramChatId,
        last_seen_at: nowIso,
      })
      .eq("id", existingSession.id)
      .select("*")
      .single();

    if (refreshError) {
      throw refreshError;
    }

    return {
      user,
      session: refreshedSession,
      alreadyActive: true,
    };
  }

  // Deactivate an expired session first so sessions_one_active_per_user_idx stays satisfied.
  if (existingSession) {
    const { error: deactivateError } = await supabase
      .from("sessions")
      .update({ is_active: false })
      .eq("id", existingSession.id);

    if (deactivateError) {
      throw deactivateError;
    }
  }

  const { data: newSession, error: insertError } = await supabase
    .from("sessions")
    .insert({
      user_id: user.id,
      telegram_chat_id: telegramChatId,
      is_active: true,
      logged_in_at: nowIso,
      last_seen_at: nowIso,
    })
    .select("*")
    .single();

  if (insertError) {
    throw insertError;
  }

  return {
    user,
    session: newSession,
    alreadyActive: false,
  };
}
