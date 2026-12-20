import { Hono } from "hono";

export function registerHealthRoutes(app: Hono): void {
  app.get("/", (c) =>
    c.json({ ok: true, message: "hh-andromeda GramIO + Hono Telegram bot is running" }),
  );
}
