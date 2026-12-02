"use client";

import { useEffect, useState } from "react";
import { supabase, PLAN_LIMITS } from "@/lib/supabase";

export default function HotelDashboardPage() {
  const [pin, setPin] = useState("");
  const [hotel, setHotel] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [err, setErr] = useState("");

  async function loginWithPin() {
    setErr("");
    const { data } = await supabase.from("hotels").select("*").eq("pin", pin.trim()).maybeSingle();
    if (!data) return setErr("चुकीचा PIN! कृपया तपासा.");
    setHotel(data);
  }

  useEffect(() => {
    if (!hotel) return;
    async function loadData() {
      const [{ data: o }, { data: t }, { data: d }] = await Promise.all([
        supabase.from("orders").select("*").eq("hotel_id", hotel.id).order("created_at", { ascending: false }),
        supabase.from("hotel_tables").select("*").eq("hotel_id", hotel.id),
        supabase.from("kitchen_devices").select("*").eq("hotel_id", hotel.id),
      ]);
      if (o) setOrders(o);
      if (t) setTables(t);
      if (d) setDevices(d);
    }
    loadData();
  }, [hotel]);

  if (!hotel) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow border text-center space-y-4">
          <img src="/logo.jpg" alt="TablePe" className="w-16 h-16 rounded-2xl mx-auto" />
          <h1 className="text-xl font-extrabold">Hotel Dashboard</h1>
          <p className="text-xs text-gray-500">तुमचा ४ किंवा ६ अंकी युनिक PIN टाका</p>
          <input type="password" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••" className="w-full text-center tracking-[0.5em] text-2xl font-bold border-2 rounded-xl py-2.5" />
          {err && <p className="text-xs text-red-600 font-bold">{err}</p>}
          <button onClick={loginWithPin} className="w-full bg-emerald-700 text-white font-bold py-3 rounded-xl">अनलॉक करा</button>
        </div>
      </div>
    );
  }

  const paidOrders = orders.filter((o) => o.pay_status === "paid");
  const cashTotal = paidOrders.filter((o) => o.pay_mode === "cash").reduce((s, o) => s + o.total, 0);
  const onlineTotal = paidOrders.filter((o) => o.pay_mode === "online").reduce((s, o) => s + o.total, 0);
  const planMeta = PLAN_LIMITS[hotel.plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.silver;

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-4">
      <div className="bg-white rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">{hotel.name}</h1>
          <p className="text-xs text-gray-500">Plan: {planMeta.label} • PIN: {hotel.pin}</p>
        </div>
        <button onClick={() => setHotel(null)} className="bg-red-50 text-red-700 font-bold px-3 py-1.5 rounded-xl text-xs">लॉक करा</button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-500">एकूण कमाई</p><p className="text-2xl font-extrabold text-emerald-700">₹{cashTotal + onlineTotal}</p></div>
        <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-500">Cash / Online</p><p className="text-sm font-bold mt-1">💵 ₹{cashTotal} | 📱 ₹{onlineTotal}</p></div>
        <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-500">कनेक्टेड डिव्हाइस</p><p className="text-xl font-extrabold">{devices.length} ({planMeta.hasScreen ? "Screen+2" : `${planMeta.maxMobiles} Mobiles`})</p></div>
      </div>

      <div className="bg-white rounded-2xl p-4 border space-y-2">
        <h2 className="font-bold text-sm">लाइव्ह टेबल्स ({tables.filter((t) => t.status !== "free").length}/{tables.length} Active)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {tables.map((t) => (
            <div key={t.id} className={`p-3 rounded-xl border text-xs font-bold ${t.status === "free" ? "bg-emerald-50" : "bg-amber-50"}`}>
              {t.table_name} — {t.status.toUpperCase()}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
