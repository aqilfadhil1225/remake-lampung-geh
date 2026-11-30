import { apiFetch, ApiClientError } from "@/lib/api/client";
import { NextResponse } from "next/server";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return NextResponse.json(
      { message: "Invalid article ID." },
      { status: 400 },
    );
  }

  try {
    await apiFetch<{ queued?: boolean }>(`/articles/${id}/view`, {
      method: "POST",
    });
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) {
      return NextResponse.json(
        { message: "Article not found." },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { message: "Failed to record article view." },
      { status: 502 },
    );
  }

  return NextResponse.json({ queued: true }, { status: 202 });
}
