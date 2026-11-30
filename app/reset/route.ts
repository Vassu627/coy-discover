import { NextResponse } from "next/server";
import { store } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Demo helper. Clears swipes and matches so the deck can be shown again. */
export async function POST() {
  await store.reset();
  return NextResponse.json({ ok: true });
}
