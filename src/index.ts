import { timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { webhookHandler } from "gramio";
import { getInitializedBot } from "./bot.js";

const app = new Hono();

app.get("/", (c) => c.json({ ok: true, message: "hh-andromeda GramIO + Hono Telegram bot is running" }));
app.get("/api/webhook", (c) => c.json({ ok: true, message: "GramIO Telegram bot webhook is running" }));

app.post("/api/webhook", async (c) => {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const received = c.req.header("x-telegram-bot-api-secret-token");
  if (!expected || !received) return c.json({ ok: false, error: "Unauthorized" }, 401);

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) {
    return c.json({ ok: false, error: "Unauthorized" }, 401);
  }

  const bot = await getInitializedBot();
  const handle = webhookHandler(bot, "hono", { shouldWait: true });
  return handle(c);
});

app.onError((error, c) => {
  console.error("Unhandled request error", error);
  return c.json({ ok: false, error: "Internal server error" }, 500);
});

export default app;
