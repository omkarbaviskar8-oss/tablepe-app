"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { supabase, PLAN_LIMITS } from "@/lib/supabase";

export default function HotelDashboardPage() {
  const [pin, setPin] = useState("");
  const [hotel, setHotel] = useState<any>(null);
  const [tab, setTab] = useState<"live" | "menu" | "tables" | "devices" | "optional" | "settings">("live");
  const [orders, setOrders] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [menu, setMenu] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const [dNameMr, setDNameMr] = useState("");
  const [dFull, setDFull] = useState("");
  const [dHalf, setDHalf] = useState("");
  const [dCat, setDCat] = useState("veg");
  const [dSpecial, setDSpecial] = useState(false);
  const [dPhoto, setDPhoto] = useState("");
  const [newTable, setNewTable] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [edName, setEdName] = useState("");
  const [edFull, setEdFull] = useState("");
  const [edHalf, setEdHalf] = useState("");
  const [edPhoto, setEdPhoto] = useState("");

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

  function compressPhoto(e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 240; canvas.height = 240;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, 240, 240);
        setter(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  }

  if (!hotel) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow border text-center space-y-4">
          <img src="/logo.jpg" alt="TablePe" className="w-16 h-16 rounded-2xl mx-auto" />
          <h1 className="text-xl font-extrabold text-gray-900">Hotel Dashboard</h1>
          <p className="text-xs text-gray-700 font-medium">तुमचा ४ किंवा ६ अंकी युनिक PIN टाका</p>
          <input type="password" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" className="w-full text-center tracking-[0.5em] text-2xl font-bold border-2 border-gray-300 rounded-xl py-2.5 text-gray-900" />
          {err && <p className="text-xs text-red-600 font-bold">{err}</p>}
          <button onClick={loginWithPin} className="w-full bg-emerald-700 text-white font-bold py-3 rounded-xl">अनलॉक करा</button>
        </div>
      </div>
    );
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayOrders = orders.filter((o) => new Date(o.created_at) >= todayStart);
  const paidOrders = todayOrders.filter((o) => o.pay_status === "paid");
  const cashTotal = paidOrders.filter((o) => o.pay_mode === "cash").reduce((s, o) => s + o.total, 0);
  const onlineTotal = paidOrders.filter((o) => o.pay_mode === "online").reduce((s, o) => s + o.total, 0);
  const itemCounts: Record<string, number> = {};
  todayOrders.forEach((o) => (o.items || []).forEach((it: any) => { const k = String(it.name || "").split(" (")[0]; itemCounts[k] = (itemCounts[k] || 0) + (it.qty || 1); }));
  const bestDish = Object.entries(itemCounts).sort((a, b) => b[1] - a[1])[0];
  const planMeta = PLAN_LIMITS[hotel.plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.silver;

  async function addDish() {
    if (!dNameMr.trim() || !dFull) return setMsg("पदार्थाचे नाव आणि Full किंमत टाका.");
    await supabase.from("menu_items").insert({
      hotel_id: hotel.id, name_mr: dNameMr.trim(), full_price: parseInt(dFull, 10),
      half_price: dHalf ? parseInt(dHalf, 10) : null, category: dCat, is_special: dSpecial, image_url: dPhoto || "",
    });
    setDNameMr(""); setDFull(""); setDHalf(""); setDSpecial(false); setDPhoto("");
    setMsg("नवीन पदार्थ अ‍ॅड झाला!");
    refreshAll(hotel.id);
  }

  async function saveDishEdit(id: string) {
    if (!edName.trim() || !edFull) return;
    await supabase.from("menu_items").update({
      name_mr: edName.trim(), full_price: parseInt(edFull, 10), half_price: edHalf ? parseInt(edHalf, 10) : null,
      ...(edPhoto ? { image_url: edPhoto } : {}),
    }).eq("id", id);
    setEditingId(null); setEdPhoto(""); setMsg("डिश अपडेट झाली!"); refreshAll(hotel.id);
  }

  async function deleteDish(id: string) {
    await supabase.from("menu_items").delete().eq("id", id);
    setMsg("डिश काढून टाकली!"); refreshAll(hotel.id);
  }

  async function addTable() {
    if (!newTable.trim()) return;
    await supabase.from("hotel_tables").insert({ hotel_id: hotel.id, table_name: newTable.trim() });
    setNewTable(""); setMsg("नवीन टेबल अ‍ॅड झाला!"); refreshAll(hotel.id);
  }

  async function addDevice() {
    const mobiles = devices.filter((d) => d.device_type === "mobile").length;
    if (mobiles >= planMeta.maxMobiles) return setMsg(`${planMeta.label} प्लॅनमध्ये जास्तीत जास्त ${planMeta.maxMobiles} मोबाईल जोडता येतात!`);
    await supabase.from("kitchen_devices").insert({ hotel_id: hotel.id, device_name: `Kitchen Mobile #${mobiles + 1}`, device_type: "mobile" });
    setMsg("नवीन डिव्हाइस जोडले!"); refreshAll(hotel.id);
  }

  async function toggleSetting(key: string) {
    const next = { ...(hotel.settings || {}), [key]: !hotel.settings?.[key] };
    await supabase.from("hotels").update({ settings: next }).eq("id", hotel.id);
    refreshAll(hotel.id);
  }

  async function saveHotelDetails() {
    await supabase.from("hotels").update({
      name: hotel.name, wifi_pass: hotel.wifi_pass, upi_id: hotel.upi_id,
      google_review_url: hotel.google_review_url, is_open: hotel.is_open,
    }).eq("id", hotel.id);
    setMsg("सेटिंग्ज सेव्ह झाल्या!"); refreshAll(hotel.id);
  }

  function downloadCsv() {
    const rows = ["Date,Table,Total,Mode,Status", ...orders.filter((o) => o.pay_status === "paid").map((o) => `"${o.created_at}","${o.table_name}",${o.total},${o.pay_mode || ""},${o.pay_status}`)];
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${hotel.id}_report.csv`; a.click();
  }

  const isDark = hotel.theme === "slate";

  return (
    <div className={`min-h-screen ${isDark ? "bg-slate-950 text-white" : "bg-gray-100 text-gray-900"}`}>
      <div className="max-w-5xl mx-auto p-3 sm:p-4 space-y-4 pb-16">
        <div className="bg-white text-gray-900 rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold">{hotel.name}</h1>
            <p className="text-xs text-gray-700 font-semibold">Plan: {planMeta.label} • PIN: {hotel.pin}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={async () => { await supabase.from("hotels").update({ ringtone_on: !hotel.ringtone_on }).eq("id", hotel.id); refreshAll(hotel.id); }} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gray-100 text-gray-900 border">
              {hotel.ringtone_on ? "🔔 Ringtone: ON" : "🔕 Muted"}
            </button>
            <button onClick={async () => { await supabase.from("hotels").update({ is_open: !hotel.is_open }).eq("id", hotel.id); refreshAll(hotel.id); }} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${hotel.is_open ? "bg-emerald-700 text-white" : "bg-red-600 text-white"}`}>
              {hotel.is_open ? "🟢 Hotel: Open" : "🔴 Hotel: Closed"}
            </button>
            <button onClick={() => setHotel(null)} className="bg-red-50 text-red-700 font-bold px-3 py-1.5 rounded-xl text-xs border border-red-200">लॉक करा</button>
          </div>
        </div>

        {msg && <div className="bg-emerald-50 border border-emerald-400 text-emerald-950 text-xs font-bold p-3 rounded-xl">{msg}</div>}

        <div className="flex gap-1.5 overflow-x-auto bg-white p-1.5 rounded-2xl border text-xs font-bold">
          {[["live", "📊 टेबल्स & कमाई"], ["menu", "🍽️ मेनू एडिट"], ["tables", "🏁 टेबल्स & QR प्रिंट"], ["devices", "📱 किचन डिव्हाइस"], ["optional", "🎛️ Optional फीचर्स"], ["settings", "⚙️ सेटिंग्ज & रिपोर्ट"]].map(([k, lbl]) => (
            <button key={k} onClick={() => setTab(k as any)} className={`px-3.5 py-2 rounded-xl whitespace-nowrap ${tab === k ? "bg-emerald-700 text-white" : "text-gray-900 hover:bg-gray-100"}`}>{lbl}</button>
          ))}
        </div>

        {tab === "live" && (
          <div className="space-y-4 text-gray-900">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-700 font-bold">आजची कमाई</p><p className="text-2xl font-extrabold text-emerald-700">₹{cashTotal + onlineTotal}</p></div>
              <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-700 font-bold">Cash / Online</p><p className="text-sm font-extrabold mt-1">💵 ₹{cashTotal} | 📱 ₹{onlineTotal}</p></div>
              <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-700 font-bold">टेबल्सवर ग्राहक</p><p className="text-xl font-extrabold text-amber-600">{tables.filter((t) => t.status !== "free").length} / {tables.length}</p></div>
              <div className="bg-white rounded-2xl p-4 border"><p className="text-xs text-gray-700 font-bold">आजची Best-Seller</p><p className="text-sm font-extrabold text-gray-900 mt-1 truncate">{bestDish ? `${bestDish[0]} (${bestDish[1]})` : "—"}</p></div>
            </div>
            <div className="bg-white rounded-2xl p-4 border space-y-2">
              <h2 className="font-bold text-sm">लाइव्ह टेबल्स</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {tables.map((t) => (
                  <div key={t.id} className={`p-3 rounded-xl border text-xs space-y-2 ${t.status === "free" ? "bg-emerald-50 border-emerald-300" : "bg-amber-50 border-amber-400"}`}>
                    <div className="font-extrabold">{t.table_name} — {t.status.toUpperCase()}</div>
                    {t.status !== "free" && (
                      <button onClick={async () => { await supabase.from("hotel_tables").update({ status: "free" }).eq("id", t.id); await supabase.from("orders").update({ status: "cancelled", pay_status: "unpaid" }).eq("hotel_id", hotel.id).eq("table_name", t.table_name).eq("pay_status", "pending"); refreshAll(hotel.id); }} className="w-full bg-white border border-gray-300 rounded-lg py-1 font-bold">Free करा</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border space-y-2">
              <h2 className="font-bold text-sm">आजच्या ऑर्डर्स & WhatsApp बिल</h2>
              {todayOrders.slice(0, 15).map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-gray-50 border rounded-xl text-xs">
                  <div><strong>{o.table_name}</strong> • ₹{o.total} ({o.pay_status})</div>
                  {o.whatsapp_number && <a href={`https://wa.me/91${o.whatsapp_number}?text=${encodeURIComponent(`${hotel.name} Bill (${o.table_name}): ₹${o.total}. धन्यवाद!`)}`} target="_blank" rel="noreferrer" className="bg-emerald-700 text-white font-bold px-3 py-1 rounded-lg">📲 Send WhatsApp</a>}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "menu" && (
          <div className="space-y-4 text-gray-900">
            <div className="bg-white rounded-2xl p-4 border space-y-2.5">
              <h2 className="font-bold text-sm">नवीन डिश / थंडा अ‍ॅड करा</h2>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
                <input value={dNameMr} onChange={(e) => setDNameMr(e.target.value)} placeholder="पदार्थाचे नाव" className="border border-gray-300 rounded-xl px-3 py-2 sm:col-span-2 font-semibold" />
                <input type="number" value={dFull} onChange={(e) => setDFull(e.target.value)} placeholder="Full ₹" className="border border-gray-300 rounded-xl px-3 py-2 font-semibold" />
                <input type="number" value={dHalf} onChange={(e) => setDHalf(e.target.value)} placeholder="Half ₹ (ऐच्छिक)" className="border border-gray-300 rounded-xl px-3 py-2 font-semibold" />
                <select value={dCat} onChange={(e) => setDCat(e.target.value)} className="border border-gray-300 rounded-xl px-3 py-2 font-semibold">
                  <option value="veg">🟢 Veg</option>
                  <option value="nonveg">🔴 Non-Veg</option>
                  <option value="cold">🥤 थंडा</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1.5 font-bold"><input type="checkbox" checked={dSpecial} onChange={(e) => setDSpecial(e.target.checked)} /> ⭐ Chef Special</label>
                  <label className="font-bold">📷 फोटो: <input type="file" accept="image/*" onChange={(e) => compressPhoto(e, setDPhoto)} className="text-xs ml-1" /></label>
                </div>
                <button onClick={addDish} className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl">+ अ‍ॅड करा</button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border space-y-2.5">
              <h2 className="font-bold text-sm">सध्याचा मेनू ({menu.length})</h2>
              {menu.map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-gray-50 border space-y-2 text-xs">
                  {editingId === m.id ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input value={edName} onChange={(e) => setEdName(e.target.value)} placeholder="नवीन नाव" className="border rounded-lg px-2.5 py-1.5 font-bold" />
                        <input type="number" value={edFull} onChange={(e) => setEdFull(e.target.value)} placeholder="Full ₹" className="border rounded-lg px-2.5 py-1.5 font-bold" />
                        <input type="number" value={edHalf} onChange={(e) => setEdHalf(e.target.value)} placeholder="Half ₹" className="border rounded-lg px-2.5 py-1.5 font-bold" />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="font-bold">📷 नवीन फोटो: <input type="file" accept="image/*" onChange={(e) => compressPhoto(e, setEdPhoto)} className="text-xs" /></label>
                        <div className="flex gap-2">
                          <button onClick={() => setEditingId(null)} className="px-3 py-1.5 rounded-lg border bg-white font-bold">रद्द करा</button>
                          <button onClick={() => saveDishEdit(m.id)} className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold">सेव्ह करा</button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <img src={m.image_url || "/logo.jpg"} alt={m.name_mr} className="w-11 h-11 rounded-lg object-cover border" />
                        <div><strong>{m.name_mr}</strong><p className="text-gray-700 font-medium">Full ₹{m.full_price} {m.half_price ? `| Half ₹${m.half_price}` : ""}</p></div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button onClick={() => { setEditingId(m.id); setEdName(m.name_mr); setEdFull(String(m.full_price)); setEdHalf(m.half_price ? String(m.half_price) : ""); setEdPhoto(""); }} className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-200 font-bold">✏️ Edit</button>
                        <button onClick={async () => { await supabase.from("menu_items").update({ out_of_stock: !m.out_of_stock }).eq("id", m.id); refreshAll(hotel.id); }} className={`px-2.5 py-1.5 rounded-lg font-bold ${m.out_of_stock ? "bg-red-600 text-white" : "bg-white border border-gray-300"}`}>
                          {m.out_of_stock ? "Out of Stock" : "Available"}
                        </button>
                        <button onClick={() => deleteDish(m.id)} className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 font-bold">🗑️ Delete</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "tables" && (
          <div className="bg-white text-gray-900 rounded-2xl p-4 border space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-sm">हवे तेवढे टेबल्स अ‍ॅड करा व QR प्रिंट करा</h2>
              <button onClick={() => window.print()} className="bg-amber-400 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs">🖨️ सर्व QR Print / PDF</button>
            </div>
            <div className="flex gap-2 max-w-sm text-xs">
              <input value={newTable} onChange={(e) => setNewTable(e.target.value)} placeholder="उदा. Table 5 किंवा AC-1" className="flex-1 border border-gray-300 rounded-xl px-3 py-2 font-semibold" />
              <button onClick={addTable} className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl">+ Table</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {tables.map((t) => (
                <div key={t.id} className="border-2 border-emerald-700 rounded-2xl p-3 text-center space-y-1.5">
                  <div className="text-[11px] font-extrabold text-emerald-800 uppercase">{hotel.name}</div>
                  <div className="bg-slate-900 text-amber-300 font-extrabold text-xs py-1 px-2 rounded-lg">{t.table_name}</div>
                  {qrMap[t.id] && <img src={qrMap[t.id]} alt={t.table_name} className="w-28 h-28 mx-auto" />}
                  <button onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}/menu/${hotel.id}/${encodeURIComponent(t.table_name)}`); setMsg(`${t.table_name} ची लिंक कॉपी झाली!`); }} className="w-full bg-emerald-50 text-emerald-950 font-bold py-1 rounded-lg text-[11px] border border-emerald-200">📋 Copy Link</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "devices" && (
          <div className="bg-white text-gray-900 rounded-2xl p-4 border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="font-bold text-sm">किचन डिव्हाइस मॅनेजमेंट ({planMeta.label})</h2><p className="text-xs text-gray-700">किचन स्क्रीन लिंक: <code className="font-bold">/kitchen</code> (PIN: {hotel.pin})</p></div>
              <div className="flex gap-2">
                <button onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}/kitchen`); setMsg("किचन स्क्रीन लिंक कॉपी झाली!"); }} className="bg-amber-100 text-amber-950 font-bold px-3 py-2 rounded-xl text-xs">📋 Copy Kitchen Link</button>
                <button onClick={addDevice} className="bg-emerald-700 text-white font-bold px-3 py-2 rounded-xl text-xs">+ डिव्हाइस जोडा</button>
              </div>
            </div>
            <div className="space-y-2">
              {devices.map((d) => (
                <div key={d.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border text-xs">
                  <strong>{d.device_type === "screen" ? "📺" : "📱"} {d.device_name}</strong>
                  <button onClick={async () => { await supabase.from("kitchen_devices").delete().eq("id", d.id); refreshAll(hotel.id); }} className="bg-red-50 text-red-700 border border-red-200 font-bold px-3 py-1 rounded-lg">Disconnect</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "optional" && (
          <div className="bg-white text-gray-900 rounded-2xl p-4 border space-y-3">
            <div>
              <h2 className="font-extrabold text-base">🎛️ Optional फीचर्स (ON = हिरवा / OFF = लाल)</h2>
              <p className="text-xs text-gray-600">मोठ्या टॉगल स्विचवर टॅप करून कोणताही पर्याय चालू किंवा बंद करा</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                ["wifi", "📶 मोफत WiFi पासवर्ड बॉक्स", "ग्राहकांना WiFi कॉपी बटन दाखवा"],
                ["review", "⭐ Google Review बटण", "बिल भरल्यानंतर 5-Star रिव्ह्यू लिंक"],
                ["upsell", "🥤 अपसेल पॉप-अप", "ऑर्डर करताना लस्सी/अ‍ॅड-ऑन विचारा"],
                ["serviceBtns", "🔔 एक-टॅप सर्व्हिस बटणं", "पाणी, नॅपकिन, चमचा, बिल बटणं"],
                ["cookingNote", "📝 स्पेशल कुकिंग नोट", "ग्राहक कमी तिखट/कांदा नको लिहू शकतात"],
                ["gst", "🧾 ५% GST बिलात जोडा", "बिलावर आपोआप 5% GST लावा"],
                ["upiLink", "📲 GPay/PhonePe थेट लिंक", "एका टॅपवर UPI अ‍ॅप उघडण्याचे बटण"],
              ].map(([k, title, desc]) => {
                const isOn = !!hotel.settings?.[k];
                return (
                  <div key={k} className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 transition-colors duration-300 ${isOn ? "bg-emerald-50 border-emerald-400" : "bg-red-50/70 border-red-300"}`}>
                    <div>
                      <div className="font-extrabold text-sm text-gray-900">{title}</div>
                      <div className="text-[11px] text-gray-700 mt-0.5">{desc}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSetting(k)}
                      aria-label={title}
                      className={`relative w-16 h-9 rounded-full p-1 transition-colors duration-300 flex-shrink-0 shadow-inner ${isOn ? "bg-emerald-600" : "bg-red-600"}`}
                    >
                      <span className={`block w-7 h-7 rounded-full bg-white shadow-md transform transition-transform duration-300 ${isOn ? "translate-x-7" : "translate-x-0"}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "settings" && (
          <div className="bg-white text-gray-900 rounded-2xl p-4 border space-y-3 text-xs max-w-xl">
            <h2 className="font-bold text-sm">हॉटेल माहिती, पेमेंट सेटिंग्ज & रिपोर्ट</h2>
            <input value={hotel.name || ""} onChange={(e) => setHotel({ ...hotel, name: e.target.value })} placeholder="हॉटेल नाव" className="w-full border border-gray-300 rounded-xl px-3 py-2 font-semibold" />
            <input value={hotel.wifi_pass || ""} onChange={(e) => setHotel({ ...hotel, wifi_pass: e.target.value })} placeholder="WiFi पासवर्ड" className="w-full border border-gray-300 rounded-xl px-3 py-2 font-semibold" />
            <input value={hotel.upi_id || ""} onChange={(e) => setHotel({ ...hotel, upi_id: e.target.value })} placeholder="UPI ID (उदा. hotel@okaxis)" className="w-full border border-gray-300 rounded-xl px-3 py-2 font-semibold" />
            <input value={hotel.google_review_url || ""} onChange={(e) => setHotel({ ...hotel, google_review_url: e.target.value })} placeholder="Google Review लिंक" className="w-full border border-gray-300 rounded-xl px-3 py-2 font-semibold" />
            <button onClick={saveHotelDetails} className="w-full bg-emerald-700 text-white font-bold py-2.5 rounded-xl">सेव्ह करा</button>
            <div className="border-t pt-3 flex gap-2">
              <button onClick={() => window.print()} className="flex-1 bg-slate-900 text-white font-bold py-2 rounded-xl">📄 PDF रिपोर्ट</button>
              <button onClick={downloadCsv} className="flex-1 bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold py-2 rounded-xl">📊 Excel (CSV)</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
