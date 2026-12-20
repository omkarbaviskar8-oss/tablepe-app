"use client";

import { APP_VERSION } from "@/lib/version";
import RiftSplash from "@/components/RiftSplash";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const DIARY_PREMIUM_LIST = [
  { key: "autoGsheet", label: "📊 Google Sheet ऑटो-सिंक" },
  { key: "caPdf", label: "📄 CA-Ready मंथली PDF" },
  { key: "upiReminder", label: "📲 उधार UPI लिंक + QR" },
  { key: "nightReport", label: "🌙 रात्रीचा WhatsApp रिपोर्ट" },
];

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
  { key: "socialLinks", label: "🌐 सोशल मीडिया व रिव्ह्यू" },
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
  const [hqTab, setHqTab] = useState<"hotels" | "shops" | "notifications">("hotels");
  const [shopName, setShopName] = useState("");
  const [shopOwner, setShopOwner] = useState("");
  const [shopPin, setShopPin] = useState("");
  const [confirmDeleteHotel, setConfirmDeleteHotel] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function executeDeleteHotel() {
    if (!confirmDeleteHotel || deleting) return;
    setDeleting(true);
    const hId = confirmDeleteHotel.id;
    const hName = confirmDeleteHotel.name;
    await supabase.from("service_requests").delete().eq("hotel_id", hId);
    await supabase.from("orders").delete().eq("hotel_id", hId);
    await supabase.from("hotel_tables").delete().eq("hotel_id", hId);
    await supabase.from("menu_items").delete().eq("hotel_id", hId);
    await supabase.from("kitchen_devices").delete().eq("hotel_id", hId);
    const { error } = await supabase.from("hotels").delete().eq("id", hId);
    setDeleting(false);
    setConfirmDeleteHotel(null);
    if (error) {
      setToast("हॉटेल डिलीट करताना एरर आला ❌");
    } else {
      setToast(`🗑️ ${hName} कायमचे डिलीट केले`);
      loadHotels();
    }
    setTimeout(() => setToast(""), 3000);
  }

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

  async function togglePremiumMaster(h: any) {
    const nextEnabled = !Boolean(h.settings?.premiumEnabled);
    const isShop = h.settings?.portalType === "shop";
    const list = isShop ? DIARY_PREMIUM_LIST : PREMIUM_LIST;
    const nextUnlocked: Record<string, boolean> = {};
    const nextActive: Record<string, boolean> = { ...(h.settings?.premiumActive || {}) };
    list.forEach((p) => {
      nextUnlocked[p.key] = nextEnabled;
      if (isShop && nextEnabled && typeof nextActive[p.key] !== "boolean") {
        nextActive[p.key] = true;
      }
    });
    const nextSettings = {
      ...(h.settings || {}),
      premiumEnabled: nextEnabled,
      premiumUnlocked: nextUnlocked,
      ...(isShop ? { premiumActive: nextActive } : {}),
    };
    setHotels((prev) => prev.map((row) => (row.id === h.id ? { ...row, settings: nextSettings } : row)));
    const { error } = await supabase.from("hotels").update({ settings: nextSettings }).eq("id", h.id);
    if (error) setToast("Premium अपडेट एरर ❌");
    else setToast(nextEnabled ? "👑 Premium पॅक चालू केले ✅" : "🔒 Premium पॅक बंद केले");
    setTimeout(() => setToast(""), 2000);
    loadHotels();
  }

  async function toggleShopFeatureHQ(s: any, key: string, label: string) {
    const cur = Boolean(s.settings?.premiumActive?.[key]);
    const nextActive = { ...(s.settings?.premiumActive || {}), [key]: !cur };
    const nextUnlocked = { ...(s.settings?.premiumUnlocked || {}), [key]: true };
    const nextSettings = {
      ...(s.settings || {}),
      premiumEnabled: true,
      premiumUnlocked: nextUnlocked,
      premiumActive: nextActive,
    };
    setHotels((prev) => prev.map((row) => (row.id === s.id ? { ...row, settings: nextSettings } : row)));
    const { error } = await supabase.from("hotels").update({ settings: nextSettings }).eq("id", s.id);
    if (error) setToast("अपडेट एरर ❌");
    else setToast(`${label}: ${!cur ? "ON ✅" : "OFF"}`);
    setTimeout(() => setToast(""), 2000);
    loadHotels();
  }

  if (!auth) {
    return (
      <>
      <RiftSplash variant="hotel" />
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-white">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4 text-center">
          <h1 className="text-xl font-extrabold">⚙️ HQ Control <span className="text-[10px] font-bold align-middle px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300">{APP_VERSION}</span></h1>
          <input type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Master Code" className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-center text-white" />
          <button onClick={() => setAuth(code === (process.env.NEXT_PUBLIC_HQ_MASTER_CODE || "OMKAR2026"))} className="w-full bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl">Unlock HQ</button>
        </div>
      </div>
      </>
    );
  }

  async function addHotel() {
    if (!name || !owner || pin.length < 4) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    await supabase.from("hotels").insert({ id, name, owner_name: owner, pin, plan, theme });
    setName(""); setOwner(""); setPin("");
    loadHotels();
  }

  async function addShop() {
    if (!shopName || !shopOwner || shopPin.length < 4) return;
    const id = "shop-" + shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    await supabase.from("hotels").insert({
      id,
      name: shopName,
      owner_name: shopOwner,
      pin: shopPin,
      plan: "silver",
      theme: "emerald",
      active_by_admin: true,
      settings: { portalType: "shop", diaryEntries: [], udharList: [] },
    });
    setShopName(""); setShopOwner(""); setShopPin("");
    setToast("📒 दुकान डायरी खाते तयार केले ✅");
    setTimeout(() => setToast(""), 2000);
    loadHotels();
  }

  const hotelList = hotels.filter((h) => h.settings?.portalType !== "shop");
  const shopList = hotels.filter((h) => h.settings?.portalType === "shop");
  const allReports = hotels
    .flatMap((h) =>
      ((h.settings?.reports || []) as any[]).map((r: any) => ({
        ...r,
        _hotelId: h.id,
        _hotelName: r.hotelName || h.name,
      }))
    )
    .sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0));
  const unreadReportsCount = allReports.filter((r) => r.status !== "resolved").length;

  async function updateReportStatus(hotelId: string, reportId: string, nextStatus: "new" | "resolved" | "delete") {
    const target = hotels.find((x) => x.id === hotelId);
    if (!target) return;
    const prev = (target.settings?.reports || []) as any[];
    const nextReports =
      nextStatus === "delete"
        ? prev.filter((r: any) => r.id !== reportId)
        : prev.map((r: any) => (r.id === reportId ? { ...r, status: nextStatus } : r));
    await supabase.from("hotels").update({ settings: { ...(target.settings || {}), reports: nextReports } }).eq("id", hotelId);
    setToast(nextStatus === "delete" ? "नोटिफिकेशन डिलीट केले 🗑️" : nextStatus === "resolved" ? "तक्रार पूर्ण (Resolved) केली ✅" : "पुन्हा उघडली 🔄");
    setTimeout(() => setToast(""), 2000);
    loadHotels();
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow">{toast}</div>}

      {confirmDeleteHotel && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !deleting && setConfirmDeleteHotel(null)}>
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 text-center text-gray-900 shadow-2xl border-2 border-red-200" onClick={(e) => e.stopPropagation()}>
            <div className="w-14 h-14 mx-auto rounded-full bg-red-100 text-red-600 flex items-center justify-center text-3xl">🗑️</div>
            <h2 className="text-lg font-black text-gray-900">हॉटेल कायमचे डिलीट करायचे का?</h2>
            <p className="text-xs text-gray-600 leading-relaxed">
              तुम्हाला नक्की <b className="text-red-700">{confirmDeleteHotel.name}</b> डिलीट करायचे आहे का?
              <br />डिलीट केल्यास या हॉटेलचे <b>Admin Page</b> आणि <b>QR Scanner मेनू</b> दोन्ही पूर्णपणे बंद होतील व सर्व डेटा कायमचा जाईल.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                disabled={deleting}
                onClick={() => setConfirmDeleteHotel(null)}
                className="flex-1 py-2.5 rounded-xl font-extrabold text-xs bg-gray-200 text-gray-800"
              >
                रद्द करा
              </button>
              <button
                disabled={deleting}
                onClick={executeDeleteHotel}
                className="flex-1 py-2.5 rounded-xl font-extrabold text-xs bg-red-600 hover:bg-red-700 text-white shadow"
              >
                {deleting ? "डिलीट होत आहे..." : "हो, डिलीट करा 🗑️"}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3">
        <div>
          <h1 className="text-xl font-extrabold">⚙️ HQ Control (Hidden Founder Panel)</h1>
          <p className="text-xs text-slate-300">हॉटेल्स व दुकान डायरी — स्वतंत्र On/Off चावी आणि PIN कंट्रोल</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setHqTab("hotels")}
            className={`py-2.5 rounded-xl text-xs font-black transition ${hqTab === "hotels" ? "bg-amber-400 text-slate-950 shadow" : "bg-white/10 text-white"}`}
          >
            🏨 हॉटेल्स ({hotelList.length})
          </button>
          <button
            onClick={() => setHqTab("shops")}
            className={`py-2.5 rounded-xl text-xs font-black transition ${hqTab === "shops" ? "bg-lime-400 text-slate-950 shadow" : "bg-white/10 text-white"}`}
          >
            📒 दुकान ({shopList.length})
          </button>
          <button
            onClick={() => setHqTab("notifications")}
            className={`py-2.5 rounded-xl text-xs font-black transition relative ${hqTab === "notifications" ? "bg-rose-500 text-white shadow" : "bg-white/10 text-white"}`}
          >
            🔔 नोटिफिकेशन {unreadReportsCount > 0 && <span className="ml-1 inline-block bg-red-600 text-white text-[10px] px-1.5 py-0.2 rounded-full border border-white/40">{unreadReportsCount}</span>}
          </button>
        </div>
      </div>

      {hqTab === "notifications" ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between bg-white rounded-2xl p-3.5 border text-gray-900">
            <div>
              <h2 className="font-black text-sm">🔔 आलेल्या तक्रारी व रिपोर्ट्स</h2>
              <p className="text-[11px] text-gray-500">हॉटेलचे नाव, तक्रार, दिवस, तारीख व वेळेसह</p>
            </div>
            <button onClick={loadHotels} className="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-xl">🔄 रिफ्रेश</button>
          </div>
          {allReports.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border text-center text-gray-500 text-sm font-bold">
              ✅ सध्या कोणतीही नवीन तक्रार किंवा रिपोर्ट नाही.
            </div>
          ) : (
            allReports.map((r) => (
              <div
                key={r.id}
                className={`rounded-2xl p-4 border-2 space-y-2.5 shadow-sm ${
                  r.status === "resolved"
                    ? "bg-gray-50 border-gray-200 opacity-80"
                    : "bg-white border-amber-300"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-gray-900">🏨 {r._hotelName}</span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">{r.category || "तक्रार"}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      📅 {r.day ? `${r.day}, ` : ""}{r.date || "—"} • ⏰ {r.time || "—"}
                    </p>
                  </div>
                  <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${r.status === "resolved" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"}`}>
                    {r.status === "resolved" ? "✅ पूर्ण झाले" : "⚠️ नवीन"}
                  </span>
                </div>
                <p className="text-xs text-gray-800 bg-slate-50 border rounded-xl p-3 leading-relaxed whitespace-pre-wrap">{r.text}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => updateReportStatus(r._hotelId, r.id, r.status === "resolved" ? "new" : "resolved")}
                    className={`flex-1 py-2 rounded-xl text-xs font-extrabold ${r.status === "resolved" ? "bg-amber-100 text-amber-900" : "bg-emerald-600 text-white"}`}
                  >
                    {r.status === "resolved" ? "🔄 पुन्हा उघडा" : "✅ पूर्ण झाले (Resolve)"}
                  </button>
                  <button
                    onClick={() => updateReportStatus(r._hotelId, r.id, "delete")}
                    className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-red-50 text-red-700 border border-red-200"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : hqTab === "shops" ? (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border grid grid-cols-1 sm:grid-cols-4 gap-2 text-gray-900">
            <input value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="दुकानाचे नाव" className="border rounded-xl px-3 py-2 text-xs bg-white text-gray-900" />
            <input value={shopOwner} onChange={(e) => setShopOwner(e.target.value)} placeholder="दुकानदार नाव" className="border rounded-xl px-3 py-2 text-xs bg-white text-gray-900" />
            <input value={shopPin} onChange={(e) => setShopPin(e.target.value)} placeholder="युनिक PIN (4+ अंक)" className="border rounded-xl px-3 py-2 text-xs bg-white text-gray-900" />
            <button onClick={addShop} className="bg-lime-500 text-slate-950 font-black rounded-xl py-2 text-xs">+ दुकान डायरी जोडा</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {shopList.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl p-4 border-2 border-lime-200 space-y-2.5 text-xs text-gray-900">
                <div className="flex justify-between font-black text-sm">
                  <span>📒 {s.name}</span>
                  <span className="text-purple-700">{(s.plan || "silver").toUpperCase()}</span>
                </div>
                <p className="text-gray-500">दुकानदार: {s.owner_name} • PIN: <b>{s.pin}</b></p>
                <div className="flex flex-wrap gap-1.5">
                  {(["silver", "gold", "diamond"] as const).map((p) => (
                    <button
                      key={p}
                      onClick={async () => { await supabase.from("hotels").update({ plan: p }).eq("id", s.id); loadHotels(); }}
                      className={`px-2.5 py-1 rounded-lg font-bold border ${s.plan === p ? "bg-purple-700 text-white border-purple-700" : "bg-gray-50 text-gray-700"}`}
                    >
                      {p.toUpperCase()}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                  <span className={`px-2 py-0.5 rounded-full ${s.active_by_admin ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                    HQ: {s.active_by_admin ? "🟢 ON" : "🔴 LOCKED"}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full ${s.settings?.premiumEnabled ? "bg-amber-100 text-amber-800" : "bg-gray-100 text-gray-600"}`}>
                    👑 Premium: {s.settings?.premiumEnabled ? "ON ✅" : "OFF 🔒"}
                  </span>
                </div>
                <button onClick={() => copyLink(`${origin}/diary`, "TablePe Diary App लिंक कॉपी झाली ✅")} className="w-full py-2 rounded-xl font-bold bg-lime-50 text-emerald-900 border border-lime-300">
                  📲 Copy Diary App Link (/diary)
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      const next = !s.active_by_admin;
                      const { error } = await supabase.from("hotels").update({ active_by_admin: next }).eq("id", s.id);
                      if (error) setToast("HQ अपडेट एरर ❌");
                      else setToast(next ? "HQ कडून दुकान चालू केले 🟢" : "HQ कडून दुकान लॉक केले 🔴");
                      setTimeout(() => setToast(""), 2000);
                      loadHotels();
                    }}
                    className={`flex-1 py-2 rounded-xl font-bold text-white ${s.active_by_admin ? "bg-red-600" : "bg-emerald-700"}`}
                  >
                    {s.active_by_admin ? "HQ बंद करा (Lock)" : "HQ चालू करा"}
                  </button>
                  <button onClick={() => setConfirmDeleteHotel(s)} className="px-3 py-2 rounded-xl font-extrabold bg-red-50 text-red-700 border border-red-200">
                    🗑️ डिलीट
                  </button>
                </div>
                <button
                  onClick={() => togglePremiumMaster(s)}
                  className={`w-full py-2.5 px-3.5 rounded-xl font-black text-xs border transition-all flex items-center justify-between ${
                    s.settings?.premiumEnabled
                      ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300 text-slate-950 border-amber-500 shadow"
                      : "bg-slate-900 text-amber-200 border-slate-700"
                  }`}
                >
                  <span>👑 Premium Add-ons (सर्व फीचर्स)</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${s.settings?.premiumEnabled ? "bg-slate-950 text-amber-300" : "bg-amber-400/20 text-amber-200"}`}>
                    {s.settings?.premiumEnabled ? "ON ✅" : "OFF 🔒"}
                  </span>
                </button>
                {s.settings?.premiumEnabled && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {DIARY_PREMIUM_LIST.map((pf) => {
                      const isOn = Boolean(s.settings?.premiumActive?.[pf.key]);
                      return (
                        <button
                          key={pf.key}
                          onClick={() => toggleShopFeatureHQ(s, pf.key, pf.label)}
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-extrabold border text-left flex items-center justify-between gap-1 ${
                            isOn ? "bg-emerald-50 border-emerald-300 text-emerald-900" : "bg-gray-50 border-gray-200 text-gray-500"
                          }`}
                        >
                          <span className="truncate">{pf.label}</span>
                          <span>{isOn ? "ON" : "OFF"}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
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
        {hotelList.map((h) => (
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
            <button
              onClick={() => togglePremiumMaster(h)}
              className={`w-full py-2.5 px-3.5 rounded-xl font-black text-xs border transition-all flex items-center justify-between ${
                h.settings?.premiumEnabled
                  ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300 text-slate-950 border-amber-500 shadow"
                  : "bg-slate-900 text-amber-200 border-slate-700"
              }`}
            >
              <span>👑 Premium Add-ons (सर्व फीचर्स)</span>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${h.settings?.premiumEnabled ? "bg-slate-950 text-amber-300" : "bg-amber-400/20 text-amber-200"}`}>
                {h.settings?.premiumEnabled ? "ON ✅" : "OFF 🔒"}
              </span>
            </button>
            <button
              onClick={() => setConfirmDeleteHotel(h)}
              className="w-full py-2 px-3 rounded-xl font-extrabold text-xs bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition"
            >
              🗑️ हॉटेल डिलीट करा
            </button>
          </div>
        ))}
      </div>
        </>
      )}
    </div>
  );
}
