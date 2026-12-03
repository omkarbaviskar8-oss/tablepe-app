"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { supabase, PLAN_LIMITS } from "@/lib/supabase";

export default function HotelDashboardPage() {
  const [pin, setPin] = useState("");
  const [hotel, setHotel] = useState<any>(null);
  const [tab, setTab] = useState<"live" | "menu" | "tables" | "settings">("live");
  const [orders, setOrders] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [menu, setMenu] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  // New dish states
  const [dNameMr, setDNameMr] = useState("");
  const [dFull, setDFull] = useState("");
  const [dHalf, setDHalf] = useState("");
  const [dCat, setDCat] = useState("veg");
  const [dSpecial, setDSpecial] = useState(false);

  // New table state
  const [newTable, setNewTable] = useState("");

  async function loginWithPin() {
    setErr("");
    const { data } = await supabase.from("hotels").select("*").eq("pin", pin.trim()).maybeSingle();
    if (!data) return setErr("चुकीचा PIN! कृपया तपासा.");
    setHotel(data);
  }

  async function refreshAll(hId: string) {
    const [{ data: h }, { data: o }, { data: t }, { data: m }, { data: d }] = await Promise.all([
      supabase.from("hotels").select("*").eq("id", hId).single(),
      supabase.from("orders").select("*").eq("hotel_id", hId).order("created_at", { ascending: false }),
      supabase.from("hotel_tables").select("*").eq("hotel_id", hId).order("table_name"),
      supabase.from("menu_items").select("*").eq("hotel_id", hId).order("created_at", { ascending: false }),
      supabase.from("kitchen_devices").select("*").eq("hotel_id", hId),
    ]);
    if (h) setHotel(h);
    if (o) setOrders(o);
    if (t) setTables(t);
    if (m) setMenu(m);
    if (d) setDevices(d);
  }

  useEffect(() => {
    if (!hotel?.id) return;
    refreshAll(hotel.id);
    const ch = supabase
      .channel(`dash_${hotel.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `hotel_id=eq.${hotel.id}` }, () => refreshAll(hotel.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "hotel_tables", filter: `hotel_id=eq.${hotel.id}` }, () => refreshAll(hotel.id))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [hotel?.id]);

  useEffect(() => {
    if (tab !== "tables" || !hotel) return;
    tables.forEach(async (t) => {
      const url = `${window.location.origin}/menu/${hotel.id}/${encodeURIComponent(t.table_name)}`;
      const dataUrl = await QRCode.toDataURL(url, { width: 180, margin: 1 });
      setQrMap((prev) => ({ ...prev, [t.id]: dataUrl }));
    });
  }, [tab, tables, hotel]);

  if (!hotel) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow border text-center space-y-4">
          <img src="/logo.jpg" alt="TablePe" className="w-16 h-16 rounded-2xl mx-auto" />
          <h1 className="text-xl font-extrabold">Hotel Dashboard</h1>
          <p className="text-xs text-gray-500">तुमचा ४ किंवा ६ अंकी युनिक PIN टाका</p>
          <input type="password" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" className="w-full text-center tracking-[0.5em] text-2xl font-bold border-2 rounded-xl py-2.5" />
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

  async function addDish() {
    if (!dNameMr.trim() || !dFull) return setMsg("पदार्थाचे नाव आणि Full किंमत टाका.");
    await supabase.from("menu_items").insert({
      hotel_id: hotel.id,
      name_mr: dNameMr.trim(),
      full_price: parseInt(dFull, 10),
      half_price: dHalf ? parseInt(dHalf, 10) : null,
      category: dCat,
      is_special: dSpecial,
    });
    setDNameMr(""); setDFull(""); setDHalf(""); setDSpecial(false);
    setMsg("नवीन पदार्थ अ‍ॅड झाला!");
    refreshAll(hotel.id);
  }

  async function addTable() {
    if (!newTable.trim()) return;
    await supabase.from("hotel_tables").insert({ hotel_id: hotel.id, table_name: newTable.trim() });
    setNewTable("");
    setMsg("नवीन टेबल अ‍ॅड झाला!");
    refreshAll(hotel.id);
  }

  async function toggleSetting(key: string) {
    const next = { ...(hotel.settings || {}), [key]: !hotel.settings?.[key] };
    await supabase.from("hotels").update({ settings: next }).eq("id", hotel.id);
    refreshAll(hotel.id);
  }

  async function saveHotelDetails() {
    await supabase.from("hotels").update({
      name: hotel.name,
      wifi_pass: hotel.wifi_pass,
      upi_id: hotel.upi_id,
      google_review_url: hotel.google_review_url,
      is_open: hotel.is_open,
    }).eq("id", hotel.id);
    setMsg("सेटिंग्ज सेव्ह झाल्या!");
    refreshAll(hotel.id);
  }

  return (
    <div className="max-w-5xl mx-auto p-3 sm:p-4 space-y-4 pb-16">
      <div className="bg-white rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">{hotel.name}</h1>
          <p className="text-xs text-gray-500">Plan: {planMeta.label} • PIN: {hotel.pin}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={async () => { await supabase.from("hotels").update({ is_open: !hotel.is_open }).eq("id", hotel.id); refreshAll(hotel.id); }} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${hotel.is_open ? "bg-emerald-700 text-white" : "bg-red-600 text-white"}`}>
            {hotel.is_open ? "🟢 Hotel: Open" : "🔴 Hotel: Closed"}
          </button>
          <button onClick={() => setHotel(null)} className="bg-gray-100 text-gray-800 font-bold px-3 py-1.5 rounded-xl text-xs">लॉक करा</button>
        </div>
      </div>

      {msg && <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold p-3 rounded-xl">{msg}</div>}

      <div className="flex gap-1.5 overflow-x-auto bg-white p-1.5 rounded-2xl border text-xs font-bold">
        {[["live", "📊 टेबल्स & कमाई"], ["menu", "🍽️ मेनू एडिट"], ["tables", "🏁 टेबल्स & QR प्रिंट"], ["settings", "⚙️ सेटिंग्ज"]].map(([k, lbl]) => (
          <button key={k} onClick={() => setTab(k as any)} className={`px-3.5 py-2 rounded-xl whitespace-nowrap ${tab === k ? "bg-emerald-700 text-white" : "text-gray-700"}`}>{lbl}</button>
        ))}
      </div>

      {tab === "live" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-500">एकूण कमाई</p><p className="text-2xl font-extrabold text-emerald-700">₹{cashTotal + onlineTotal}</p></div>
            <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-500">Cash / Online</p><p className="text-sm font-bold mt-1">💵 ₹{cashTotal} | 📱 ₹{onlineTotal}</p></div>
            <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-500">टेबल्सवर ग्राहक</p><p className="text-xl font-extrabold text-amber-600">{tables.filter((t) => t.status !== "free").length} / {tables.length}</p></div>
          </div>

          <div className="bg-white rounded-2xl p-4 border space-y-2">
            <h2 className="font-bold text-sm">लाइव्ह टेबल्स</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {tables.map((t) => (
                <div key={t.id} className={`p-3 rounded-xl border text-xs space-y-2 ${t.status === "free" ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-300"}`}>
                  <div className="font-bold">{t.table_name} — {t.status.toUpperCase()}</div>
                  {t.status !== "free" && (
                    <button onClick={async () => { await supabase.from("hotel_tables").update({ status: "free" }).eq("id", t.id); refreshAll(hotel.id); }} className="w-full bg-white border rounded-lg py-1 font-bold">Free करा</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "menu" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border space-y-2.5">
            <h2 className="font-bold text-sm">नवीन डिश / थंडा अ‍ॅड करा</h2>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
              <input value={dNameMr} onChange={(e) => setDNameMr(e.target.value)} placeholder="पदार्थाचे नाव" className="border rounded-xl px-3 py-2 sm:col-span-2" />
              <input type="number" value={dFull} onChange={(e) => setDFull(e.target.value)} placeholder="Full ₹" className="border rounded-xl px-3 py-2" />
              <input type="number" value={dHalf} onChange={(e) => setDHalf(e.target.value)} placeholder="Half ₹ (ऐच्छिक)" className="border rounded-xl px-3 py-2" />
              <select value={dCat} onChange={(e) => setDCat(e.target.value)} className="border rounded-xl px-3 py-2 bg-white">
                <option value="veg">🟢 Veg</option>
                <option value="nonveg">🔴 Non-Veg</option>
                <option value="cold">🥤 थंडा</option>
              </select>
            </div>
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-1.5 font-bold"><input type="checkbox" checked={dSpecial} onChange={(e) => setDSpecial(e.target.checked)} /> ⭐ Chef Special</label>
              <button onClick={addDish} className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl">+ अ‍ॅड करा</button>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border space-y-2">
            <h2 className="font-bold text-sm">सध्याचा मेनू ({menu.length})</h2>
            {menu.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-gray-50 border text-xs">
                <div><strong>{m.name_mr}</strong><p className="text-gray-500">Full ₹{m.full_price} {m.half_price ? `| Half ₹${m.half_price}` : ""}</p></div>
                <button onClick={async () => { await supabase.from("menu_items").update({ out_of_stock: !m.out_of_stock }).eq("id", m.id); refreshAll(hotel.id); }} className={`px-3 py-1 rounded-lg font-bold ${m.out_of_stock ? "bg-red-600 text-white" : "bg-white border"}`}>
                  {m.out_of_stock ? "Out of Stock" : "Available"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "tables" && (
        <div className="bg-white rounded-2xl p-4 border space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-sm">हवे तेवढे टेबल्स अ‍ॅड करा व QR प्रिंट करा</h2>
            <button onClick={() => window.print()} className="bg-amber-400 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs">🖨️ सर्व QR Print / PDF</button>
          </div>
          <div className="flex gap-2 max-w-sm text-xs">
            <input value={newTable} onChange={(e) => setNewTable(e.target.value)} placeholder="उदा. Table 5 किंवा AC-1" className="flex-1 border rounded-xl px-3 py-2" />
            <button onClick={addTable} className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl">+ Table</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {tables.map((t) => (
              <div key={t.id} className="border-2 border-emerald-700 rounded-2xl p-3 text-center space-y-1.5">
                <div className="text-[11px] font-extrabold text-emerald-800 uppercase">{hotel.name}</div>
                <div className="bg-slate-900 text-amber-300 font-extrabold text-xs py-1 px-2 rounded-lg">{t.table_name}</div>
                {qrMap[t.id] && <img src={qrMap[t.id]} alt={t.table_name} className="w-28 h-28 mx-auto" />}
                <button onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}/menu/${hotel.id}/${encodeURIComponent(t.table_name)}`); setMsg(`${t.table_name} ची लिंक कॉपी झाली!`); }} className="w-full bg-emerald-50 text-emerald-900 font-bold py-1 rounded-lg text-[11px]">📋 Copy Link</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "settings" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl p-4 border space-y-2 text-xs">
            <h2 className="font-bold text-sm mb-2">Optional फीचर्स (On/Off)</h2>
            {[
              ["wifi", "📶 मोफत WiFi दाखवा"],
              ["review", "⭐ Google Review दाखवा"],
              ["upsell", "🥤 अपसेल पॉप-अप दाखवा"],
              ["serviceBtns", "🔔 सर्व्हिस बटणं (पाणी/नॅपकिन/बिल)"],
              ["cookingNote", "📝 स्पेशल कुकिंग नोट"],
              ["gst", "🧾 ५% GST जोडा"],
              ["upiLink", "📲 UPI App थेट लिंक बटण"],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl border">
                <span className="font-bold">{lbl}</span>
                <input type="checkbox" checked={!!hotel.settings?.[k]} onChange={() => toggleSetting(k)} className="w-4 h-4 accent-emerald-700" />
              </label>
            ))}
          </div>

          <div className="bg-white rounded-2xl p-4 border space-y-2.5 text-xs">
            <h2 className="font-bold text-sm">हॉटेल माहिती व पेमेंट सेटिंग्ज</h2>
            <input value={hotel.name || ""} onChange={(e) => setHotel({ ...hotel, name: e.target.value })} placeholder="हॉटेल नाव" className="w-full border rounded-xl px-3 py-2" />
            <input value={hotel.wifi_pass || ""} onChange={(e) => setHotel({ ...hotel, wifi_pass: e.target.value })} placeholder="WiFi पासवर्ड" className="w-full border rounded-xl px-3 py-2" />
            <input value={hotel.upi_id || ""} onChange={(e) => setHotel({ ...hotel, upi_id: e.target.value })} placeholder="UPI ID (उदा. hotel@okaxis)" className="w-full border rounded-xl px-3 py-2" />
            <input value={hotel.google_review_url || ""} onChange={(e) => setHotel({ ...hotel, google_review_url: e.target.value })} placeholder="Google Review लिंक" className="w-full border rounded-xl px-3 py-2" />
            <button onClick={saveHotelDetails} className="w-full bg-emerald-700 text-white font-bold py-2.5 rounded-xl">सेव्ह करा</button>
          </div>
        </div>
      )}
    </div>
  );
}
