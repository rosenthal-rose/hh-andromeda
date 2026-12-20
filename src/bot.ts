import { Bot } from "gramio";

let botInstance: Bot | null = null;
let initPromise: Promise<unknown> | null = null;

export function getBot(): Bot {
  if (!botInstance) {
    const token = process.env.TELEGRAM_TOKEN;
    if (!token) {
      throw new Error("TELEGRAM_TOKEN environment variable is required");
    }

    botInstance = new Bot(token).command("start", (ctx) => ctx.send("<ok />"));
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
