"use client";

import { APP_VERSION } from "@/lib/version";
import RiftSplash from "@/components/RiftSplash";
import CountUp from "@/components/CountUp";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import HqSocialCardsTab from "@/components/HqSocialCardsTab";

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
  const [authErr, setAuthErr] = useState(false);
  const [hotels, setHotels] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [pin, setPin] = useState("");
  const [plan, setPlan] = useState("silver");
  const [theme, setTheme] = useState("slate");
  const [toast, setToast] = useState("");
  const [hqTab, setHqTab] = useState<"hotels" | "shops" | "cards" | "notifications">("hotels");
  const [shopName, setShopName] = useState("");
  const [shopOwner, setShopOwner] = useState("");
  const [shopPin, setShopPin] = useState("");
  const [confirmDeleteHotel, setConfirmDeleteHotel] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  function notify(msg: string, ms = 2200) {
    setToast(msg);
    setTimeout(() => setToast(""), ms);
  }

  function tryUnlock() {
    const ok = code === (process.env.NEXT_PUBLIC_HQ_MASTER_CODE || "OMKAR2026");
    if (ok) {
      setAuthErr(false);
      setAuth(true);
    } else {
      setAuthErr(true);
      setTimeout(() => setAuthErr(false), 500);
    }
  }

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
      notify("हॉटेल डिलीट करताना एरर आला ❌", 3000);
    } else {
      notify(`🗑️ ${hName} कायमचे डिलीट केले`, 3000);
      loadHotels();
    }
  }

  async function loadHotels() {
    setLoading(true);
    const { data } = await supabase.from("hotels").select("*").order("created_at", { ascending: false });
    if (data) setHotels(data);
    setLoading(false);
  }

  useEffect(() => {
    if (auth) loadHotels();
  }, [auth]);

  // 1-step Back button handling inside HQ Control
  useEffect(() => {
    if (!auth || typeof window === "undefined") return;
    try {
      if (!window.history.state?.tpHq) window.history.pushState({ tpHq: true }, "");
    } catch {}
    const onPop = () => {
      if (confirmDeleteHotel) {
        setConfirmDeleteHotel(null);
        try { window.history.pushState({ tpHq: true }, ""); } catch {}
        return;
      }
      if (showAddForm) {
        setShowAddForm(false);
        try { window.history.pushState({ tpHq: true }, ""); } catch {}
        return;
      }
      if (hqTab !== "hotels") {
        setHqTab("hotels");
        try { window.history.pushState({ tpHq: true }, ""); } catch {}
        return;
      }
      try { window.history.pushState({ tpHq: true }, ""); } catch {}
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [auth, confirmDeleteHotel, showAddForm, hqTab]);

  function copyLink(txt: string, msg: string) {
    navigator.clipboard.writeText(txt);
    notify(msg);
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
    if (error) notify("Premium अपडेट एरर ❌");
    else notify(nextEnabled ? "👑 Premium पॅक चालू केले ✅" : "🔒 Premium पॅक बंद केले");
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
    if (error) notify("अपडेट एरर ❌");
    else notify(`${label}: ${!cur ? "ON ✅" : "OFF"}`);
    loadHotels();
  }

  async function addHotel() {
    if (!name.trim() || !owner.trim() || pin.trim().length < 4) {
      notify("नाव, मालक आणि किमान ४ अंकी PIN भरा ⚠️");
      return;
    }
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    await supabase.from("hotels").insert({ id, name: name.trim(), owner_name: owner.trim(), pin: pin.trim(), plan, theme });
    setName("");
    setOwner("");
    setPin("");
    setShowAddForm(false);
    notify("🏨 नवीन हॉटेल जोडले गेले ✅");
    loadHotels();
  }

  async function addShop() {
    if (!shopName.trim() || !shopOwner.trim() || shopPin.trim().length < 4) {
      notify("दुकानाचे नाव, मालक आणि किमान ४ अंकी PIN भरा ⚠️");
      return;
    }
    const id = "shop-" + shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    await supabase.from("hotels").insert({
      id,
      name: shopName.trim(),
      owner_name: shopOwner.trim(),
      pin: shopPin.trim(),
      plan: "silver",
      theme: "emerald",
      active_by_admin: true,
      settings: { portalType: "shop", diaryEntries: [], udharList: [] },
    });
    setShopName("");
    setShopOwner("");
    setShopPin("");
    setShowAddForm(false);
    notify("📒 दुकान डायरी खाते तयार केले ✅");
    loadHotels();
  }

  async function updateReportStatus(hotelId: string, reportId: string, nextStatus: "new" | "resolved" | "delete") {
    const target = hotels.find((x) => x.id === hotelId);
    if (!target) return;
    const prev = (target.settings?.reports || []) as any[];
    const nextReports =
      nextStatus === "delete"
        ? prev.filter((r: any) => r.id !== reportId)
        : prev.map((r: any) => (r.id === reportId ? { ...r, status: nextStatus } : r));
    await supabase.from("hotels").update({ settings: { ...(target.settings || {}), reports: nextReports } }).eq("id", hotelId);
    notify(
      nextStatus === "delete"
        ? "नोटिफिकेशन डिलीट केले 🗑️"
        : nextStatus === "resolved"
        ? "तक्रार पूर्ण (Resolved) केली ✅"
        : "पुन्हा उघडली 🔄"
    );
    loadHotels();
  }

  // ==================== LOGIN SCREEN ====================
  if (!auth) {
    return (
      <>
        <RiftSplash variant="hotel" />
        <div className="min-h-screen flex items-center justify-center p-4 bg-[#060b18] text-white relative overflow-hidden">
          <div className="pointer-events-none fixed inset-0">
            <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-amber-500/20 blur-3xl" />
            <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-purple-600/25 blur-3xl" />
          </div>
          <div className={`relative z-10 bg-slate-900/80 backdrop-blur-xl border border-amber-400/25 rounded-3xl p-7 max-w-sm w-full space-y-5 text-center shadow-2xl ${authErr ? "tp-pin-shake border-red-500/70" : ""}`}>
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 flex items-center justify-center text-3xl shadow-lg shadow-amber-500/25">
              🔑
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-300 bg-clip-text text-transparent">
                HQ Control
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Founder Main Key •{" "}
                <span className="font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                  {APP_VERSION}
                </span>
              </p>
            </div>
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && tryUnlock()}
              placeholder="Master Code टाका"
              className="w-full bg-slate-950/90 border border-slate-700 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30 rounded-2xl px-4 py-3 text-center text-white text-sm font-bold tracking-widest outline-none transition"
            />
            {authErr && <p className="text-xs font-bold text-rose-400">चुकीचा Master Code! पुन्हा प्रयत्न करा.</p>}
            <button
              onClick={tryUnlock}
              className="w-full bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-slate-950 font-black py-3 rounded-2xl text-sm shadow-lg shadow-amber-500/20 active:scale-[0.98] transition-transform"
            >
              Unlock HQ →
            </button>
          </div>
        </div>
      </>
    );
  }

  // ==================== COMPUTED DATA ====================
  const q = search.trim().toLowerCase();
  const hotelList = hotels.filter((h) => h.settings?.portalType !== "shop" && h.settings?.portalType !== "social_card");
  const cardList = hotels.filter((h) => h.settings?.portalType === "social_card");
  const shopList = hotels.filter((h) => h.settings?.portalType === "shop");
  const filteredHotels = q
    ? hotelList.filter(
        (h) =>
          (h.name || "").toLowerCase().includes(q) ||
          (h.owner_name || "").toLowerCase().includes(q) ||
          String(h.pin || "").includes(q)
      )
    : hotelList;
  const filteredShops = q
    ? shopList.filter(
        (s) =>
          (s.name || "").toLowerCase().includes(q) ||
          (s.owner_name || "").toLowerCase().includes(q) ||
          String(s.pin || "").includes(q)
      )
    : shopList;
  const premiumCount = hotels.filter((h) => h.settings?.premiumEnabled).length;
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
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const planBadge = (p: string) => {
    const pv = (p || "silver").toLowerCase();
    if (pv === "diamond") return "bg-cyan-400/20 text-cyan-200 border-cyan-400/50";
    if (pv === "gold") return "bg-amber-400/20 text-amber-200 border-amber-400/50";
    return "bg-slate-700/70 text-slate-200 border-slate-500/50";
  };

  return (
    <div className="min-h-screen bg-[#060b18] text-white pb-14">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="absolute top-1/3 -right-32 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto p-3 sm:p-5 space-y-4">
        {/* Toast */}
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-slate-950 text-xs font-black px-4 py-2.5 rounded-2xl shadow-2xl border border-emerald-200 whitespace-nowrap">
            {toast}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {confirmDeleteHotel && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => !deleting && setConfirmDeleteHotel(null)}
          >
            <div
              className="bg-slate-900 border-2 border-rose-500/50 rounded-3xl p-6 max-w-sm w-full space-y-4 text-center text-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center text-3xl">
                🗑️
              </div>
              <h2 className="text-lg font-black">कायमचे डिलीट करायचे का?</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                तुम्हाला नक्की <b className="text-rose-300">{confirmDeleteHotel.name}</b> डिलीट करायचे आहे का?
                <br />
                याचे Admin Page आणि QR Menu दोन्ही बंद होतील व सर्व डेटा कायमचा जाईल.
              </p>
              <div className="flex gap-2.5 pt-1">
                <button
                  disabled={deleting}
                  onClick={() => setConfirmDeleteHotel(null)}
                  className="flex-1 py-2.5 rounded-xl font-extrabold text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                >
                  रद्द करा
                </button>
                <button
                  disabled={deleting}
                  onClick={executeDeleteHotel}
                  className="flex-1 py-2.5 rounded-xl font-extrabold text-xs bg-rose-600 hover:bg-rose-500 text-white shadow-lg"
                >
                  {deleting ? "डिलीट होत आहे..." : "हो, डिलीट करा"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stylish Glass Header */}
        <div className="bg-gradient-to-br from-slate-900/95 via-indigo-950/75 to-slate-900/95 backdrop-blur-xl border border-white/10 rounded-3xl p-4 sm:p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center text-xl shadow-lg shadow-amber-500/20 shrink-0">
                ⚙️
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-black tracking-tight truncate">HQ Control</h1>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/35 shrink-0">
                    {APP_VERSION}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate">Founder Main Key • हॉटेल्स, दुकान व रिपोर्ट्स</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={loadHotels}
                className="px-3 py-2 rounded-xl text-xs font-extrabold bg-white/10 hover:bg-white/20 text-white border border-white/15 active:scale-95 transition"
              >
                {loading ? "…" : "🔄"}
              </button>
              <button
                onClick={() => setAuth(false)}
                className="px-3 py-2 rounded-xl text-xs font-extrabold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 active:scale-95 transition"
              >
                लॉक
              </button>
            </div>
          </div>

          {/* Fast KPI Strip */}
          <div className="grid grid-cols-4 gap-2">
            <div className="bg-slate-950/60 border border-amber-400/20 rounded-2xl p-2.5 text-center">
              <div className="text-base sm:text-lg font-black text-amber-300"><CountUp value={hotelList.length} prefix="" /></div>
              <div className="text-[10px] text-slate-400 font-bold">हॉटेल्स</div>
            </div>
            <div className="bg-slate-950/60 border border-lime-400/20 rounded-2xl p-2.5 text-center">
              <div className="text-base sm:text-lg font-black text-lime-300"><CountUp value={shopList.length} prefix="" /></div>
              <div className="text-[10px] text-slate-400 font-bold">दुकाने</div>
            </div>
            <div className="bg-slate-950/60 border border-purple-400/20 rounded-2xl p-2.5 text-center">
              <div className="text-base sm:text-lg font-black text-purple-300"><CountUp value={premiumCount} prefix="" /></div>
              <div className="text-[10px] text-slate-400 font-bold">Premium</div>
            </div>
            <button
              onClick={() => setHqTab("notifications")}
              className={`bg-slate-950/60 border rounded-2xl p-2.5 text-center transition ${
                unreadReportsCount > 0 ? "border-rose-400/60 bg-rose-950/35" : "border-slate-700/60"
              }`}
            >
              <div className={`text-base sm:text-lg font-black ${unreadReportsCount > 0 ? "text-rose-300" : "text-slate-300"}`}>
                <CountUp value={unreadReportsCount} prefix="" />
              </div>
              <div className="text-[10px] text-slate-400 font-bold">रिपोर्ट्स</div>
            </button>
          </div>

          {/* 3 Stylish Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              onClick={() => { setHqTab("hotels"); setShowAddForm(false); }}
              className={`py-2.5 rounded-2xl text-xs font-black transition-all ${
                hqTab === "hotels"
                  ? "bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 shadow-lg shadow-amber-500/20"
                  : "bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10"
              }`}
            >
              🏨 हॉटेल्स ({hotelList.length})
            </button>
            <button
              onClick={() => { setHqTab("shops"); setShowAddForm(false); }}
              className={`py-2.5 rounded-2xl text-xs font-black transition-all ${
                hqTab === "shops"
                  ? "bg-gradient-to-r from-lime-300 to-emerald-400 text-slate-950 shadow-lg shadow-lime-500/20"
                  : "bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10"
              }`}
            >
              📒 दुकान ({shopList.length})
            </button>
            <button
              onClick={() => { setHqTab("cards"); setShowAddForm(false); }}
              className={`py-2.5 rounded-2xl text-xs font-black transition-all ${
                hqTab === "cards"
                  ? "bg-gradient-to-r from-cyan-300 to-sky-400 text-slate-950 shadow-lg shadow-cyan-500/20"
                  : "bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10"
              }`}
            >
              🪪 कार्ड्स ({cardList.length})
            </button>
            <button
              onClick={() => { setHqTab("notifications"); setShowAddForm(false); }}
              className={`py-2.5 rounded-2xl text-xs font-black transition-all ${
                hqTab === "notifications"
                  ? "bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-lg shadow-rose-500/25"
                  : "bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10"
              }`}
            >
              🔔 अलर्ट {unreadReportsCount > 0 && (
                <span className="ml-1 inline-block bg-rose-600 text-white text-[10px] px-1.5 rounded-full border border-white/40">
                  {unreadReportsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Fast Search + Collapsible Add Bar (for Hotels & Shops tabs) */}
        {hqTab !== "notifications" && hqTab !== "cards" && (
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={hqTab === "hotels" ? "हॉटेल नाव, मालक किंवा PIN शोधा..." : "दुकान नाव, मालक किंवा PIN शोधा..."}
                className="w-full bg-slate-900/90 border border-slate-700/80 focus:border-amber-400 rounded-2xl pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none"
              />
            </div>
            <button
              onClick={() => setShowAddForm((v) => !v)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black shrink-0 shadow-lg active:scale-95 transition ${
                showAddForm
                  ? "bg-slate-800 text-slate-200 border border-slate-600"
                  : hqTab === "hotels"
                  ? "bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950"
                  : "bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950"
              }`}
            >
              {showAddForm ? "✕ बंद" : hqTab === "hotels" ? "+ हॉटेल" : "+ दुकान"}
            </button>
          </div>
        )}

        {/* ==================== NOTIFICATIONS TAB ==================== */}
        {hqTab === "cards" ? (
          <HqSocialCardsTab cards={cardList} onRefresh={loadHotels} />
        ) : hqTab === "notifications" ? (
          <div key="tab-notif" className="tp-tab-enter space-y-3">
            {allReports.length === 0 ? (
              <div className="bg-slate-900/75 border border-slate-800 rounded-3xl p-10 text-center space-y-2">
                <div className="text-3xl">✅</div>
                <p className="text-sm font-bold text-slate-300">सध्या कोणतीही नवीन तक्रार किंवा रिपोर्ट नाही.</p>
              </div>
            ) : (
              allReports.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-3xl p-4 border space-y-3 shadow-lg transition ${
                    r.status === "resolved"
                      ? "bg-slate-900/50 border-slate-800 opacity-70"
                      : "bg-slate-900/95 border-amber-400/50 shadow-amber-900/10"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-sm text-white">🏨 {r._hotelName}</span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                          {r.category || "तक्रार"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        📅 {r.day ? `${r.day}, ` : ""}{r.date || "—"} • ⏰ {r.time || "—"}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                        r.status === "resolved"
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                          : "bg-rose-500/20 text-rose-300 border-rose-400/40"
                      }`}
                    >
                      {r.status === "resolved" ? "✅ पूर्ण झाले" : "⚠️ नवीन"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-100 bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 leading-relaxed whitespace-pre-wrap">
                    {r.text}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateReportStatus(r._hotelId, r.id, r.status === "resolved" ? "new" : "resolved")}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-black transition ${
                        r.status === "resolved"
                          ? "bg-amber-400/20 text-amber-200 border border-amber-400/30"
                          : "bg-emerald-500 text-slate-950 shadow"
                      }`}
                    >
                      {r.status === "resolved" ? "🔄 पुन्हा उघडा" : "✅ पूर्ण झाले (Resolve)"}
                    </button>
                    <button
                      onClick={() => updateReportStatus(r._hotelId, r.id, "delete")}
                      className="px-4 py-2.5 rounded-xl text-xs font-black bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/30"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : hqTab === "shops" ? (
          /* ==================== SHOPS TAB ==================== */
          <div key="tab-shops" className="tp-tab-enter space-y-3">
            {showAddForm && (
              <div className="bg-slate-900/95 border border-lime-400/40 rounded-3xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5 shadow-xl">
                <input value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="दुकानाचे नाव" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-lime-400" />
                <input value={shopOwner} onChange={(e) => setShopOwner(e.target.value)} placeholder="दुकानदार नाव" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-lime-400" />
                <input value={shopPin} onChange={(e) => setShopPin(e.target.value)} placeholder="युनिक PIN (4+ अंक)" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-lime-400" />
                <button onClick={addShop} className="bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-black rounded-xl py-2.5 text-xs shadow">
                  ✅ दुकान तयार करा
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredShops.map((s) => (
                <div key={s.id} className="bg-slate-900/90 backdrop-blur-md border border-lime-400/25 hover:border-lime-400/50 rounded-3xl p-4 space-y-3 text-xs shadow-xl transition">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-black text-sm text-white truncate">📒 {s.name}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {s.owner_name} • PIN: <b className="text-lime-300">{s.pin}</b>
                      </p>
                    </div>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border shrink-0 ${s.active_by_admin ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/40" : "bg-rose-500/20 text-rose-300 border-rose-400/40"}`}>
                      {s.active_by_admin ? "🟢 ON" : "🔴 LOCK"}
                    </span>
                  </div>

                  <div className="flex gap-1.5">
                    {(["silver", "gold", "diamond"] as const).map((p) => (
                      <button
                        key={p}
                        onClick={async () => { await supabase.from("hotels").update({ plan: p }).eq("id", s.id); loadHotels(); }}
                        className={`flex-1 py-1.5 rounded-xl text-[10px] font-black border transition ${s.plan === p ? planBadge(p) : "bg-slate-950/60 text-slate-500 border-slate-800"}`}
                      >
                        {p.toUpperCase()}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button onClick={() => copyLink(`${origin}/diary`, "Diary App लिंक कॉपी ✅")} className="py-2 rounded-xl font-bold bg-lime-400/15 text-lime-200 border border-lime-400/25">
                      📲 लिंक
                    </button>
                    <button
                      onClick={async () => {
                        const next = !s.active_by_admin;
                        const { error } = await supabase.from("hotels").update({ active_by_admin: next }).eq("id", s.id);
                        if (error) notify("HQ अपडेट एरर ❌");
                        else notify(next ? "दुकान चालू केले 🟢" : "दुकान लॉक केले 🔴");
                        loadHotels();
                      }}
                      className={`py-2 rounded-xl font-black ${s.active_by_admin ? "bg-rose-600/85 text-white" : "bg-emerald-500 text-slate-950"}`}
                    >
                      {s.active_by_admin ? "लॉक" : "चालू"}
                    </button>
                    <button onClick={() => setConfirmDeleteHotel(s)} className="py-2 rounded-xl font-black bg-rose-500/15 text-rose-300 border border-rose-400/25">
                      🗑️
                    </button>
                  </div>

                  <button
                    onClick={() => togglePremiumMaster(s)}
                    className={`w-full py-2.5 px-3.5 rounded-2xl font-black text-xs border transition flex items-center justify-between ${
                      s.settings?.premiumEnabled
                        ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300 text-slate-950 border-amber-200 shadow"
                        : "bg-slate-950 text-amber-300 border-slate-700"
                    }`}
                  >
                    <span>👑 Premium Add-ons</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${s.settings?.premiumEnabled ? "bg-slate-950 text-amber-300" : "bg-amber-400/15 text-amber-300"}`}>
                      {s.settings?.premiumEnabled ? "ON ✅" : "OFF 🔒"}
                    </span>
                  </button>

                  {s.settings?.premiumEnabled && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {DIARY_PREMIUM_LIST.map((pf) => {
                        const isOn = Boolean(s.settings?.premiumActive?.[pf.key]);
                        return (
                          <button
                            key={pf.key}
                            onClick={() => toggleShopFeatureHQ(s, pf.key, pf.label)}
                            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-extrabold border flex items-center justify-between gap-1 ${
                              isOn ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200" : "bg-slate-950/60 border-slate-800 text-slate-500"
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
          /* ==================== HOTELS TAB ==================== */
          <div key="tab-hotels" className="tp-tab-enter space-y-3">
            {showAddForm && (
              <div className="bg-slate-900/95 border border-emerald-400/40 rounded-3xl p-4 grid grid-cols-1 sm:grid-cols-6 gap-2.5 shadow-xl">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="हॉटेल नाव" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400" />
                <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="मालक नाव" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400" />
                <input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="युनिक PIN" className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400" />
                <select value={plan} onChange={(e) => setPlan(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none">
                  <option value="silver">Silver</option>
                  <option value="gold">Gold</option>
                  <option value="diamond">Diamond</option>
                </select>
                <select value={theme} onChange={(e) => setTheme(e.target.value)} className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white outline-none">
                  <option value="slate">Dark / Neon</option>
                  <option value="emerald">Emerald</option>
                  <option value="indigo">Indigo</option>
                  <option value="amber">Amber</option>
                  <option value="rose">Rose</option>
                </select>
                <button onClick={addHotel} className="bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 font-black rounded-xl py-2.5 text-xs shadow">
                  ✅ जोडा
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredHotels.map((h) => (
                <div key={h.id} className="bg-slate-900/90 backdrop-blur-md border border-white/10 hover:border-amber-400/40 rounded-3xl p-4 space-y-3 text-xs shadow-xl transition">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-black text-sm text-white truncate">{h.name}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {h.owner_name} • PIN: <b className="text-amber-300">{h.pin}</b>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${h.active_by_admin ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/40" : "bg-rose-500/20 text-rose-300 border-rose-400/40"}`}>
                        HQ {h.active_by_admin ? "ON" : "OFF"}
                      </span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${h.is_open ? "bg-sky-500/15 text-sky-300 border-sky-400/40" : "bg-amber-500/15 text-amber-300 border-amber-400/40"}`}>
                        {h.is_open ? "चालू" : "बंद"}
                      </span>
                    </div>
                  </div>

                  {/* Plan Selector */}
                  <div className="flex gap-1.5">
                    {(["silver", "gold", "diamond"] as const).map((p) => (
                      <button
                        key={p}
                        onClick={async () => { await supabase.from("hotels").update({ plan: p }).eq("id", h.id); loadHotels(); }}
                        className={`flex-1 py-1.5 rounded-xl text-[10px] font-black border transition ${h.plan === p ? planBadge(p) : "bg-slate-950/60 text-slate-500 border-slate-800"}`}
                      >
                        {p.toUpperCase()}
                      </button>
                    ))}
                  </div>

                  {/* Copy Links */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button onClick={() => copyLink(`${origin}/menu/${h.id}/Table%201`, "Order Link कॉपी ✅")} className="py-2 rounded-xl font-bold bg-sky-500/15 text-sky-200 border border-sky-400/25 active:scale-95 transition">
                      📋 Order Link
                    </button>
                    <button onClick={() => copyLink(`${origin}/dashboard`, "Owner App Link कॉपी ✅")} className="py-2 rounded-xl font-bold bg-amber-500/15 text-amber-200 border border-amber-400/25 active:scale-95 transition">
                      📱 Owner App
                    </button>
                  </div>

                  {/* Core Controls */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={async () => {
                        const next = !h.active_by_admin;
                        const { error } = await supabase.from("hotels").update({ active_by_admin: next }).eq("id", h.id);
                        if (error) notify("HQ अपडेट एरर ❌");
                        else notify(next ? "HQ कडून चालू केले 🟢" : "HQ कडून लॉक केले 🔴");
                        loadHotels();
                      }}
                      className={`py-2 rounded-xl font-black active:scale-95 transition ${h.active_by_admin ? "bg-rose-600/85 text-white" : "bg-emerald-500 text-slate-950"}`}
                    >
                      {h.active_by_admin ? "HQ बंद" : "HQ चालू"}
                    </button>
                    <button
                      onClick={async () => {
                        const next = !h.is_open;
                        const { error } = await supabase.from("hotels").update({ is_open: next }).eq("id", h.id);
                        if (error) notify("स्टेटस एरर ❌");
                        else notify(next ? "ऑर्डर्स चालू 🟢" : "ऑर्डर्स बंद 🔴");
                        loadHotels();
                      }}
                      className={`py-2 rounded-xl font-black active:scale-95 transition ${h.is_open ? "bg-amber-500 text-slate-950" : "bg-sky-500 text-slate-950"}`}
                    >
                      {h.is_open ? "बंद करा" : "चालू करा"}
                    </button>
                    <button onClick={() => setConfirmDeleteHotel(h)} className="py-2 rounded-xl font-black bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/25 active:scale-95 transition">
                      🗑️ डिलीट
                    </button>
                  </div>

                  {/* Premium Master Switch */}
                  <button
                    onClick={() => togglePremiumMaster(h)}
                    className={`w-full py-2.5 px-3.5 rounded-2xl font-black text-xs border transition flex items-center justify-between active:scale-[0.98] ${
                      h.settings?.premiumEnabled
                        ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300 text-slate-950 border-amber-200 shadow-lg shadow-amber-500/15"
                        : "bg-slate-950 text-amber-300 border-slate-700"
                    }`}
                  >
                    <span>👑 Premium Add-ons</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${h.settings?.premiumEnabled ? "bg-slate-950 text-amber-300" : "bg-amber-400/15 text-amber-300"}`}>
                      {h.settings?.premiumEnabled ? "ON ✅" : "OFF 🔒"}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
