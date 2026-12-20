import { getUserAndActiveSession, touchSession } from "../supabase.js";

export async function hasActiveAgentSession(telegramUserId: number): Promise<boolean> {
  const { session } = await getUserAndActiveSession(telegramUserId);
  if (!session) return false;

  await touchSession(session.id);
  return true;
}
