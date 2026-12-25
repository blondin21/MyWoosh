import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getPlayerData } from "@/lib/mywhoosh";

const obj = (v: any) => v && typeof v === "object" ? v : {};
const first = (o: any, keys: string[]) => {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null && o?.[k] !== "") return o[k];
  return null;
};

export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  try {
    const raw = await getPlayerData(session);
    const root = obj(raw?.PlayerDataStruct ?? raw?.playerDataStruct ?? raw?.data?.PlayerDataStruct ?? raw?.data);
    const personal = obj(root?.PlayerPersonalStruct ?? root?.playerPersonalStruct);
    const rider = obj(root?.PlayerProfileStruct ?? root?.playerProfileStruct);
    const game = obj(raw?.PlayerGameData ?? raw?.playerGameData);
    const equipment = {
      bike: first(rider, ["FrameId", "CycleId", "BikeId"]),
      helmet: first(rider, ["HelmetId"]),
      wheels: first(rider, ["TyreId", "WheelId"]),
      jersey: first(rider, ["JerseyId"]),
      gloves: first(rider, ["GlovesId"]),
      shoes: first(rider, ["ShoesId"]),
      glasses: first(rider, ["GlassesId"])
    };
    return NextResponse.json({
      connected: true,
      username: session.username || first(rider, ["PlayerFirstName", "Name"]) || "Athlète",
      profile: {
        level: first(personal, ["PlayerLevel", "Level"]),
        xp: first(personal, ["PlayerXP", "XP", "Experience"]),
        coins: first(personal, ["Coins", "CoinBalance"]),
        gems: first(personal, ["Gems", "GemBalance"]),
        ftp: first(personal, ["FtpPlayer", "FTP"]),
        totalKilometers: first(personal, ["TotalKilometers"]),
        totalElevation: first(personal, ["TotalElevation"]),
        totalCalories: first(personal, ["TotalCaloriesBurn"]),
        averagePower: first(personal, ["AveragePower"]),
        averageHeartRate: first(personal, ["AverageHeartRate"]),
        bestPower5s: first(personal, ["BestPower5Second"]),
        bestPower1m: first(personal, ["BestPower1Minute"]),
        bestPower5m: first(personal, ["BestPower5Minute"]),
        bestPower20m: first(personal, ["BestPower20Minute"]),
        equipment,
        measureUnit: first(game, ["MeasureUnit"])
      },
      source: "MyWhoosh player-data (lecture seule)"
    });
  } catch (error) {
    return NextResponse.json({
      connected: true,
      username: session.username || "Athlète",
      profile: null,
      error: error instanceof Error ? error.message : "Lecture du profil MyWhoosh impossible."
    }, { status: 502 });
  }
}
