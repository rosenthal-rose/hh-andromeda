import { Hono } from "hono";
import { registerAdminRoutes } from "./http/routes/admin.js";
import { registerHealthRoutes } from "./http/routes/health.js";
import { registerWebhookRoutes } from "./http/routes/webhook.js";

const app = new Hono();

registerHealthRoutes(app);
registerWebhookRoutes(app);
registerAdminRoutes(app);

app.onError((error, c) => {
  console.error("Unhandled request error", error);
  return c.json({ ok: false, error: "Internal server error" }, 500);
});

export default app;
