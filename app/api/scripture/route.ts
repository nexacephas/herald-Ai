import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";

type BibleApiResult = {
  reference: string;
  text: string;
  translation_id: string;
  translation_name: string;
  translation_note: string;
};

export async function GET(request: NextRequest) {
  const current = await getCurrentProfile();
  if (!current?.user) {
    return NextResponse.json({ error: "Sign in to look up a Bible verse." }, { status: 401 });
  }
  if (!current.profile) {
    return NextResponse.json(
      { error: "Your account is not part of this media team." },
      { status: 403 },
    );
  }

  const reference = request.nextUrl.searchParams.get("reference")?.trim() ?? "";
  if (
    reference.length < 3 ||
    reference.length > 100 ||
    !/^[a-z0-9][a-z0-9\s:.,;/-]*$/i.test(reference)
  ) {
    return NextResponse.json(
      { error: "Enter a valid Bible reference, such as John 3:16." },
      { status: 400 },
    );
  }

  let response: Response;
  try {
    response = await fetch(
      `https://bible-api.com/${encodeURIComponent(reference)}?translation=web`,
      {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
  } catch (error) {
    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "The Bible source took too long to respond. Try again."
        : "The Bible source is unavailable. Check your connection and try again.";
    return NextResponse.json({ error: message }, { status: 503 });
  }

  if (!response.ok) {
    const invalidReference = response.status === 400 || response.status === 404;
    return NextResponse.json(
      {
        error:
          invalidReference
            ? "That Bible reference could not be found."
            : "The Bible source could not complete the lookup.",
      },
      {
        status:
          response.status === 400
            ? 400
            : response.status === 404
              ? 404
              : 502,
      },
    );
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    return NextResponse.json(
      { error: "The Bible source returned an invalid response." },
      { status: 502 },
    );
  }
  if (!isBibleApiResult(result)) {
    return NextResponse.json(
      { error: "The Bible source returned an invalid response." },
      { status: 502 },
    );
  }
  if (
    result.translation_id !== "web" ||
    !/world english bible/i.test(result.translation_name) ||
    !/public domain/i.test(result.translation_note)
  ) {
    return NextResponse.json(
      { error: "The Bible source did not return the required WEB translation." },
      { status: 502 },
    );
  }
  if (!result.text.trim()) {
    return NextResponse.json(
      { error: "No scripture text was returned for that reference." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    reference: result.reference,
    text: result.text,
    translation: result.translation_name,
    translationNote: result.translation_note,
    sourceUrl: "https://ebible.org/eng-web/copyright.htm",
  });
}

function isBibleApiResult(value: unknown): value is BibleApiResult {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const result = value as Record<string, unknown>;
  return (
    typeof result.reference === "string" &&
    typeof result.text === "string" &&
    typeof result.translation_id === "string" &&
    typeof result.translation_name === "string" &&
    typeof result.translation_note === "string"
  );
}
