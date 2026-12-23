import "server-only";

const TEXT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const DAILY_LIMIT_MESSAGE =
  "Herald AI has reached Cloudflare's free daily AI allowance or temporary request limit. Try again later; the free allowance resets at 00:00 UTC.";

export type WritingMessages = {
  system: string;
  user: string;
};

export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AiProviderError";
  }
}

export async function generateWritingDraft(messages: WritingMessages) {
  const result = await runCloudflareModel(
    TEXT_MODEL,
    {
      messages: [
        { role: "system", content: messages.system },
        { role: "user", content: messages.user },
      ],
      max_tokens: 700,
      temperature: 0.65,
    },
    30_000,
  );
  if (!isRecord(result) || typeof result.response !== "string") {
    throw new AiProviderError(
      "Cloudflare Workers AI returned an invalid writing response.",
      502,
    );
  }
  const draft = result.response.trim();
  if (!draft) {
    throw new AiProviderError("The AI returned an empty draft. Please try again.", 502);
  }
  return draft;
}

export async function generateBackgroundImage(prompt: string) {
  const result = await runCloudflareModel(
    IMAGE_MODEL,
    { prompt, steps: 4 },
    60_000,
  );
  if (!isRecord(result) || typeof result.image !== "string") {
    throw new AiProviderError(
      "Cloudflare Workers AI returned an invalid image response.",
      502,
    );
  }
  return decodeImage(result.image);
}

async function runCloudflareModel(
  modelId: string,
  input: Record<string, unknown>,
  timeoutMs: number,
) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken) {
    throw new AiProviderError(
      "Cloudflare Workers AI is not configured. Ask an admin to add the server-side account ID and API token.",
      503,
    );
  }

  let response: Response;
  try {
    response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${modelId}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(input),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new AiProviderError(
        "The AI request took too long. Please try again.",
        504,
      );
    }
    throw new AiProviderError(
      "Cloudflare Workers AI is temporarily unavailable. Check your connection and try again.",
      503,
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new AiProviderError(
      "Cloudflare Workers AI returned an unreadable response.",
      502,
    );
  }

  const errorMessage = readProviderError(payload);
  if (!response.ok || !isRecord(payload) || payload.success !== true) {
    if (
      response.status === 429 ||
      /daily|neuron|quota|rate.?limit|free.+(?:limit|allocation)|(?:limit|allocation).+exceed/i.test(
        errorMessage,
      )
    ) {
      throw new AiProviderError(DAILY_LIMIT_MESSAGE, 429);
    }
    if (response.status === 401 || response.status === 403) {
      throw new AiProviderError(
        "Cloudflare rejected the AI credentials. Check the account ID and Workers AI token permissions.",
        503,
      );
    }
    throw new AiProviderError(
      "Cloudflare Workers AI could not complete the request. Please try again later.",
      response.status >= 500 ? 503 : 502,
    );
  }

  if (!("result" in payload)) {
    throw new AiProviderError(
      "Cloudflare Workers AI returned an invalid response.",
      502,
    );
  }
  return payload.result;
}

function decodeImage(base64: string) {
  if (
    base64.length === 0 ||
    base64.length > Math.ceil((MAX_IMAGE_BYTES * 4) / 3) ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) ||
    base64.length % 4 === 1
  ) {
    throw new AiProviderError(
      "The generated image was empty or larger than the storage limit.",
      502,
    );
  }

  let binary: string;
  try {
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    binary = atob(padded);
  } catch {
    throw new AiProviderError(
      "Cloudflare Workers AI returned an invalid image.",
      502,
    );
  }
  if (binary.length === 0 || binary.length > MAX_IMAGE_BYTES) {
    throw new AiProviderError(
      "The generated image was larger than the storage limit.",
      502,
    );
  }

  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function readProviderError(value: unknown) {
  if (!isRecord(value) || !Array.isArray(value.errors)) {
    return "";
  }
  return value.errors
    .map((item) =>
      isRecord(item) && typeof item.message === "string" ? item.message : "",
    )
    .filter(Boolean)
    .join(" ");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
