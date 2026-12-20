import { Hono } from "hono";
import { webhookHandler } from "gramio";
import { getInitializedBot } from "../../bot.js";
import { matchesSecret } from "../security.js";

export function registerWebhookRoutes(app: Hono): void {
  app.get("/api/webhook", (c) =>
    c.json({ ok: true, message: "GramIO Telegram bot webhook is running" }),
  );

  app.post("/api/webhook", async (c) => {
    const received = c.req.header("x-telegram-bot-api-secret-token");
    if (!matchesSecret(process.env.TELEGRAM_WEBHOOK_SECRET, received)) {
      return c.json({ ok: false, error: "Unauthorized" }, 401);
    }

    const bot = await getInitializedBot();
    const handle = webhookHandler(bot, "hono", { shouldWait: true });
    return handle(c);
  });
}
