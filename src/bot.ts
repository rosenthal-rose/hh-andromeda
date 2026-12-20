import { Bot } from "gramio";
import { answerWithMockAgent } from "./agents/mock-router.js";
import {
  getUserAndActiveSession,
  touchSession,
  upsertUserAndCreateOrRefreshSession,
} from "./supabase.js";

let botInstance: Bot | null = null;
let initPromise: Promise<unknown> | null = null;

export function getBot(): Bot {
  if (!botInstance) {
    const token = process.env.TELEGRAM_TOKEN;
    if (!token) {
      throw new Error("TELEGRAM_TOKEN environment variable is required");
    }

    botInstance = new Bot(token)
      .command("start", async (ctx) => {
        const from = ctx.from;
        if (!from) {
          return ctx.send(
            "Unable to identify your Telegram account. Please try again in a private chat."
          );
        }

        const { session } = await getUserAndActiveSession(from.id);

        if (session) {
          await touchSession(session.id, ctx.chat.id);
          return ctx.send(
            "You already have an active session. Use /status to check your credits and limits."
          );
        }

        return ctx.send(
          "Welcome! You don't have an active session yet. Send /login to sign in and get started."
        );
      })
      .command("login", async (ctx) => {
        const from = ctx.from;
        if (!from) {
          return ctx.send(
            "Unable to identify your Telegram account. Please try again in a private chat."
          );
        }

        const { alreadyActive } = await upsertUserAndCreateOrRefreshSession(
          {
            telegramUserId: from.id,
            username: from.username ?? null,
            firstName: from.firstName ?? null,
            lastName: from.lastName ?? null,
          },
          ctx.chat.id
        );

        if (alreadyActive) {
          return ctx.send(
            "Your session is already active and has been refreshed. Use /status to view your credits and limits."
          );
        }

        return ctx.send(
          "You're now logged in! Your session is active. Use /status to view your credits and limits."
        );
      })
      .command("status", async (ctx) => {
        const from = ctx.from;
        if (!from) {
          return ctx.send(
            "Unable to identify your Telegram account. Please try again in a private chat."
          );
        }

        const { user, session } = await getUserAndActiveSession(from.id);

        if (!user) {
          return ctx.send(
            "No account found yet. Send /login to create your account and start a session."
          );
        }

        const lines = [
          `Credits: ${user.credits_balance}`,
          `Daily credit limit: ${user.daily_credit_limit}`,
          `Weekly credit limit: ${user.weekly_credit_limit}`,
        ];

        if (session) {
          await touchSession(session.id, ctx.chat.id);
          lines.push("Session: active");
        } else {
          lines.push("Session: inactive (send /login to sign in)");
        }

        return ctx.send(lines.join("\n"));
      })
      .command("help", (ctx) =>
        ctx.send(
          "Andromeda · comandos: /start, /login, /status y /help. " +
          "También puedes escribir un mensaje para probar los agentes en modo mock."
        )
      )
      .on("message", async (ctx) => {
        const message = ctx.text?.trim();
        if (!message || message.startsWith("/")) return;

        const reply = answerWithMockAgent(message);
        return ctx.send(reply.text);
      });
  }

  return botInstance;
}

export async function getInitializedBot(): Promise<Bot> {
  const bot = getBot();

  if (!initPromise) {
    initPromise = bot.init().catch((err) => {
      initPromise = null;
      throw err;
    });
  }

  await initPromise;
  return bot;
}
