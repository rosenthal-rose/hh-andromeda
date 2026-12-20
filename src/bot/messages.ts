import type { Bot } from "gramio";
import { hasActiveAgentSession } from "../agents/access.js";
import { answerWithMockAgent } from "../agents/mock-router.js";

export function registerMessageHandlers(bot: Bot): void {
  bot.on("message", async (ctx) => {
    const message = ctx.text?.trim();
    if (!message || message.startsWith("/")) return;

    if (!ctx.from || !(await hasActiveAgentSession(ctx.from.id))) {
      return ctx.send("Please log in first with /login.");
    }

    const reply = answerWithMockAgent(message);
    return ctx.send(reply.text);
  });
}
