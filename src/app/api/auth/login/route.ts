import { NextResponse } from "next/server";
import { loginMyWhoosh } from "@/lib/mywhoosh";
import { saveSession } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) return NextResponse.json({ error: "E-mail et mot de passe requis." }, { status: 400 });
    const session = await loginMyWhoosh(String(email), String(password));
    await saveSession(session);
    return NextResponse.json({ ok: true, username: session.username });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Connexion impossible." }, { status: 502 });
  }
}
