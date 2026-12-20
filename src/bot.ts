import { Bot } from "gramio";
import { registerCommands } from "./bot/commands.js";
import { registerMessageHandlers } from "./bot/messages.js";

let botInstance: Bot | null = null;
let initPromise: Promise<unknown> | null = null;

export function getBot(): Bot {
  if (!botInstance) {
    const token = process.env.TELEGRAM_TOKEN;
    if (!token) throw new Error("TELEGRAM_TOKEN environment variable is required");

    const bot = new Bot(token);
    registerCommands(bot);
    registerMessageHandlers(bot);
    botInstance = bot;
  }

  return botInstance;
}

export async function getInitializedBot(): Promise<Bot> {
  const bot = getBot();

  if (!initPromise) {
    initPromise = bot.init().catch((error) => {
      initPromise = null;
      throw error;
    });
  }

  await initPromise;
  return bot;
}
