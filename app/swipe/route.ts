import { NextResponse } from "next/server";
import { parseSwipeBody, SwipeError } from "@/lib/matching";
import { store } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const { profileId, direction } = parseSwipeBody(body);
    const result = await store.swipe(profileId, direction);
    if (result.match && result.profile) {
      return NextResponse.json({ match: true, profile: result.profile });
    }
    return NextResponse.json({ match: false });
  } catch (error) {
    if (error instanceof SwipeError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
