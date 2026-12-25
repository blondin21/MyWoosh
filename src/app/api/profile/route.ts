import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { getPlayerData, getWorldRouteCatalog, getPlayerAchievements } from "@/lib/mywhoosh";

const obj = (v: any) => v && typeof v === "object" ? v : {};
const first = (o: any, keys: string[]) => {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null && o?.[k] !== "") return o[k];
  return null;
};
const arr = (v: any) => Array.isArray(v) ? v : [];

export async function GET() {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  try {
    const [raw, catalogResult, achievementsResult] = await Promise.allSettled([
      getPlayerData(session),
      getWorldRouteCatalog(session),
      getPlayerAchievements(session)
    ]);
    if (raw.status === "rejected") throw raw.reason;
    const playerData = obj(raw.value?.PlayerDataStruct ?? raw.value?.playerDataStruct ?? raw.value?.data?.PlayerDataStruct ?? raw.value?.data);
    const personal = obj(playerData.PlayerPersonalStruct ?? playerData.playerPersonalStruct);
    const rider = obj(playerData.PlayerProfileStruct ?? playerData.playerProfileStruct);
    const game = obj(raw.value?.PlayerGameData ?? raw.value?.playerGameData);
    const equipment = {
      frameId: first(rider, ["FrameId"]),
      cycleId: first(rider, ["CycleId"]),
      helmetId: first(rider, ["HelmetId"]),
      tyreId: first(rider, ["TyreId"]),
      jerseyId: first(rider, ["JerseyId"]),
      glovesId: first(rider, ["GlovesId"]),
      shoesId: first(rider, ["ShoesId"]),
      glassesId: first(rider, ["GlassesId"]),
      socksId: first(rider, ["SocksId"]),
      maskId: first(rider, ["MaskId"]),
      hairId: first(rider, ["HairId"]),
      facialHairId: first(rider, ["FacialHairId"])
    };

    let worlds: any[] = [];
    let routes: any[] = [];
    let worldsError: string | null = null;
    if (catalogResult.status === "fulfilled") {
      const rawWorlds = catalogResult.value.worlds;
      const rawRoutes = catalogResult.value.routes;
      worlds = arr(rawWorlds?.Worlds ?? rawWorlds?.worlds ?? rawWorlds?.data?.Worlds);
      const groups = arr(rawRoutes?.data ?? rawRoutes);
      routes = groups.flatMap((w: any) => arr(w?.Routes ?? w?.routes).map((r: any) => ({
        id: r.Id ?? r.id,
        name: r.Name ?? r.name ?? "Route",
        worldId: w.WorldId ?? w.worldId,
        worldName: w.WorldName ?? w.worldName ?? "Monde",
        km: r.Km ?? r.km ?? null,
        elevation: r.Elevation ?? r.elevation ?? null,
        difficulty: r.Difficulty ?? r.difficulty ?? null,
        availableForFreeRide: r.bIsAvailableForFreeRide ?? r.isAvailableForFreeRide ?? null,
        availableForEvents: r.bIsAvailableForEvents ?? r.isAvailableForEvents ?? null
      })));
    } else worldsError = catalogResult.reason instanceof Error ? catalogResult.reason.message : "Catalogue indisponible.";

    let achievements: any[] = [];
    let achievementStats: any = null;
    let achievementsError: string | null = null;
    if (achievementsResult.status === "fulfilled") {
      const a = achievementsResult.value;
      achievements = arr(a?.achievementProgressArr).map((x: any) => ({
        id: x.achievementId,
        progress: x.achievementProgress ?? null,
        complete: x.isComplete === true,
        rewardCompleted: x.isRewardCompleted === true
      }));
      achievementStats = {
        distance: a?.distanceStat ?? null,
        elevation: a?.elevationStat ?? null,
        time: a?.timeStat ?? null,
        segments: a?.segmentStat ?? null,
        workouts: a?.workoutStat ?? null,
        events: a?.normalEventParticipatedStat ?? null
      };
    } else achievementsError = achievementsResult.reason instanceof Error ? achievementsResult.reason.message : "Succès indisponibles.";

    return NextResponse.json({
      connected: true,
      username: session.username || first(rider, ["PlayerFirstName", "Name"]) || "Athlète",
      profile: {
        level: first(personal, ["PlayerLevel"]),
        xp: first(personal, ["PlayerXP"]),
        coins: first(personal, ["Coins"]),
        gems: first(personal, ["Gems"]),
        ftp: first(personal, ["FtpPlayer"]),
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
      worlds: worlds.map((w: any) => ({
        id: w.WorldID ?? w.WorldId ?? w.id,
        name: w.WorldName ?? w.name ?? "Monde",
        enabled: w.isEnabled ?? w.IsEnabled ?? null,
        seasonPassRequired: w.SeasonPassRequired ?? w.seasonPassRequired ?? null,
        seasonal: w.bIsSeasonalContentAvailable ?? w.isSeasonalContentAvailable ?? null
      })),
      routes,
      achievements,
      achievementStats,
      availability: { worldsError, achievementsError },
      note: "Le catalogue décrit les mondes et routes proposés par le jeu. Le statut de déblocage individuel d'une route n'est pas exposé par ce catalogue."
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
