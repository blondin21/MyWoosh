import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getActivities } from "@/lib/mywhoosh";

export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  try {
    const data = await getActivities(session);
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Lecture des activités impossible." }, { status: 502 });
  }
}
