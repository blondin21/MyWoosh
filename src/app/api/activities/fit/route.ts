import { NextRequest, NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getActivities, getActivityFileDownload } from "@/lib/mywhoosh";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Downloads one FIT file belonging to the authenticated rider.
 * The file ID is checked against the rider's own activity list before asking
 * MyWhoosh for a temporary signed URL.
 */
export async function GET(request: NextRequest) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const fileId = request.nextUrl.searchParams.get("fileId")?.trim();
  if (!fileId || fileId.length > 200) {
    return NextResponse.json({ error: "Identifiant de fichier invalide." }, { status: 400 });
  }

  try {
    const payload = await getActivities(session);
    const data = payload?.data ?? payload;
    const rows = Array.isArray(data?.results) ? data.results : [];
    const owned = rows.some((activity: any) =>
      String(activity?.activityFileId ?? activity?.fileId ?? "") === fileId
    );
    if (!owned) return NextResponse.json({ error: "Ce fichier ne figure pas dans ton historique MyWhoosh." }, { status: 404 });

    const downloadUrl = await getActivityFileDownload(session, fileId);
    return NextResponse.redirect(downloadUrl, { status: 302 });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Téléchargement FIT impossible."
    }, { status: 502 });
  }
}
