import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getActivities } from "@/lib/mywhoosh";
import { persistActivities } from "@/lib/activity-store";

export const runtime = "nodejs";

export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  try {
    const data = await getActivities(session);
    let persistence: { received: number; stored: number } | { error: string } = { received: 0, stored: 0 };
    try { persistence = await persistActivities(session.whooshId, data); }
    catch (error) { persistence = { error: error instanceof Error ? error.message : "Écriture Neon impossible." }; }
    return NextResponse.json({ data, persistence });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Lecture des activités impossible." }, { status: 502 });
  }
}
