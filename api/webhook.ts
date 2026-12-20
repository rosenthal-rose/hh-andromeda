import type { IncomingMessage, ServerResponse } from "node:http";
import { getInitializedBot } from "../src/bot.js";

type VercelRequest = IncomingMessage & {
  body?: unknown;
  query?: Record<string, string | string[]>;
};

type VercelResponse = ServerResponse & {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => VercelResponse;
};

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      return JSON.parse(req.body);
    }
    return req.body;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : undefined;
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      message: "GramIO Telegram bot webhook is running",
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  }

  try {
    const update = await readJsonBody(req);
    if (!update || typeof update !== "object") {
      return res.status(400).json({ ok: false, error: "Invalid update payload" });
    }

    const bot = await getInitializedBot();
    await bot.updates.handleUpdate(
      update as Parameters<typeof bot.updates.handleUpdate>[0]
    );

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Error handling Telegram update:", error);
    return res.status(500).json({ ok: false, error: "Internal Server Error" });
  }
}
