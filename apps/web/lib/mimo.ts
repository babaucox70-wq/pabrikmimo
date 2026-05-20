/**
 * 9router client — used by all Next.js API routes.
 * Falls back to public tunnel URL if NINEROUTER_URL not set.
 */

const DEFAULT_URL = process.env.NINEROUTER_URL || "https://rsf27uf.abc-tunnel.us";
const KEY = process.env.NINEROUTER_KEY || "";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string | Array<{
    type: "text" | "image_url";
    text?: string;
    image_url?: { url: string };
  }>;
};

export async function chat(opts: {
  model?: string;
  messages: ChatMessage[];
  max_tokens?: number;
  temperature?: number;
  thinking?: boolean;
}): Promise<{ content: string; usage?: any }> {
  const model = opts.model || "xmtp/mimo-v2.5-pro";
  const body: any = {
    model,
    messages: opts.messages,
    max_tokens: opts.max_tokens ?? 1024,
    temperature: opts.temperature ?? 0.3,
    stream: false,
  };
  if (opts.thinking === false) {
    body.extra_body = { thinking: { enabled: false } };
  }

  const res = await fetch(`${DEFAULT_URL}/v1/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`9router ${res.status}: ${txt.slice(0, 300)}`);
  }

  const data = await res.json();
  const choice = data.choices?.[0]?.message;
  return {
    content: choice?.content || "",
    usage: data.usage,
  };
}

/** Strip ```json fences and parse. */
export function parseJsonLoose<T>(raw: string): T | null {
  let s = raw.trim();
  if (s.startsWith("```")) {
    s = s.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  }
  // Sometimes the model emits prose before JSON
  const firstBrace = s.search(/[\[{]/);
  if (firstBrace > 0) s = s.slice(firstBrace);
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
}
