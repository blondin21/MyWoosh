import type { MyWhooshSession } from "./session";

const LOGIN_URL = process.env.MYWHOOSH_LOGIN_URL || "https://services.mywhoosh.com/http-service/api/login";
const ACTIVITIES_URL = process.env.MYWHOOSH_ACTIVITIES_URL || "https://service14.mywhoosh.com/v2/rider/profile/activities";

/**
 * Unofficial community-documented MyWhoosh API adapter.
 * MyWhoosh does not advertise a public API; endpoints and payloads can change.
 * Keep calls read-only except the authentication request.
 */
export async function loginMyWhoosh(email: string, password: string) {
  const response = await fetch(LOGIN_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      Username: email,
      Password: password,
      Platform: process.env.MYWHOOSH_PLATFORM || "PC",
      Action: 1001,
      CorrelationId: crypto.randomUUID(),
      DeviceId: crypto.randomUUID(),
      Authorization: ""
    })
  });
  const raw = await response.text();
  let data: any;
  try { data = JSON.parse(raw); } catch { data = { message: raw }; }
  if (!response.ok) {
    throw new Error(data?.message || `MyWhoosh login failed (${response.status})`);
  }
  const accessToken = data.AccessToken || data.accessToken || data.access_token;
  const whooshId = data.WhooshId || data.whooshId || data.userId || data.UserId;
  if (!accessToken || !whooshId) {
    throw new Error("Réponse MyWhoosh inattendue. L'API a peut-être changé ou une validation de l'appareil est nécessaire.");
  }
  return { accessToken: String(accessToken), whooshId: String(whooshId), username: data.Username || email };
}


const PLAYER_DATA_URL = process.env.MYWHOOSH_PLAYER_DATA_URL || "https://services.mywhoosh.com/http-service/v1/player/player-data";

export async function getPlayerData(session: MyWhooshSession) {
  const response = await fetch(PLAYER_DATA_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "authorization": `Bearer ${session.accessToken}`
    },
    cache: "no-store",
    body: JSON.stringify({
      WhooshId: session.whooshId,
      Action: 1052,
      CorrelationId: crypto.randomUUID(),
      DeviceId: crypto.randomUUID(),
      Authorization: ""
    })
  });
  const raw = await response.text();
  let data: any;
  try { data = JSON.parse(raw); } catch { data = { raw }; }
  if (!response.ok) throw new Error(data?.message || `Player data API failed (${response.status})`);
  if (data?.error === true) throw new Error(data?.message || "MyWhoosh a refusé la lecture du profil.");
  return data;
}

export async function getActivities(session: MyWhooshSession) {
  const fetchPage = async (page: number) => {
    const response = await fetch(ACTIVITIES_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "authorization": `Bearer ${session.accessToken}`,
        "x-whoosh-id": session.whooshId
      },
      cache: "no-store",
      body: JSON.stringify({ page, sortDate: "DESC" })
    });
    const raw = await response.text();
    let data: any;
    try { data = JSON.parse(raw); } catch { data = { raw }; }
    if (!response.ok) throw new Error(data?.message || `Activities API failed (${response.status})`);
    if (data?.error === true) throw new Error(data?.message || "Lecture des activités refusée.");
    return data;
  };
  const first = await fetchPage(1);
  const firstData = first?.data ?? first;
  const totalPages = Math.max(1, Math.min(100, Number(firstData?.totalPages ?? first?.totalPages ?? 1)));
  const pages = await Promise.all(Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2)));
  const results = [
    ...(Array.isArray(firstData?.results) ? firstData.results : []),
    ...pages.flatMap((p: any) => {
      const d = p?.data ?? p;
      return Array.isArray(d?.results) ? d.results : [];
    })
  ];
  return {
    ...first,
    data: { ...firstData, results, currentPage: 1, totalPages, totalCount: firstData?.totalCount ?? results.length, pagesFetched: totalPages }
  };
}


const MAIN_API = process.env.MYWHOOSH_API_URL || "https://services.mywhoosh.com/http-service/v1";

async function getMyWhooshJson(session: MyWhooshSession, path: string) {
  const response = await fetch(`${MAIN_API}${path}`, {
    method: "GET",
    headers: {
      "authorization": `Bearer ${session.accessToken}`,
      "accept": "application/json",
      "x-whoosh-id": session.whooshId
    },
    cache: "no-store"
  });
  const raw = await response.text();
  let data: any;
  try { data = JSON.parse(raw); } catch { data = { raw }; }
  if (!response.ok) throw new Error(data?.message || `MyWhoosh ${path} failed (${response.status})`);
  return data;
}

export async function getWorldRouteCatalog(session: MyWhooshSession) {
  const [worlds, routes] = await Promise.all([
    getMyWhooshJson(session, "/game/game-title-data"),
    getMyWhooshJson(session, "/free-ride/routes")
  ]);
  return { worlds, routes };
}

export async function getPlayerAchievements(session: MyWhooshSession) {
  return getMyWhooshJson(session, `/achievement-trophies/player-achievement?UserId=${encodeURIComponent(session.whooshId)}`);
}

const ACTIVITY_FILE_URL = process.env.MYWHOOSH_ACTIVITY_FILE_URL || "https://service14.mywhoosh.com/v2/rider/profile/download-activity-file";

/** Request a short-lived download URL for one FIT file. */
export async function getActivityFileDownload(session: MyWhooshSession, fileId: string) {
  const response = await fetch(ACTIVITY_FILE_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "authorization": `Bearer ${session.accessToken}`,
      "x-whoosh-id": session.whooshId
    },
    cache: "no-store",
    body: JSON.stringify({ key: session.whooshId, fileId })
  });
  const raw = await response.text();
  let data: any;
  try { data = JSON.parse(raw); } catch { data = { raw }; }
  if (!response.ok || data?.error === true) {
    throw new Error(data?.message || `Téléchargement FIT refusé (${response.status}).`);
  }

  // The documented community client confirms that the API returns the
  // presigned URL as a string in the top-level "data" field.
  const url = typeof data?.data === "string" ? data.data :
    [data?.url, data?.downloadUrl, data?.download_url, data?.fileUrl, data?.file_url,
     data?.data?.url, data?.data?.downloadUrl, data?.data?.download_url,
     data?.data?.fileUrl, data?.data?.file_url, data?.data?.signedUrl,
     data?.data?.presignedUrl].find((value) => typeof value === "string");
  if (!url) {
    const keys = data && typeof data === "object" ? Object.keys(data).join(", ") : typeof data;
    throw new Error(`Réponse FIT MyWhoosh non reconnue (champs : ${keys || "aucun"}).`);
  }
  let parsed: URL;
  try { parsed = new URL(url); } catch { throw new Error("MyWhoosh a renvoyé une adresse FIT invalide."); }
  if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) {
    throw new Error("MyWhoosh a renvoyé une adresse FIT non sécurisée.");
  }
  return parsed.toString();
}
