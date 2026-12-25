"use client";
import { useEffect, useState } from "react";
import { Activity, Bike, Gauge, Mountain, Trophy, LogOut, RefreshCw } from "lucide-react";

type ActivityPayload = any;
export default function Home() {
  const [connected,setConnected] = useState(false);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [activities,setActivities] = useState<ActivityPayload|null>(null);
  const [username,setUsername] = useState("");

  async function loadData() {
    setBusy(true); setError("");
    try {
      const [a,p] = await Promise.all([fetch("/api/activities"),fetch("/api/profile")]);
      if (a.status===401 || p.status===401) { setConnected(false); return; }
      const aj = await a.json(); const pj = await p.json();
      if (!a.ok) throw new Error(aj.error || "Erreur activités");
      setActivities(aj.data); setUsername(pj.username || "Athlète");
      setConnected(true);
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
  async function logout() { await fetch("/api/auth/logout",{method:"POST"}); setConnected(false);setActivities(null); }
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
    <p className="note">Connexion via une interface serveur. Le mot de passe n'est pas conservé dans la base de données. Cette intégration utilise des endpoints non officiels susceptibles d'évoluer. Une validation de nouvel appareil peut être demandée par MyWhoosh.</p>
  </main>;

  const raw = activities ? JSON.stringify(activities).toLowerCase() : "";
  const count = Array.isArray(activities?.data) ? activities.data.length :
    Array.isArray(activities?.activities) ? activities.activities.length : 0;
  return <main className="shell">
    <header className="top"><div className="brand">MYWHOOSH<span>.</span> DASHBOARD</div><div className="actions"><span className="pill">● Connecté</span><button className="btn" onClick={loadData} title="Actualiser"><RefreshCw size={15}/></button><button className="btn" onClick={logout} title="Déconnexion"><LogOut size={15}/></button></div></header>
    <div className="eyebrow">ESPACE ATHLÈTE</div><h1 className="title">Bonjour {username || "athlète"}.</h1><p className="sub">Tes données d'entraînement et ta progression, réunies au même endroit.</p>
    <section className="grid">
      <div className="metric"><small>Activités récupérées</small><strong>{count || "—"}</strong><em>Historique MyWhoosh</em></div>
      <div className="metric"><small>Niveau</small><strong>—</strong><em>Profil à synchroniser</em></div>
      <div className="metric"><small>Distance totale</small><strong>—</strong><em>En attente des données</em></div>
      <div className="metric"><small>XP / crédits</small><strong>—</strong><em>Profil à synchroniser</em></div>
    </section>
    <section className="content">
      <div className="panel"><h2><Activity size={18} style={{verticalAlign:"middle",marginRight:8}}/>Historique des activités</h2>
        {busy?<div className="empty">Synchronisation en cours…</div>:activities?<><div className="empty">Les données brutes de l'API sont bien reçues. La structure exacte de la réponse MyWhoosh doit maintenant être associée aux champs de l'historique pour afficher les séances, puissances, fréquences cardiaques et courbes.</div><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:11,color:"#9fb3d1",maxHeight:190,overflow:"auto"}}>{JSON.stringify(activities,null,2).slice(0,5000)}</pre></>:<div className="empty">Aucune activité chargée.</div>}
      </div>
      <div className="panel"><h2><Trophy size={18} style={{verticalAlign:"middle",marginRight:8}}/>Progression du joueur</h2><div className="empty">Niveau, XP, monnaie virtuelle, mondes, routes et équipement seront alimentés par les endpoints de profil après validation de leur format réel.</div>
        <div className="row"><span><Gauge size={15} style={{verticalAlign:"middle",marginRight:7}}/>Performances</span><span>À synchroniser</span></div>
        <div className="row"><span><Mountain size={15} style={{verticalAlign:"middle",marginRight:7}}/>Mondes & circuits</span><span>À synchroniser</span></div>
        <div className="row"><span><Bike size={15} style={{verticalAlign:"middle",marginRight:7}}/>Vélos & équipements</span><span>À synchroniser</span></div>
      </div>
    </section>
    {error&&<p className="error">{error}</p>}
    <p className="note">Mode lecture seule. Les endpoints privés de MyWhoosh ne sont pas officiellement garantis. Vérifie les conditions d'utilisation avant de connecter ton compte.</p>
  </main>;
}
