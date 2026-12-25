import { createHash } from "node:crypto";
import { sqlClient } from "@/lib/db";

type Row = Record<string, unknown>;
function first(row: Row, keys: string[]) {
  for (const key of keys) if (row[key] !== undefined && row[key] !== null && row[key] !== "") return row[key];
  return null;
}
function numeric(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) { const n = Number(value.replace(",", ".")); return Number.isFinite(n) ? n : null; }
  return null;
}
function rowsFrom(payload: unknown): Row[] {
  if (Array.isArray(payload)) return payload.filter((x): x is Row => !!x && typeof x === "object");
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Row;
  for (const key of ["activities", "data", "items", "results", "activityList", "activity_list"]) {
    const value = obj[key];
    if (Array.isArray(value)) return value.filter((x): x is Row => !!x && typeof x === "object");
    if (value && typeof value === "object") { const nested = rowsFrom(value); if (nested.length) return nested; }
  }
  return [];
}

/** Store a raw, read-only snapshot and normalized fields for each activity. */
export async function persistActivities(whooshId: string, payload: unknown) {
  const sql = sqlClient();
  await sql`CREATE TABLE IF NOT EXISTS mywhoosh_activities (
    whoosh_id text NOT NULL,
    activity_key text NOT NULL,
    activity_date timestamptz NULL,
    activity_name text NULL,
    distance_km double precision NULL,
    duration_seconds double precision NULL,
    avg_power double precision NULL,
    avg_heart_rate double precision NULL,
    raw_data jsonb NOT NULL,
    synced_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (whoosh_id, activity_key)
  )`;
  const rows = rowsFrom(payload);
  for (const row of rows) {
    const rawId = first(row, ["id", "activityId", "activity_id", "fileId", "activityFileId"]);
    const activityKey = String(rawId ?? createHash("sha256").update(JSON.stringify(row)).digest("hex"));
    const dateValue = first(row, ["startDatetime", "startDateTime", "start_datetime", "startTime", "start_time", "activityDate", "activity_date", "startDate", "start_date", "date", "createdAt", "created_at"]);
    const dateNumber = typeof dateValue === "number" || (typeof dateValue === "string" && /^\\d+(\\.\\d+)?$/.test(dateValue.trim())) ? Number(dateValue) : null;
    const parsedDate = dateValue ? new Date(dateNumber !== null ? (Math.abs(dateNumber) < 1e12 ? dateNumber * 1000 : dateNumber) : String(dateValue)) : null;
    const validDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null;
    const distanceRaw = numeric(first(row, ["distance", "distanceMeters", "distance_m", "totalDistance", "total_distance", "distanceInMeters"]));
    const distanceField = ["distance", "distanceMeters", "distance_m", "totalDistance", "total_distance", "distanceInMeters"].find(key => row[key] !== undefined && row[key] !== null && row[key] !== "");
    const distanceKm = distanceRaw === null ? null : (["distanceMeters", "distance_m", "distanceInMeters"].includes(distanceField ?? "") ? distanceRaw / 1000 : distanceRaw);
    await sql`INSERT INTO mywhoosh_activities
      (whoosh_id, activity_key, activity_date, activity_name, distance_km, duration_seconds, avg_power, avg_heart_rate, raw_data, synced_at)
      VALUES (${whooshId}, ${activityKey}, ${validDate}, ${String(first(row, ["name", "activityName", "activity_name", "title", "workoutName", "type"]) ?? "Séance MyWhoosh")},
      ${distanceKm}, ${(() => { const d = first(row, ["rideDuration", "durationSeconds", "duration_seconds", "movingTime", "moving_time", "duration", "elapsedTime", "elapsed_time"]); if (typeof d === "string" && d.includes(":")) { const [h="0",m="0",s="0"] = d.split(":"); return Number(h)*3600 + Number(m)*60 + Number(s); } return numeric(d); })()},
      ${numeric(first(row, ["watt", "avgPower", "avg_power", "averagePower", "avg_power_w"]))},
      ${numeric(first(row, ["heartrate", "avgHeartRate", "avg_heart_rate", "avg_hr_bpm", "averageHeartRate"]))},
      ${JSON.stringify(row)}::jsonb, now())
      ON CONFLICT (whoosh_id, activity_key) DO UPDATE SET
        activity_date=EXCLUDED.activity_date, activity_name=EXCLUDED.activity_name,
        distance_km=EXCLUDED.distance_km, duration_seconds=EXCLUDED.duration_seconds,
        avg_power=EXCLUDED.avg_power, avg_heart_rate=EXCLUDED.avg_heart_rate,
        raw_data=EXCLUDED.raw_data, synced_at=now()`;
  }
  return { received: rows.length, stored: rows.length };
}
