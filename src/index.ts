import { Hono } from "hono";
import { webhookHandler } from "gramio";
import { getInitializedBot } from "./bot.js";

const app = new Hono();

app.get("/", (c) =>
  c.json({
    ok: true,
    message: "hh-andromeda GramIO + Hono Telegram bot is running",
  })
);

app.get("/api/webhook", (c) =>
  c.json({
    ok: true,
    message: "GramIO Telegram bot webhook is running",
  })
);

app.post("/api/webhook", async (c) => {
  const bot = await getInitializedBot();
  const handle = webhookHandler(bot, "hono", { shouldWait: true });
  return handle(c);
});

export default app;
