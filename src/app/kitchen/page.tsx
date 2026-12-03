"use client";

import { useEffect, useState } from "react";
import { supabase, PLAN_LIMITS } from "@/lib/supabase";

export default function KitchenScreenPage() {
  const [pin, setPin] = useState("");
  const [hotel, setHotel] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [err, setErr] = useState("");

  async function enterKitchen() {
    setErr("");
    const { data } = await supabase.from("hotels").select("*").eq("pin", pin.trim()).maybeSingle();
    if (!data) return setErr("चुकीचा PIN!");
    setHotel(data);
  }

  async function loadFeed(hId: string) {
    const [{ data: o }, { data: r }] = await Promise.all([
      supabase.from("orders").select("*").eq("hotel_id", hId).neq("status", "completed").neq("status", "cancelled").order("created_at", { ascending: true }),
      supabase.from("service_requests").select("*").eq("hotel_id", hId).eq("resolved", false).order("created_at", { ascending: true }),
    ]);
    if (o) setOrders(o);
    if (r) setRequests(r);
  }

  useEffect(() => {
    if (!hotel?.id) return;
    loadFeed(hotel.id);
    const ch = supabase
      .channel(`kds_${hotel.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `hotel_id=eq.${hotel.id}` }, () => loadFeed(hotel.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "service_requests", filter: `hotel_id=eq.${hotel.id}` }, () => loadFeed(hotel.id))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [hotel?.id]);

  if (!hotel) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-white">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full text-center space-y-4">
          <h1 className="text-xl font-extrabold text-amber-300">📺 Kitchen Display (KDS)</h1>
          <p className="text-xs text-slate-400">हॉटेलचा PIN टाकून किचन स्क्रीन उघडा</p>
          <input type="password" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" className="w-full bg-slate-800 border border-slate-700 text-center tracking-[0.5em] text-2xl font-bold rounded-xl py-2.5" />
          {err && <p className="text-xs text-red-400 font-bold">{err}</p>}
          <button onClick={enterKitchen} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl">किचन सुरू करा</button>
        </div>
      </div>
    );
  }

  const pm = PLAN_LIMITS[hotel.plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.silver;

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div>
          <h1 className="text-lg font-extrabold text-amber-300">📺 {hotel.name} — Kitchen Live</h1>
          <p className="text-xs text-slate-400">{pm.label} ({pm.hasScreen ? "TV Screen + 2 Mobiles" : `${pm.maxMobiles} Mobile`})</p>
        </div>
        <button onClick={() => setHotel(null)} className="bg-slate-800 text-xs font-bold px-3 py-1.5 rounded-xl">Exit</button>
      </div>

      {requests.length > 0 && (
        <div className="bg-amber-500/15 border border-amber-400/40 rounded-2xl p-3 flex flex-wrap gap-2">
          {requests.map((r) => (
            <button key={r.id} onClick={async () => { await supabase.from("service_requests").update({ resolved: true }).eq("id", r.id); loadFeed(hotel.id); }} className="bg-amber-400 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-xl">
              🔔 {r.table_name}: {r.request_type} (✓ Done)
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {orders.map((o) => (
          <div key={o.id} className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-base font-extrabold text-amber-300">{o.table_name}</span>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${o.status === "ready" ? "bg-emerald-500 text-slate-950" : "bg-amber-400/20 text-amber-300"}`}>
                {o.status.toUpperCase()}
              </span>
            </div>
            <div className="space-y-1 text-sm text-slate-200">
              {(o.items || []).map((it: any, idx: number) => (
                <div key={idx} className="flex justify-between">
                  <span>{it.name}</span>
                  <strong className="text-amber-300">× {it.qty}</strong>
                </div>
              ))}
            </div>
            {o.cooking_note && <p className="text-xs bg-slate-800 p-2 rounded-lg text-amber-200">📝 {o.cooking_note}</p>}
            <div className="flex gap-2 pt-1">
              <button onClick={async () => { await supabase.from("orders").update({ status: "preparing" }).eq("id", o.id); loadFeed(hotel.id); }} className="flex-1 bg-amber-500 text-slate-950 font-bold py-2 rounded-xl text-xs">🍳 Preparing</button>
              <button onClick={async () => { await supabase.from("orders").update({ status: "ready" }).eq("id", o.id); loadFeed(hotel.id); }} className="flex-1 bg-emerald-500 text-slate-950 font-bold py-2 rounded-xl text-xs">✅ Ready</button>
            </div>
          </div>
        ))}
        {orders.length === 0 && <div className="col-span-full text-center text-slate-500 py-12 text-sm">सध्या किचनमध्ये कोणतीही नवीन ऑर्डर नाही.</div>}
      </div>
    </div>
  );
}
