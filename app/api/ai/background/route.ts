import { NextResponse, type NextRequest } from "next/server";
import { readJsonObject } from "@/lib/api-input";
import { getCurrentProfile } from "@/lib/auth";
import {
  AiProviderError,
  generateBackgroundImage,
} from "@/lib/ai-provider";

const MAX_PROMPT_LENGTH = 1_500;

export async function POST(request: NextRequest) {
  const current = await getCurrentProfile();
  if (!current?.user) {
    return NextResponse.json(
      { error: "Sign in to generate a background." },
      { status: 401 },
    );
  }
  if (!current.profile) {
    return NextResponse.json(
      { error: "Your account is not part of this media team." },
      { status: 403 },
    );
  }

  const input = await readJsonObject(request, 8_000);
  if (!input.ok) {
    return NextResponse.json({ error: input.error }, { status: input.status });
  }
  const prompt = input.value.prompt;
  if (typeof prompt !== "string" || prompt.trim().length < 5) {
    return NextResponse.json(
      { error: "Describe the kind of background you want." },
      { status: 400 },
    );
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return NextResponse.json(
      { error: `Keep the prompt under ${MAX_PROMPT_LENGTH} characters.` },
      { status: 400 },
    );
  }

  const completePrompt = [
    "Scene description:",
    prompt.trim(),
    "Required output constraints:",
    "Create a church-appropriate, high-quality visual background only.",
    "No text, letters, numerals, words, typography, logos, symbols, or watermarks.",
    "No people, human figures, portraits, faces, or hands.",
    "Leave useful negative space near the center for text that the app will add later.",
  ].join(" ");

  try {
    const image = await generateBackgroundImage(completePrompt);
    return new Response(image, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Length": String(image.byteLength),
        "Content-Type": "image/jpeg",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AiProviderError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
