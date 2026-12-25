import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  // Profile/world/equipment endpoints are deliberately not guessed.
  // Add verified read-only endpoints here once the live response format is confirmed.
  return NextResponse.json({
    connected: true,
    whooshId: session.whooshId,
    username: session.username || null,
    note: "Profil détaillé, progression des mondes et équipement : connecteur à compléter après validation des endpoints MyWhoosh."
  });
}
