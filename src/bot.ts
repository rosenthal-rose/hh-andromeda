import { Bot } from "gramio";

let botInstance: Bot | null = null;
let initPromise: Promise<unknown> | null = null;

export function getBot(): Bot {
  if (!botInstance) {
    const token = process.env.TELEGRAM_TOKEN;
    if (!token) {
      throw new Error("TELEGRAM_TOKEN environment variable is required");
    }

    botInstance = new Bot(token)
      .command("start", (ctx) => ctx.send("<ok />"))
      .command("status", (ctx) => {
        const credits = process.env.CREDITS_BALANCE ?? "0";
        const dailyLimit = process.env.DAILY_CREDIT_LIMIT ?? "0";
        const weeklyLimit = process.env.WEEKLY_CREDIT_LIMIT ?? "0";

        return ctx.send(
          [
            `Credits: ${credits}`,
            `Daily credit limit: ${dailyLimit}`,
            `Weekly credit limit: ${weeklyLimit}`,
          ].join("\n")
        );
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
