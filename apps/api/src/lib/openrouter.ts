import pino from "pino";

const logger = pino({ name: "openrouter" });

interface ChatPromptMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenRouterOptions {
  apiKey: string;
  model: string;
  messages: ChatPromptMessage[];
}

interface ChatCompletionChoice {
  message?: {
    content?: string;
  };
}

export async function callOpenRouter({ apiKey, model, messages }: OpenRouterOptions): Promise<string | null> {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": "https://tagvault.local",
        "X-Title": "TagVault",
      },
      body: JSON.stringify({
        model,
        messages,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logger.warn({ status: response.status, errorBody }, "OpenRouter request failed");
      return null;
    }

    const data = (await response.json()) as { choices?: ChatCompletionChoice[] };
    const first = data.choices?.[0]?.message?.content;
    return first ?? null;
  } catch (error) {
    logger.error({ err: error }, "OpenRouter request error");
    return null;
  }
}
