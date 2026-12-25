"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Bike, Gauge, Mountain, Trophy, LogOut, RefreshCw, Clock3, Route, Zap } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Row = Record<string, any>;
const pick = (o: Row, keys: string[]) => {
  for (const k of keys) if (o?.[k] !== undefined && o?.[k] !== null && o?.[k] !== "") return o[k];
  return undefined;
};
const num = (v: any) => {
  if (typeof v === "number") return v;
  if (typeof v === "string") return Number(v.replace(",", ".").replace(/[^0-9.-]/g, "")) || 0;
  return 0;
};
const dateOf = (a: Row) => pick(a, ["startDatetime","startDateTime","start_datetime","startTime","start_time","startTimestamp","start_timestamp","activityDate","activity_date","startDate","start_date","date","createdAt","created_at","timestamp"]);
const nameOf = (a: Row) => String(pick(a, ["name","activityName","activity_name","title","workoutName","type"]) ?? "Séance MyWhoosh");
const distanceOf = (a: Row) => { const v = pick(a, ["distance","distanceMeters","distance_m","totalDistance","total_distance","distanceInMeters"]); if (v === undefined) return 0; const n = num(v); return ["distanceMeters","distance_m","distanceInMeters"].includes(["distance","distanceMeters","distance_m","totalDistance","total_distance","distanceInMeters"].find(k => a[k] !== undefined && a[k] !== null && a[k] !== "") || "") ? n / 1000 : n; };
const durationOf = (a: Row) => { const v = pick(a, ["rideDuration","durationSeconds","duration_seconds","movingTime","moving_time","duration","elapsedTime","elapsed_time"]); if (typeof v === "string" && v.includes(":")) { const [h="0",m="0",s="0"] = v.split(":"); return Number(h)*3600 + Number(m)*60 + Number(s); } return num(v); };
function extractRows(payload: any): Row[] {
  if (Array.isArray(payload)) return payload.filter(x => x && typeof x === "object");
  if (!payload || typeof payload !== "object") return [];
  for (const key of ["activities","data","items","results","activityList","activity_list"]) {
    const value = payload[key];
    if (Array.isArray(value)) return value.filter(x => x && typeof x === "object");
    if (value && typeof value === "object") {
      const nested = extractRows(value);
      if (nested.length) return nested;
    }
  }
  return [];
}
function durationLabel(seconds: number) {
  if (!seconds) return "—";
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2,"0")}` : `${m} min`;
}
function parseActivityDate(value: any): Date | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value === "number" || (typeof value === "string" && /^\\d+(\\.\\d+)?$/.test(value.trim()))) {
    const n = Number(value);
    const millis = Math.abs(n) < 1e12 ? n * 1000 : n;
    const d = new Date(millis);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
function dateLabel(value: any) {
  if (value === undefined || value === null || value === "") return "Date non fournie";
  const d = parseActivityDate(value);
  return d ? d.toLocaleDateString("fr-FR", { day:"2-digit", month:"short", year:"numeric", timeZone:"Europe/Paris" }) : String(value);
}
export default function Home() {
  const [connected,setConnected] = useState(false);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [activities,setActivities] = useState<any>(null);
  const [profile,setProfile] = useState<any>(null);
  const [gameData,setGameData] = useState<any>(null);
  const [username,setUsername] = useState("Athlète");
  const [rawOpen,setRawOpen] = useState(false);

  async function loadData() {
    setBusy(true); setError("");
    try {
      const [a,p] = await Promise.all([fetch("/api/activities",{cache:"no-store"}),fetch("/api/profile",{cache:"no-store"})]);
      if (a.status===401 || p.status===401) { setConnected(false); return; }
      const aj = await a.json(); const pj = await p.json();
      if (!a.ok) throw new Error(aj.error || "Erreur activités");
      setActivities(aj.data); setGameData(pj); setProfile(pj.profile || null); setUsername(pj.username || "Athlète"); if(pj.error) setError("Profil : "+pj.error); setConnected(true);
    } catch(e) { setError(e instanceof Error ? e.message : "Erreur de chargement."); }
    finally { setBusy(false); }
  }
  useEffect(()=>{ loadData(); },[]);
  async function login(e:React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r=await fetch("/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email,password})});
      const j=await r.json(); if(!r.ok) throw new Error(j.error || "Connexion refusée");
      setPassword(""); await loadData();
    } catch(e) { setError(e instanceof Error?e.message:"Connexion impossible."); }
    finally { setBusy(false); }
  }
  async function logout() { await fetch("/api/auth/logout",{method:"POST"}); setConnected(false);setActivities(null);setProfile(null);setGameData(null); }
  const rows = useMemo(()=>extractRows(activities),[activities]);
  const totalKm = rows.reduce((s,a)=>s+distanceOf(a),0);
  const totalSeconds = rows.reduce((s,a)=>s+durationOf(a),0);
  const chart = [...rows].reverse().slice(-12).map((a,i)=>({name:dateLabel(dateOf(a)),km:Number(distanceOf(a).toFixed(1)),index:i}));
  if(!connected) return <main className="login">
    <div className="eyebrow">MYWHOOSH · PERFORMANCE HUB</div>
    <h1>Ton tableau de bord.</h1>
    <p className="sub">Connecte ton compte pour charger tes données personnelles.</p>
    <form onSubmit={login}>
      <label className="field">Adresse e-mail MyWhoosh</label>
      <input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="toi@exemple.com"/>
      <label className="field">Mot de passe MyWhoosh</label>
      <input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mot de passe"/>
      <button className="btn" disabled={busy}>{busy?"Connexion…":"Se connecter à MyWhoosh"}</button>
    </form>
    {error&&<div className="error">{error}</div>}
    <p className="note">Connexion sécurisée côté serveur. Les identifiants ne sont pas enregistrés dans le tableau de bord. Cette intégration utilise des endpoints non officiels susceptibles d'évoluer.</p>
  </main>;

  return <main className="shell">
    <header className="top"><div className="brand">MYWHOOSH<span>.</span> DASHBOARD</div><div className="actions"><span className="pill">● Connecté</span><button className="btn" onClick={loadData} title="Actualiser" disabled={busy}><RefreshCw size={15}/></button><button className="btn" onClick={logout} title="Déconnexion"><LogOut size={15}/></button></div></header>
    <div className="eyebrow">ESPACE ATHLÈTE</div><h1 className="title">Bonjour {username}.</h1><p className="sub">Ton activité MyWhoosh, ton volume et ta progression au même endroit.</p>
    {error&&<p className="error">{error}</p>}
    <section className="grid">
      <div className="metric"><small>Activités récupérées</small><strong>{rows.length}</strong><em>Historique chargé</em></div>
      <div className="metric"><small>Distance cumulée</small><strong>{totalKm.toLocaleString("fr-FR",{maximumFractionDigits:1})} <small>km</small></strong><em>Sur les activités reçues</em></div>
      <div className="metric"><small>Temps total</small><strong>{durationLabel(totalSeconds)}</strong><em>Durée cumulée disponible</em></div>
      <div className="metric"><small>Progression joueur</small><strong>{profile?.level ?? "—"}</strong><em>{profile?.xp != null ? Number(profile.xp).toLocaleString("fr-FR")+" XP" : "Niveau joueur"}</em></div>
    </section>
    <section className="content">
      <div className="panel"><h2><Activity size={18} style={{verticalAlign:"middle",marginRight:8}}/>Volume des dernières séances</h2>
        {busy?<div className="empty">Synchronisation en cours…</div>:chart.length?<div style={{width:"100%",height:240}}><ResponsiveContainer><AreaChart data={chart}><defs><linearGradient id="kmFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#65a8ff" stopOpacity={0.35}/><stop offset="95%" stopColor="#65a8ff" stopOpacity={0.02}/></linearGradient></defs><CartesianGrid stroke="#26364d" strokeDasharray="3 3"/><XAxis dataKey="name" stroke="#8294ad" tick={{fontSize:10}}/><YAxis stroke="#8294ad" tick={{fontSize:10}}/><Tooltip contentStyle={{background:"#101d30",border:"1px solid #31445f",borderRadius:10}}/><Area type="monotone" dataKey="km" name="Distance (km)" stroke="#65a8ff" fill="url(#kmFill)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div>:<div className="empty">{activities?"Connexion établie, mais le format reçu ne contient pas encore de liste d'activités reconnue. Le retour brut ci-dessous permettra d'adapter le connecteur.":"Aucune activité reçue."}</div>}
      </div>
      <div className="panel"><h2><Trophy size={18} style={{verticalAlign:"middle",marginRight:8}}/>Progression du joueur</h2>
        {!profile?<div className="empty">Données de profil indisponibles pour le moment. Actualise la connexion MyWhoosh pour réessayer.</div>:<>
          <div className="row"><span>Niveau</span><strong>{profile.level ?? "—"}</strong></div>
          <div className="row"><span>Expérience</span><strong>{profile.xp != null ? Number(profile.xp).toLocaleString("fr-FR")+" XP" : "—"}</strong></div>
          <div className="row"><span>Crédits</span><strong>{profile.coins != null ? Number(profile.coins).toLocaleString("fr-FR") : "—"}</strong></div>
          <div className="row"><span>Gemmes</span><strong>{profile.gems != null ? Number(profile.gems).toLocaleString("fr-FR") : "—"}</strong></div>
          <div className="row"><span><Gauge size={15} style={{verticalAlign:"middle",marginRight:7}}/>FTP configurée</span><strong>{profile.ftp != null ? profile.ftp+" W" : "—"}</strong></div>
          <div className="row"><span>Puissance record · 5 s</span><strong>{profile.bestPower5s != null ? profile.bestPower5s+" W" : "—"}</strong></div>
          <div className="row"><span>Puissance record · 1 min</span><strong>{profile.bestPower1m != null ? profile.bestPower1m+" W" : "—"}</strong></div>
          <div className="row"><span>Puissance record · 5 min</span><strong>{profile.bestPower5m != null ? profile.bestPower5m+" W" : "—"}</strong></div>
          <div className="row"><span>Puissance record · 20 min</span><strong>{profile.bestPower20m != null ? profile.bestPower20m+" W" : "—"}</strong></div>
          <div className="row"><span><Mountain size={15} style={{verticalAlign:"middle",marginRight:7}}/>Dénivelé total</span><strong>{profile.totalElevation ?? "—"}</strong></div>
          <div className="row"><span><Bike size={15} style={{verticalAlign:"middle",marginRight:7}}/>Cadre · ID</span><strong>{profile.equipment?.frameId ?? "—"}</strong></div>
          <div className="row"><span>Casque · ID</span><strong>{profile.equipment?.helmetId ?? "—"}</strong></div>
          <div className="row"><span>Maillot · ID</span><strong>{profile.equipment?.jerseyId ?? "—"}</strong></div>
        </>}
      </div>
    </section>

    <section className="content">
      <div className="panel" style={{gridColumn:"1 / -1",padding:16}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap",marginBottom:12}}>
          <h2 style={{margin:0}}><Trophy size={18} style={{verticalAlign:"middle",marginRight:8}}/>Mes meilleurs temps</h2>
          {gameData?.routeBests?.length>0&&<div style={{display:"flex",gap:8,flexWrap:"wrap",fontSize:12}}>
            <span style={{padding:"5px 9px",borderRadius:20,background:"#173b36",color:"#86efac"}}>{gameData.routeBests.filter((r:any)=>r.completed).length} effectuées</span>
            <span style={{padding:"5px 9px",borderRadius:20,background:"#263449",color:"#cbd5e1"}}>{gameData.routeBests.length-gameData.routeBests.filter((r:any)=>r.completed).length} à découvrir</span>
          </div>}
        </div>
        {!gameData?.routeBests?.length?<div className="empty">{gameData?.routeHistoryError || "Historique des routes indisponible."}</div>:<>
          <div className="note" style={{marginBottom:10}}>{gameData.activityHistoryCount ?? 0} activités analysées · Classement par monde et route</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:8,maxHeight:430,overflowY:"auto",paddingRight:3}}>
            {gameData.routeBests.map((r:any)=><div key={String(r.worldId)+"-"+String(r.routeId)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"9px 11px",borderRadius:10,background:"#111e30",border:"1px solid #263449",minWidth:0}}>
              <div style={{minWidth:0}}>
                <div style={{fontSize:13,fontWeight:650,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.routeName}</div>
                <div style={{fontSize:11,color:"#8da1ba",marginTop:3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.worldName}{r.routeKm!=null?" · "+Number(r.routeKm).toFixed(1)+" km":""}</div>
              </div>
              <div style={{textAlign:"right",flexShrink:0}}>
                <div style={{fontSize:14,fontWeight:750,fontVariantNumeric:"tabular-nums",color:r.completed?"#86efac":"#94a3b8"}}>{r.completed&&r.bestTimeSeconds?durationLabel(r.bestTimeSeconds):"—"}</div>
                <div style={{fontSize:10,color:r.completed?"#86efac":"#8294ad",marginTop:2}}>{r.completed?(r.ridesFound+" sortie(s)"):"Non effectuée"}</div>
              </div>
            </div>)}
          </div>
          {gameData.routeHistoryError&&<p className="note">{gameData.routeHistoryError}</p>}
        </>}
      </div>
    </section>

    <section className="content">
      <div className="panel"><h2><Mountain size={18} style={{verticalAlign:"middle",marginRight:8}}/>Progression par monde</h2>
        {!gameData?.worlds?.length?<div className="empty">Catalogue des mondes indisponible.</div>:gameData.worlds.map((w:any)=>{
          const worldRoutes=(gameData?.routeBests||[]).filter((r:any)=>String(r.worldId)===String(w.id) || String(r.worldName||"").toLowerCase()===String(w.name||"").toLowerCase());
          const completed=worldRoutes.filter((r:any)=>r.completed);
          const total=worldRoutes.length;
          const pct=total?Math.round(completed.length/total*100):0;
          return <div key={String(w.id)} style={{padding:"12px 0",borderBottom:"1px solid #263449"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:7}}>
              <strong style={{fontSize:13}}>{w.name}</strong>
              <strong style={{fontSize:13,fontVariantNumeric:"tabular-nums",color:pct===100?"#86efac":"#dbeafe"}}>{total?pct+"%":"—"}</strong>
            </div>
            <div style={{height:9,borderRadius:99,background:"#263449",overflow:"hidden"}}>
              <div style={{height:"100%",width:pct+"%",borderRadius:99,background:"linear-gradient(90deg,#0ea5e9,#34d399)",transition:"width .3s"}}/>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",gap:8,marginTop:6,fontSize:11,color:"#8da1ba"}}>
              <span>{completed.length} / {total} routes effectuées</span>
              <span>{w.seasonPassRequired===true?"Season Pass requis":w.enabled===false?"Indisponible":"Progression"}</span>
            </div>
          </div>;
        })}
        <p className="note" style={{marginTop:10}}>La jauge correspond à la part des routes du monde retrouvées dans ton historique d'activités. Les routes sans correspondance ne sont pas comptées comme effectuées.</p>
      </div>
      <div className="panel"><h2><Route size={18} style={{verticalAlign:"middle",marginRight:8}}/>Routes du jeu ({gameData?.routes?.length ?? 0})</h2>
        {!gameData?.routes?.length?<div className="empty">Catalogue des routes indisponible.</div>:<div style={{maxHeight:360,overflowY:"auto"}}>{gameData.routes.map((r:any)=><div className="row" key={String(r.worldId)+"-"+String(r.id)}><span>{r.name}<small style={{display:"block",color:"#8294ad"}}>{r.worldName} · {r.km!=null?Number(r.km).toFixed(1)+" km":"distance inconnue"}{r.elevation!=null?" · "+r.elevation+" m D+":""}</small></span><strong>{r.availableForFreeRide===true?"Libre":r.availableForFreeRide===false?"Événement":"—"}</strong></div>)}</div>}
        <p className="note">Le catalogue MyWhoosh indique les routes proposées, mais ne confirme pas lesquelles sont personnellement débloquées.</p>
      </div>
    </section>
    <section className="content">
      <div className="panel"><h2><Trophy size={18} style={{verticalAlign:"middle",marginRight:8}}/>Succès et défis</h2>
        {!gameData?.achievements?.length?<div className="empty">Progression des succès indisponible.</div>:<>
          <div className="row"><span>Succès terminés</span><strong>{gameData.achievements.filter((a:any)=>a.complete).length} / {gameData.achievements.length}</strong></div>
          <div style={{maxHeight:300,overflowY:"auto"}}>{gameData.achievements.map((a:any)=><div className="row" key={a.id}><span>{a.id}<small style={{display:"block",color:"#8294ad"}}>{a.rewardCompleted?"Récompense récupérée":a.complete?"Terminé":"En cours"}</small></span><strong>{a.progress!=null?Math.round(Number(a.progress)*100)+"%":"—"}</strong></div>)}</div>
        </>}
      </div>
      <div className="panel"><h2><Bike size={18} style={{verticalAlign:"middle",marginRight:8}}/>Équipements du personnage</h2>
        {!profile?.equipment?<div className="empty">Équipements non disponibles.</div>:Object.entries({Cadre:profile.equipment.frameId,Vélo:profile.equipment.cycleId,Pneus:profile.equipment.tyreId,Casque:profile.equipment.helmetId,Maillot:profile.equipment.jerseyId,Gants:profile.equipment.glovesId,Chaussures:profile.equipment.shoesId,Lunettes:profile.equipment.glassesId,Chaussettes:profile.equipment.socksId,Masque:profile.equipment.maskId}).map(([label,value])=><div className="row" key={label}><span>{label}</span><strong>{value==null?"—":"ID "+value}</strong></div>)}
      </div>
    </section>
    <section className="panel"><h2><Route size={18} style={{verticalAlign:"middle",marginRight:8}}/>Historique des activités</h2>
      {!rows.length?<div className="empty">Aucune séance structurée n'est disponible pour l'instant.</div>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}><thead><tr>{["Date","Séance","Distance","Durée","Puissance moy.","FC moy.","Fichier FIT"].map(h=><th key={h} style={{textAlign:"left",padding:"12px 9px",color:"#8294ad",borderBottom:"1px solid #26364d"}}>{h}</th>)}</tr></thead><tbody>{rows.map((a,i)=><tr key={String(pick(a,["id","activityId","activity_id","fileId"])??i)}>{<><td style={{padding:"12px 9px",borderBottom:"1px solid #1e2d42"}}>{dateLabel(dateOf(a))}</td><td style={{padding:"12px 9px",borderBottom:"1px solid #1e2d42"}}>{nameOf(a)}</td><td style={{padding:"12px 9px",borderBottom:"1px solid #1e2d42"}}>{distanceOf(a)?distanceOf(a).toFixed(1)+" km":"—"}</td><td style={{padding:"12px 9px",borderBottom:"1px solid #1e2d42"}}>{durationLabel(durationOf(a))}</td><td style={{padding:"12px 9px",borderBottom:"1px solid #1e2d42"}}>{pick(a,["watt","avgPower","avg_power","averagePower","avg_power_w"])??"—"}</td><td style={{padding:"12px 9px",borderBottom:"1px solid #1e2d42"}}>{pick(a,["heartrate","avgHeartRate","avg_heart_rate","avg_hr_bpm","averageHeartRate"])??"—"}</td><td style={{padding:"12px 9px",borderBottom:"1px solid #1e2d42"}}>{pick(a,["activityFileId","fileId"]) ? <a href={"/api/activities/fit?fileId="+encodeURIComponent(String(pick(a,["activityFileId","fileId"])))} style={{color:"#93c5fd",textDecoration:"underline"}}>Télécharger FIT</a> : "—"}</td></>}</tr>)}</tbody></table></div>}
      <button className="btn" style={{marginTop:14}} onClick={()=>setRawOpen(v=>!v)}>{rawOpen?"Masquer":"Afficher"} les données API brutes</button>
      {rawOpen&&<pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:11,color:"#9fb3d1",maxHeight:280,overflow:"auto",marginTop:12}}>{JSON.stringify(activities,null,2).slice(0,16000)}</pre>}
    </section>
    <p className="note"><Clock3 size={13} style={{verticalAlign:"middle",marginRight:5}}/>Mode lecture seule. Les champs absents de la réponse MyWhoosh restent affichés comme indisponibles, sans données inventées.</p>
  </main>;
}
