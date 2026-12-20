import { Hono } from "hono";
import { matchesSecret } from "../security.js";

export function registerAdminRoutes(app: Hono): void {
  app.post("/api/admin/set-webhook", async (c) => {
    const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
    const received = c.req.header("x-telegram-bot-api-secret-token");
    const token = process.env.TELEGRAM_TOKEN;

    if (!expected || !received || !token) {
      return c.json({ ok: false, error: "Webhook setup is not configured" }, 503);
    }
    if (!matchesSecret(expected, received)) {
      return c.json({ ok: false, error: "Unauthorized" }, 401);
    }

    const webhookUrl = new URL("/api/webhook", c.req.url).toString();
    const telegramResponse = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: webhookUrl, secret_token: expected }),
    });

    const result = await telegramResponse.json() as { ok?: boolean; description?: string };
    if (!telegramResponse.ok || !result.ok) {
      console.error("Telegram setWebhook failed", {
        status: telegramResponse.status,
        description: result.description,
      });
      return c.json({ ok: false, error: "Telegram rejected webhook configuration" }, 502);
    }

    return c.json({ ok: true, webhookUrl });
  });
}
