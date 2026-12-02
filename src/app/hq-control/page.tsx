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
    if (!name || !owner || pin.length < 4) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    await supabase.from("hotels").insert({ id, name, owner_name: owner, pin, plan });
    setName(""); setOwner(""); setPin("");
    loadHotels();
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      <div className="bg-slate-900 text-white rounded-2xl p-5">
        <h1 className="text-xl font-extrabold">⚙️ HQ Control (Hidden Founder Panel)</h1>
        <p className="text-xs text-slate-300">१ महिना फ्री ट्रायल, On/Off चावी, प्लॅन अपग्रेड आणि Festival Themes</p>
      </div>

      <div className="bg-white rounded-2xl p-4 border grid grid-cols-1 sm:grid-cols-5 gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="हॉटेल नाव" className="border rounded-xl px-3 py-2 text-xs" />
        <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="मालक नाव" className="border rounded-xl px-3 py-2 text-xs" />
        <input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="युनिक PIN" className="border rounded-xl px-3 py-2 text-xs" />
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="border rounded-xl px-3 py-2 text-xs">
          <option value="silver">Silver</option>
          <option value="gold">Gold</option>
          <option value="diamond">Diamond</option>
        </select>
        <button onClick={addHotel} className="bg-emerald-700 text-white font-bold rounded-xl py-2 text-xs">+ हॉटेल जोडा</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {hotels.map((h) => (
          <div key={h.id} className="bg-white rounded-2xl p-4 border space-y-2 text-xs">
            <div className="flex justify-between font-bold text-sm"><span>{h.name}</span><span>{h.plan.toUpperCase()}</span></div>
            <p className="text-gray-500">PIN: {h.pin} • Trial Ends: {h.trial_ends_at}</p>
            <div className="flex gap-2">
              <button onClick={async () => { await supabase.from("hotels").update({ active_by_admin: !h.active_by_admin }).eq("id", h.id); loadHotels(); }} className={`flex-1 py-2 rounded-xl font-bold text-white ${h.active_by_admin ? "bg-red-600" : "bg-emerald-700"}`}>
                {h.active_by_admin ? "बंद करा (OFF)" : "चालू करा (ON)"}
              </button>
              <button onClick={async () => { await supabase.from("hotels").update({ festival_theme: h.festival_theme === "christmas" ? "none" : "christmas" }).eq("id", h.id); loadHotels(); }} className="flex-1 py-2 rounded-xl font-bold bg-indigo-50 text-indigo-900 border border-indigo-200">
                🎄 {h.festival_theme === "christmas" ? "Normal करा" : "Christmas Theme"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
