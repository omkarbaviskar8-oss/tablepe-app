"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function HQControlPage() {
  const [auth, setAuth] = useState(false);
  const [code, setCode] = useState("");
  const [hotels, setHotels] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [pin, setPin] = useState("");
  const [plan, setPlan] = useState("silver");
  const [theme, setTheme] = useState("emerald");
  const [msg, setMsg] = useState("");

  async function loadHotels() {
    const { data } = await supabase.from("hotels").select("*").order("created_at", { ascending: false });
    if (data) setHotels(data);
  }

  useEffect(() => {
    if (auth) loadHotels();
  }, [auth]);

  if (!auth) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-white">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4 text-center">
          <h1 className="text-xl font-extrabold">⚙️ HQ Control</h1>
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Master Code" className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-center" />
          <button onClick={() => setAuth(code === (process.env.NEXT_PUBLIC_HQ_MASTER_CODE || "OMKAR2026"))} className="w-full bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl">Unlock HQ</button>
        </div>
      </div>
    );
  }

  async function addHotel() {
    setMsg("");
    if (!name.trim() || !owner.trim() || pin.trim().length < 4) return setMsg("कृपया नाव, मालक आणि किमान ४ अंकी PIN भरा.");
    if (hotels.some((h) => h.pin === pin.trim())) return setMsg("हा PIN आधीच वापरलेला आहे! वेगळा PIN निवडा.");
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now().toString().slice(-4);
    const { error } = await supabase.from("hotels").insert({ id, name: name.trim(), owner_name: owner.trim(), pin: pin.trim(), plan, theme });
    if (error) return setMsg("Error: " + error.message);
    await supabase.from("hotel_tables").insert([
      { hotel_id: id, table_name: "Table 1" },
      { hotel_id: id, table_name: "Table 2" },
      { hotel_id: id, table_name: "Table 3" },
      { hotel_id: id, table_name: "Table 4" },
    ]);
    setName(""); setOwner(""); setPin("");
    setMsg("नवीन हॉटेल तयार झाले!");
    loadHotels();
  }

  function copyLink(path: string) {
    const full = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(full);
    setMsg("लिंक कॉपी झाली: " + full);
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      <div className="bg-slate-900 text-white rounded-2xl p-5">
        <h1 className="text-xl font-extrabold">⚙️ HQ Control (Founder Panel)</h1>
        <p className="text-xs text-slate-300">१ महिना फ्री ट्रायल, On/Off चावी, प्लॅन अपग्रेड, थीम आणि लिंक शेअरिंग</p>
      </div>

      {msg && <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold p-3 rounded-xl">{msg}</div>}

      <div className="bg-white rounded-2xl p-4 border grid grid-cols-1 sm:grid-cols-6 gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="हॉटेल नाव" className="border rounded-xl px-3 py-2 text-xs" />
        <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="मालक नाव" className="border rounded-xl px-3 py-2 text-xs" />
        <input value={pin} maxLength={6} onChange={(e) => setPin(e.target.value)} placeholder="युनिक PIN" className="border rounded-xl px-3 py-2 text-xs" />
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="border rounded-xl px-3 py-2 text-xs">
          <option value="silver">Silver (1 Mobile)</option>
          <option value="gold">Gold (2 Mobiles)</option>
          <option value="diamond">Diamond (Screen+2)</option>
        </select>
        <select value={theme} onChange={(e) => setTheme(e.target.value)} className="border rounded-xl px-3 py-2 text-xs">
          <option value="emerald">Emerald</option>
          <option value="indigo">Indigo</option>
          <option value="amber">Saffron</option>
          <option value="rose">Crimson</option>
          <option value="slate">Dark</option>
        </select>
        <button onClick={addHotel} className="bg-emerald-700 text-white font-bold rounded-xl py-2 text-xs">+ हॉटेल जोडा</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {hotels.map((h) => (
          <div key={h.id} className="bg-white rounded-2xl p-4 border space-y-2.5 text-xs">
            <div className="flex justify-between font-bold text-sm"><span>{h.name}</span><span className="text-indigo-700">{h.plan.toUpperCase()}</span></div>
            <p className="text-gray-500">PIN: <strong>{h.pin}</strong> • Trial Ends: {h.trial_ends_at}</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button onClick={() => copyLink(`/menu/${h.id}/Table%201`)} className="bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold py-2 rounded-xl">📋 Copy Order Link</button>
              <button onClick={() => copyLink(`/dashboard`)} className="bg-amber-50 text-amber-900 border border-amber-200 font-bold py-2 rounded-xl">📱 Copy Owner App</button>
            </div>
            <div className="flex gap-2">
              <select value={h.plan} onChange={async (e) => { await supabase.from("hotels").update({ plan: e.target.value }).eq("id", h.id); loadHotels(); }} className="border rounded-xl px-2 py-1.5 font-bold">
                <option value="silver">Silver</option>
                <option value="gold">Gold</option>
                <option value="diamond">Diamond</option>
              </select>
              <button onClick={async () => { await supabase.from("hotels").update({ active_by_admin: !h.active_by_admin }).eq("id", h.id); loadHotels(); }} className={`flex-1 py-2 rounded-xl font-bold text-white ${h.active_by_admin ? "bg-red-600" : "bg-emerald-700"}`}>
                {h.active_by_admin ? "बंद करा (OFF)" : "चालू करा (ON)"}
              </button>
              <button onClick={async () => { await supabase.from("hotels").update({ festival_theme: h.festival_theme === "christmas" ? "none" : "christmas" }).eq("id", h.id); loadHotels(); }} className="px-3 py-2 rounded-xl font-bold bg-indigo-50 text-indigo-900 border border-indigo-200">
                🎄
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
