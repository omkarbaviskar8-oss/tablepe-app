"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const PREMIUM_LIST = [
  { key: "photoGallery", label: "📸 डिश फोटो गॅलरी" },
  { key: "auditLog", label: "🛡️ अँटी-चोरी लॉग" },
  { key: "managerPin", label: "🔑 मॅनेजर सब-PIN" },
  { key: "waitingList", label: "⏳ वेटिंग लिस्ट" },
  { key: "customBranding", label: "🎨 कस्टम लोगो/कलर" },
  { key: "waiterTimer", label: "⏱️ वेटर कॉल टायमर" },
  { key: "tablePasscode", label: "🔐 टेबल पासकोड" },
  { key: "vipCabin", label: "🥂 VIP / AC केबिन" },
  { key: "preOrder", label: "📦 प्री-बुकिंग व पार्सल" },
];

export default function HQControlPage() {
  const [auth, setAuth] = useState(false);
  const [code, setCode] = useState("");
  const [hotels, setHotels] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [pin, setPin] = useState("");
  const [plan, setPlan] = useState("silver");
  const [theme, setTheme] = useState("slate");
  const [toast, setToast] = useState("");

  async function loadHotels() {
    const { data } = await supabase.from("hotels").select("*").order("created_at", { ascending: false });
    if (data) setHotels(data);
  }

  useEffect(() => {
    if (auth) loadHotels();
  }, [auth]);

  function copyLink(txt: string, msg: string) {
    navigator.clipboard.writeText(txt);
    setToast(msg);
    setTimeout(() => setToast(""), 2000);
  }

  async function togglePremiumUnlock(h: any, key: string) {
    const prevUnlocked = h.settings?.premiumUnlocked || {};
    const nextUnlocked = { ...prevUnlocked, [key]: !prevUnlocked[key] };
    const nextSettings = { ...(h.settings || {}), premiumUnlocked: nextUnlocked };
    const { error } = await supabase.from("hotels").update({ settings: nextSettings }).eq("id", h.id);
    if (error) setToast("Premium अपडेट एरर ❌");
    else setToast(nextUnlocked[key] ? "👑 Premium अनलॉक केले ✅" : "🔒 Premium लॉक केले");
    setTimeout(() => setToast(""), 2000);
    loadHotels();
  }

  async function toggleAllPremium(h: any, enable: boolean) {
    const nextUnlocked: Record<string, boolean> = {};
    PREMIUM_LIST.forEach((p) => { nextUnlocked[p.key] = enable; });
    const nextSettings = { ...(h.settings || {}), premiumUnlocked: nextUnlocked };
    await supabase.from("hotels").update({ settings: nextSettings }).eq("id", h.id);
    setToast(enable ? "👑 सर्व Premium अनलॉक केले ✅" : "🔒 सर्व Premium बंद केले");
    setTimeout(() => setToast(""), 2000);
    loadHotels();
  }

  if (!auth) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-white">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4 text-center">
          <h1 className="text-xl font-extrabold">⚙️ HQ Control</h1>
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Master Code" className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-center text-white" />
          <button onClick={() => setAuth(code === (process.env.NEXT_PUBLIC_HQ_MASTER_CODE || "OMKAR2026"))} className="w-full bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl">Unlock HQ</button>
        </div>
      </div>
    );
  }

  async function addHotel() {
    if (!name || !owner || pin.length < 4) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    await supabase.from("hotels").insert({ id, name, owner_name: owner, pin, plan, theme });
    setName(""); setOwner(""); setPin("");
    loadHotels();
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow">{toast}</div>}
      <div className="bg-slate-900 text-white rounded-2xl p-5">
        <h1 className="text-xl font-extrabold">⚙️ HQ Control (Hidden Founder Panel)</h1>
        <p className="text-xs text-slate-300">१ महिना फ्री ट्रायल, On/Off चावी, प्लॅन अपग्रेड आणि Festival Themes</p>
      </div>

      <div className="bg-white rounded-2xl p-4 border grid grid-cols-1 sm:grid-cols-6 gap-2 text-gray-900">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="हॉटेल नाव" className="border rounded-xl px-3 py-2 text-xs bg-white text-gray-900" />
        <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="मालक नाव" className="border rounded-xl px-3 py-2 text-xs bg-white text-gray-900" />
        <input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="युनिक PIN" className="border rounded-xl px-3 py-2 text-xs bg-white text-gray-900" />
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="border rounded-xl px-3 py-2 text-xs bg-white text-gray-900">
          <option value="silver">Silver</option>
          <option value="gold">Gold</option>
          <option value="diamond">Diamond (1-Month Data)</option>
        </select>
        <select value={theme} onChange={(e) => setTheme(e.target.value)} className="border rounded-xl px-3 py-2 text-xs bg-white text-gray-900">
          <option value="slate">Dark / Neon</option>
          <option value="emerald">Emerald</option>
          <option value="indigo">Indigo</option>
          <option value="amber">Amber</option>
          <option value="rose">Rose</option>
        </select>
        <button onClick={addHotel} className="bg-emerald-700 text-white font-bold rounded-xl py-2 text-xs">+ हॉटेल जोडा</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {hotels.map((h) => (
          <div key={h.id} className="bg-white rounded-2xl p-4 border space-y-2.5 text-xs text-gray-900">
            <div className="flex justify-between font-bold text-sm"><span>{h.name}</span><span className="text-purple-700">{h.plan.toUpperCase()}</span></div>
            <p className="text-gray-500">Owner: {h.owner_name} • PIN: {h.pin} • Trial Ends: {h.trial_ends_at}</p>
            <div className="flex flex-wrap gap-1.5">
              {(["silver", "gold", "diamond"] as const).map((p) => (
                <button
                  key={p}
                  onClick={async () => { await supabase.from("hotels").update({ plan: p }).eq("id", h.id); loadHotels(); }}
                  className={`px-2.5 py-1 rounded-lg font-bold border ${h.plan === p ? "bg-purple-700 text-white border-purple-700" : "bg-gray-50 text-gray-700"}`}
                >
                  {p.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => copyLink(`${origin}/menu/${h.id}/Table%201`, "Order Link कॉपी झाला!")} className="flex-1 py-1.5 rounded-xl font-bold bg-sky-50 text-sky-900 border border-sky-200">📋 Copy Order Link</button>
              <button onClick={() => copyLink(`${origin}/dashboard`, "Owner App Link कॉपी झाला!")} className="flex-1 py-1.5 rounded-xl font-bold bg-amber-50 text-amber-900 border border-amber-200">📱 Copy Owner App</button>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              <span className={`px-2 py-0.5 rounded-full ${h.active_by_admin ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                HQ: {h.active_by_admin ? "🟢 ON" : "🔴 LOCKED"}
              </span>
              <span className={`px-2 py-0.5 rounded-full ${h.is_open ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                हॉटेल: {h.is_open ? "🟢 चालू" : "🔴 बंद"}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const next = !h.active_by_admin;
                  const { error } = await supabase.from("hotels").update({ active_by_admin: next }).eq("id", h.id);
                  if (error) setToast("HQ अपडेट एरर ❌");
                  else setToast(next ? "HQ कडून हॉटेल चालू केले 🟢" : "HQ कडून हॉटेल लॉक केले 🔴");
                  setTimeout(() => setToast(""), 2000);
                  loadHotels();
                }}
                className={`flex-1 py-2 rounded-xl font-bold text-white ${h.active_by_admin ? "bg-red-600" : "bg-emerald-700"}`}
              >
                {h.active_by_admin ? "HQ बंद करा" : "HQ चालू करा"}
              </button>
              <button
                onClick={async () => {
                  const next = !h.is_open;
                  const { error } = await supabase.from("hotels").update({ is_open: next }).eq("id", h.id);
                  if (error) setToast("हॉटेल स्टेटस एरर ❌");
                  else setToast(next ? "हॉटेल ऑर्डर्स चालू 🟢" : "हॉटेल ऑर्डर्स बंद 🔴");
                  setTimeout(() => setToast(""), 2000);
                  loadHotels();
                }}
                className={`flex-1 py-2 rounded-xl font-bold text-white ${h.is_open ? "bg-amber-600" : "bg-emerald-600"}`}
              >
                {h.is_open ? "हॉटेल बंद करा" : "हॉटेल चालू करा"}
              </button>
              <button onClick={async () => { await supabase.from("hotels").update({ festival_theme: h.festival_theme === "christmas" ? "none" : "christmas" }).eq("id", h.id); loadHotels(); }} className="flex-1 py-2 rounded-xl font-bold bg-indigo-50 text-indigo-900 border border-indigo-200">
                🎄 {h.festival_theme === "christmas" ? "Normal" : "Christmas"}
              </button>
            </div>
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-amber-950 text-[11px]">👑 Premium Add-ons (HQ चावी)</span>
                <div className="flex gap-1">
                  <button onClick={() => toggleAllPremium(h, true)} className="bg-amber-500 text-slate-950 font-extrabold px-2 py-0.5 rounded text-[10px]">All ON</button>
                  <button onClick={() => toggleAllPremium(h, false)} className="bg-gray-200 text-gray-800 font-bold px-2 py-0.5 rounded text-[10px]">All OFF</button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {PREMIUM_LIST.map((p) => {
                  const unlocked = Boolean(h.settings?.premiumUnlocked?.[p.key]);
                  return (
                    <button
                      key={p.key}
                      onClick={() => togglePremiumUnlock(h, p.key)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${unlocked ? "bg-amber-400 text-slate-950 border-amber-500 shadow-sm" : "bg-white text-gray-600 border-gray-300"}`}
                    >
                      {unlocked ? "🔓" : "🔒"} {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
