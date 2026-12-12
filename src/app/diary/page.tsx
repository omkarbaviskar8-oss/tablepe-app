"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type DiaryTab = "hisob" | "udhar" | "backup";

class DiaryErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errMsg: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errMsg: "" };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, errMsg: String(error?.message || error || "Unknown error") };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 text-center">
          <div className="bg-slate-900 border border-red-500/40 rounded-3xl p-6 max-w-sm w-full space-y-3">
            <h2 className="text-lg font-black text-red-400">⚠️ काहीतरी तांत्रिक अडचण आली</h2>
            <p className="text-xs text-slate-300 break-words">{this.state.errMsg}</p>
            <button
              onClick={() => {
                try { localStorage.removeItem("tablepe_diary_pin"); } catch {}
                window.location.reload();
              }}
              className="w-full bg-lime-400 text-slate-950 font-black py-3 rounded-2xl text-sm"
            >
              🔄 पुन्हा प्रयत्न करा
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function TablePeDiaryInner() {
  const [pin, setPin] = useState("");
  const [shop, setShop] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [tab, setTab] = useState<DiaryTab>("hisob");
  const [darkMode, setDarkMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  const todayStr = useMemo(() => new Date().toLocaleDateString("en-CA"), []);
  const [entryType, setEntryType] = useState<"income" | "expense">("income");
  const [payMode, setPayMode] = useState<"cash" | "online">("cash");
  const [entryTitle, setEntryTitle] = useState("");
  const [entryAmt, setEntryAmt] = useState("");
  const [entryDate, setEntryDate] = useState(todayStr);

  const [udharType, setUdharType] = useState<"given" | "received">("given");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [udharAmt, setUdharAmt] = useState("");
  const [udharNote, setUdharNote] = useState("");
  const [udharSearch, setUdharSearch] = useState("");

  const [sheetUrl, setSheetUrl] = useState("");
  const [exportRange, setExportRange] = useState<"today" | "month" | "year" | "all">("month");

  const settingsLockRef = useRef<number>(0);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const latestSettingsRef = useRef<Record<string, any>>({});

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }

  useEffect(() => {
    const onPrompt = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !shop) return;
    window.history.pushState({ tpDiary: true }, "", window.location.href);
    let lastBack = 0;
    const onPop = () => {
      const now = Date.now();
      if (now - lastBack < 2000) return;
      lastBack = now;
      window.history.pushState({ tpDiary: true }, "", window.location.href);
      showToast("बाहेर पडण्यासाठी पुन्हा Back दाबा");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [shop?.id]);

  useEffect(() => {
    try {
      if (localStorage.getItem("tablepe_diary_dark") === "1") setDarkMode(true);
      const savedPin = localStorage.getItem("tablepe_diary_pin");
      if (savedPin) {
        setPin(savedPin);
        loginWithPin(savedPin);
      }
    } catch {}
  }, []);

  function syncShop(data: any) {
    const safeSettings = data?.settings && typeof data.settings === "object" ? data.settings : {};
    latestSettingsRef.current = safeSettings;
    setShop({ ...data, settings: safeSettings });
    setSheetUrl(safeSettings.sheetWebhookUrl || "");
    try {
      localStorage.setItem("tablepe_diary_pin", String(data.pin || ""));
    } catch {}
  }

  async function loginWithPin(customPin?: string) {
    setErr("");
    const targetPin = (customPin ?? pin).trim();
    if (!targetPin) {
      setErr("कृपया तुमचा दुकान PIN टाका.");
      return;
    }
    setLoading(true);
    try {
      const { data: rows, error } = await supabase.from("hotels").select("*").eq("pin", targetPin);
      if (error) {
        setErr(`कनेक्शन एरर: ${error.message}`);
        return;
      }
      if (!rows || rows.length === 0) {
        setErr("चुकीचा PIN! कृपया तपासा.");
        return;
      }
      const shopRow = rows.find((r: any) => r?.settings?.portalType === "shop") || rows[0];
      if (shopRow?.settings?.portalType !== "shop") {
        setErr("हा हॉटेलचा PIN आहे! कृपया दुकानाचा PIN वापरा.");
        return;
      }
      if (shopRow.active_by_admin === false) {
        setErr("तुमची सेवा बंद आहे (प्लॅन संपला). कृपया TablePe सपोर्टशी संपर्क साधा.");
        return;
      }
      syncShop(shopRow);
    } catch (e: any) {
      setErr(`लॉगिन एरर: ${String(e?.message || e)}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!shop?.id) return;
    let ch: any = null;
    try {
      ch = supabase
        .channel(`diary_${shop.id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "hotels", filter: `id=eq.${shop.id}` }, (p) => {
          const next = p.new as any;
          if (!next || !next.id) {
            setShop(null);
            try { localStorage.removeItem("tablepe_diary_pin"); } catch {}
            setErr("हे दुकान खाते सिस्टममधून काढण्यात आले आहे ❌");
            return;
          }
          if (next.active_by_admin === false) {
            setShop(null);
            setErr("तुमची सेवा तात्पुरती बंद करण्यात आली आहे. कृपया सपोर्टशी संपर्क साधा.");
            return;
          }
          const safeSettings = next.settings && typeof next.settings === "object" ? next.settings : {};
          setShop((prev: any) => {
            if (prev && Date.now() - settingsLockRef.current < 2500) {
              return { ...next, settings: latestSettingsRef.current };
            }
            latestSettingsRef.current = safeSettings;
            return { ...next, settings: safeSettings };
          });
        })
        .subscribe();
    } catch {}
    return () => {
      try {
        if (ch) supabase.removeChannel(ch);
      } catch {}
    };
  }, [shop?.id]);

  async function updateShopSettings(partial: Record<string, any>, msg?: string) {
    if (!shop) return;
    const sId = shop.id;
    settingsLockRef.current = Date.now();
    const nextSettings = { ...(latestSettingsRef.current || shop.settings || {}), ...partial };
    latestSettingsRef.current = nextSettings;
    setShop((prev: any) => (prev ? { ...prev, settings: nextSettings } : prev));
    if (msg) showToast(msg);
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      settingsLockRef.current = Date.now();
      await supabase.from("hotels").update({ settings: latestSettingsRef.current }).eq("id", sId);
    });
    await saveQueueRef.current;
  }

  async function syncToGoogleSheet(payload: Record<string, any>) {
    const url = (latestSettingsRef.current?.sheetWebhookUrl || sheetUrl || "").trim();
    if (!url) return;
    try {
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopName: shop?.name, ...payload }),
      });
    } catch {}
  }

  const diaryEntries: any[] = Array.isArray(shop?.settings?.diaryEntries) ? shop.settings.diaryEntries : [];
  const udharList: any[] = Array.isArray(shop?.settings?.udharList) ? shop.settings.udharList : [];
  const cfg = shop?.settings?.diaryConfig || {};
  const allowAddHisob = cfg.allowAddHisob !== false;
  const allowAddUdhar = cfg.allowAddUdhar !== false;
  const allowDelete = cfg.allowDelete !== false;
  const showOnlinePay = cfg.showOnlinePay !== false;
  const showWaReminder = cfg.showWaReminder !== false;

  const pageCls = darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-100 text-gray-900";
  const cardCls = darkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-gray-200 text-gray-900";
  const subCardCls = darkMode ? "bg-slate-800/90 border-slate-700 text-slate-100" : "bg-gray-50 border-gray-200 text-gray-900";
  const inputCls = darkMode ? "bg-slate-800 border-slate-700 text-white placeholder:text-slate-400" : "bg-gray-50 border-gray-200 text-gray-900";
  const mutedCls = darkMode ? "text-slate-400" : "text-gray-500";

  function toggleDarkMode() {
    setDarkMode((prev) => {
      const next = !prev;
      try { localStorage.setItem("tablepe_diary_dark", next ? "1" : "0"); } catch {}
      return next;
    });
  }

  const todayIncome = useMemo(
    () => diaryEntries.filter((e) => e?.date === todayStr && e?.type === "income").reduce((s, e) => s + Number(e?.amount || 0), 0),
    [diaryEntries, todayStr]
  );
  const todayExpense = useMemo(
    () => diaryEntries.filter((e) => e?.date === todayStr && e?.type === "expense").reduce((s, e) => s + Number(e?.amount || 0), 0),
    [diaryEntries, todayStr]
  );
  const todayCashIn = useMemo(
    () => diaryEntries.filter((e) => e?.date === todayStr && e?.type === "income" && e?.payMode === "cash").reduce((s, e) => s + Number(e?.amount || 0), 0),
    [diaryEntries, todayStr]
  );
  const todayOnlineIn = useMemo(
    () => diaryEntries.filter((e) => e?.date === todayStr && e?.type === "income" && e?.payMode === "online").reduce((s, e) => s + Number(e?.amount || 0), 0),
    [diaryEntries, todayStr]
  );

  const udharBalances = useMemo(() => {
    const map: Record<string, { name: string; phone: string; balance: number; lastDate: string }> = {};
    udharList.forEach((u) => {
      const rawName = String(u?.name || "").trim();
      const key = rawName.toLowerCase();
      if (!key) return;
      if (!map[key]) map[key] = { name: rawName, phone: String(u?.phone || ""), balance: 0, lastDate: String(u?.date || todayStr) };
      if (u?.phone) map[key].phone = String(u.phone);
      if (u?.date) map[key].lastDate = String(u.date);
      map[key].balance += u?.type === "given" ? Number(u?.amount || 0) : -Number(u?.amount || 0);
    });
    return Object.values(map).sort((a, b) => b.balance - a.balance);
  }, [udharList, todayStr]);

  const totalUdharPending = useMemo(
    () => udharBalances.filter((c) => c.balance > 0).reduce((s, c) => s + c.balance, 0),
    [udharBalances]
  );

  async function addHisobEntry() {
    if (!entryAmt || Number(entryAmt) <= 0) return;
    const item = {
      id: Date.now().toString(),
      type: entryType,
      payMode,
      title: entryTitle.trim() || (entryType === "income" ? "आजचा गल्ला / विक्री" : "माल खरेदी / खर्च"),
      amount: Number(entryAmt),
      date: entryDate || todayStr,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    const next = [item, ...diaryEntries];
    await updateShopSettings({ diaryEntries: next }, entryType === "income" ? "आवक नोंदवली ✅" : "माल/खर्च नोंदवला ✅");
    syncToGoogleSheet({ kind: "hisob", ...item });
    setEntryTitle("");
    setEntryAmt("");
  }

  async function addUdharEntry() {
    if (!custName.trim() || !udharAmt || Number(udharAmt) <= 0) return;
    const item = {
      id: Date.now().toString(),
      type: udharType,
      name: custName.trim(),
      phone: custPhone.trim(),
      amount: Number(udharAmt),
      note: udharNote.trim() || (udharType === "given" ? "उधार माल" : "उधार जमा"),
      date: todayStr,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    const next = [item, ...udharList];
    await updateShopSettings({ udharList: next }, udharType === "given" ? "उधार नोंदवले ✅" : "जमा नोंदवली ✅");
    syncToGoogleSheet({ kind: "udhar", ...item });
    setCustName("");
    setCustPhone("");
    setUdharAmt("");
    setUdharNote("");
  }

  function downloadCsv() {
    const nowMonth = todayStr.slice(0, 7);
    const nowYear = todayStr.slice(0, 4);
    const filterFn = (d: string) => {
      if (exportRange === "today") return d === todayStr;
      if (exportRange === "month") return String(d || "").startsWith(nowMonth);
      if (exportRange === "year") return String(d || "").startsWith(nowYear);
      return true;
    };
    const rows = [
      ["प्रकार", "तारीख", "वेळ", "तपशील / ग्राहक", "पेमेंट / मोबाईल", "रक्कम (₹)"],
      ...diaryEntries
        .filter((e) => filterFn(e?.date))
        .map((e) => [e.type === "income" ? "आवक" : "माल/खर्च", e.date, e.time || "", e.title, e.payMode || "", e.amount]),
      ...udharList
        .filter((u) => filterFn(u?.date))
        .map((u) => [u.type === "given" ? "उधार दिला" : "उधार जमा", u.date, u.time || "", `${u.name} (${u.note || ""})`, u.phone || "", u.amount]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${shop?.name || "Shop"}_Diary_${exportRange}_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("डेटा फोनवर सेव्ह झाला ✅");
  }

  if (!shop) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#070d1f] via-[#0b1736] to-[#0f291e] text-white flex items-center justify-center p-4">
        <div className="bg-slate-900/90 border border-lime-400/30 rounded-3xl p-6 max-w-sm w-full space-y-4 text-center shadow-2xl">
          <img src="/diary-logo.png" alt="TablePe Diary" className="w-24 h-24 mx-auto rounded-3xl object-cover shadow-lg ring-2 ring-lime-400/60" />
          <div>
            <h1 className="text-2xl font-black tracking-tight text-lime-300">TablePe Diary</h1>
            <p className="text-xs text-slate-300 mt-1">दुकानदारांसाठी रोजचा हिशोब, माल व उधार खाते</p>
          </div>
          {err && <p className="bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-bold p-2.5 rounded-xl">{err}</p>}
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loginWithPin()}
            placeholder="तुमचा दुकान PIN टाका"
            className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 text-center text-lg font-bold tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-lime-400"
          />
          <button
            disabled={loading}
            onClick={() => loginWithPin()}
            className="w-full bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-black py-3.5 rounded-2xl text-base shadow-lg active:scale-95 transition-transform disabled:opacity-60"
          >
            {loading ? "उघडत आहे..." : "डायरी उघडा →"}
          </button>
          {installPrompt && (
            <button
              onClick={async () => {
                installPrompt.prompt();
                await installPrompt.userChoice;
                setInstallPrompt(null);
              }}
              className="w-full bg-white/10 border border-lime-400/40 text-lime-200 font-bold py-2.5 rounded-xl text-xs"
            >
              📲 फोनवर अ‍ॅप इन्स्टॉल करा
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen pb-20 transition-colors ${pageCls}`}>
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-lime-300 border border-lime-400/50 text-xs font-black px-4 py-2.5 rounded-2xl shadow-xl">
          {toast}
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
          <div className={`rounded-3xl p-5 max-w-sm w-full border space-y-3.5 shadow-2xl ${cardCls}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-500/20 pb-2.5">
              <h2 className="font-black text-base">⚙️ डायरी व एडिटिंग सेटिंग्ज</h2>
              <button onClick={() => setShowSettings(false)} className="bg-gray-500/20 px-2.5 py-1 rounded-xl text-xs font-black">✕</button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className={`flex items-center justify-between p-3 rounded-2xl border ${subCardCls}`}>
                <div>
                  <div className="font-black">🌙 डार्क मोड (Dark Mode)</div>
                  <div className={`text-[10px] ${mutedCls}`}>रात्री व डोळ्यांना आरामदायी थीम</div>
                </div>
                <button
                  onClick={toggleDarkMode}
                  className={`px-3.5 py-1.5 rounded-xl font-black ${darkMode ? "bg-lime-400 text-slate-950" : "bg-slate-800 text-white"}`}
                >
                  {darkMode ? "ON ✅" : "OFF"}
                </button>
              </div>
              {[
                { key: "allowAddHisob", title: "✍️ नवीन हिशोब लिहा / जोडा", desc: "बंद केल्यास नवीन आवक/खर्च लिहिता येणार नाही" },
                { key: "allowAddUdhar", title: "🤝 नवीन उधार / जमा लिहा", desc: "बंद केल्यास उधार एंट्री लॉक राहील" },
                { key: "allowDelete", title: "🗑️ नोंदी डिलीट करणे (Delete)", desc: "बंद केल्यास चुकून कोणीही नोंद डिलीट करू शकणार नाही" },
                { key: "showOnlinePay", title: "📱 ऑनलाइन (UPI) पर्याय", desc: "हिशोब नोंदवताना Cash सोबत Online पर्याय दाखवा" },
                { key: "showWaReminder", title: "📲 WhatsApp उधारी रिमाइंडर", desc: "उधार यादीत ग्राहकांना रिमाइंडर मेसेज बटण दाखवा" },
              ].map((item) => {
                const isOn = cfg[item.key] !== false;
                return (
                  <div key={item.key} className={`flex items-center justify-between gap-2 p-3 rounded-2xl border ${subCardCls}`}>
                    <div className="min-w-0">
                      <div className="font-black truncate">{item.title}</div>
                      <div className={`text-[10px] ${mutedCls}`}>{item.desc}</div>
                    </div>
                    <button
                      onClick={() =>
                        updateShopSettings(
                          { diaryConfig: { ...cfg, [item.key]: !isOn } },
                          !isOn ? `${item.title} चालू केले ✅` : `${item.title} बंद केले 🔒`
                        )
                      }
                      className={`shrink-0 px-3.5 py-1.5 rounded-xl font-black ${isOn ? "bg-emerald-600 text-white" : "bg-red-500/80 text-white"}`}
                    >
                      {isOn ? "ON" : "OFF"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="bg-gradient-to-br from-[#070d1f] via-[#0d1f3a] to-[#123322] text-white p-4 shadow-xl">
        <div className="max-w-2xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img src="/diary-logo.png" alt="Diary" className="w-12 h-12 rounded-2xl object-cover ring-2 ring-lime-400/70 shrink-0" />
              <div className="min-w-0">
                <h1 className="font-black text-lg text-lime-300 truncate">{shop.name || "TablePe Diary"}</h1>
                <p className="text-[11px] text-slate-300">📒 TablePe Diary • {shop.owner_name || ""}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {installPrompt && (
                <button
                  onClick={async () => {
                    installPrompt.prompt();
                    await installPrompt.userChoice;
                    setInstallPrompt(null);
                  }}
                  className="bg-lime-400 text-slate-950 font-black px-3 py-1.5 rounded-xl text-xs"
                >
                  📲 Install
                </button>
              )}
              <button
                onClick={toggleDarkMode}
                title="Dark / Light Mode"
                className="bg-white/10 border border-white/20 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs"
              >
                {darkMode ? "☀️" : "🌙"}
              </button>
              <button
                onClick={() => setShowSettings(true)}
                title="सेटिंग्ज"
                className="bg-white/15 border border-lime-400/40 text-lime-200 font-bold px-2.5 py-1.5 rounded-xl text-xs"
              >
                ⚙️
              </button>
              <button
                onClick={() => {
                  setShop(null);
                  try { localStorage.removeItem("tablepe_diary_pin"); } catch {}
                }}
                className="bg-white/10 border border-white/20 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
              >
                🔒 लॉक
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
              <div className="text-[10px] text-slate-300">🟢 आजची आवक</div>
              <div className="text-base font-black text-lime-300">₹{todayIncome}</div>
              <div className="text-[10px] text-slate-300">💵 ₹{todayCashIn} • 📱 ₹{todayOnlineIn}</div>
            </div>
            <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
              <div className="text-[10px] text-slate-300">🔴 माल / खर्च</div>
              <div className="text-base font-black text-rose-300">₹{todayExpense}</div>
            </div>
            <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
              <div className="text-[10px] text-slate-300">💰 आजचा नफा</div>
              <div className={`text-base font-black ${todayIncome - todayExpense >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                ₹{todayIncome - todayExpense}
              </div>
            </div>
            <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
              <div className="text-[10px] text-slate-300">🤝 एकूण उधार बाकी</div>
              <div className="text-base font-black text-amber-300">₹{totalUdharPending}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-3 space-y-4">
        <div className={`grid grid-cols-3 gap-2 p-1.5 rounded-2xl shadow-sm border ${cardCls}`}>
          {[
            ["hisob", "📒 रोजचा हिशोब"],
            ["udhar", "🤝 उधार खाते"],
            ["backup", "📊 Google Sheet"],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setTab(k as DiaryTab)}
              className={`py-2.5 rounded-xl text-xs font-black transition ${
                tab === k ? "bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 shadow" : "opacity-80 hover:opacity-100"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {tab === "hisob" && (
          <div className="space-y-4">
            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-black text-sm">✍️ नवीन हिशोब नोंदवा</h2>
                {!allowAddHisob && <span className="text-[11px] font-bold text-amber-500">🔒 सेटिंग्जमधून बंद आहे</span>}
              </div>
              {allowAddHisob && (
                <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setEntryType("income")}
                  className={`py-2.5 rounded-xl text-xs font-black border ${entryType === "income" ? "bg-emerald-600 text-white border-emerald-600" : "bg-gray-50 text-gray-800"}`}
                >
                  🟢 आजचा गल्ला / आवक
                </button>
                <button
                  onClick={() => setEntryType("expense")}
                  className={`py-2.5 rounded-xl text-xs font-black border ${entryType === "expense" ? "bg-rose-600 text-white border-rose-600" : "bg-gray-50 text-gray-800"}`}
                >
                  🔴 माल आणला / खर्च
                </button>
              </div>
              {showOnlinePay && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPayMode("cash")}
                    className={`py-2 rounded-xl text-xs font-bold border ${payMode === "cash" ? "bg-amber-400 text-slate-950 border-amber-500" : subCardCls}`}
                  >
                    💵 रोख (Cash)
                  </button>
                  <button
                    onClick={() => setPayMode("online")}
                    className={`py-2 rounded-xl text-xs font-bold border ${payMode === "online" ? "bg-sky-600 text-white border-sky-600" : subCardCls}`}
                  >
                    📱 ऑनलाइन (UPI)
                  </button>
                </div>
              )}
              <div className="grid sm:grid-cols-3 gap-2">
                <input
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                  placeholder={entryType === "income" ? "तपशील (उदा. आजचा गल्ला)" : "माल तपशील (उदा. साखर 50kg)"}
                  className={`sm:col-span-2 border rounded-xl px-3 py-2.5 text-sm ${inputCls}`}
                />
                <input
                  type="number"
                  value={entryAmt}
                  onChange={(e) => setEntryAmt(e.target.value)}
                  placeholder="रक्कम (₹)"
                  className={`border rounded-xl px-3 py-2.5 text-sm font-bold ${inputCls}`}
                />
              </div>
              <div className="flex gap-2">
                <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className={`border rounded-xl px-3 py-2 text-xs ${inputCls}`} />
                <button onClick={addHisobEntry} className="flex-1 bg-lime-400 text-slate-950 font-black py-2.5 rounded-xl text-sm shadow">
                  + नोंद सेव्ह करा ✅
                </button>
              </div>
                </>
              )}
            </div>

            <div className={`rounded-3xl p-4 border shadow-sm space-y-2.5 ${cardCls}`}>
              <h3 className="font-black text-sm">📜 अलीकडील नोंदी ({diaryEntries.length})</h3>
              {diaryEntries.length === 0 ? (
                <p className={`text-xs ${mutedCls}`}>अजून एकही नोंद नाही.</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {diaryEntries.map((e, idx) => (
                    <div key={e?.id || idx} className="tp-card-opt flex items-center justify-between gap-2 border rounded-2xl p-3 bg-gray-50 text-xs">
                      <div className="min-w-0">
                        <div className="font-black truncate">
                          {e?.type === "income" ? "🟢" : "🔴"} {e?.title || "नोंद"}
                        </div>
                        <div className={`text-[11px] ${mutedCls}`}>
                          {e?.date || ""} • {e?.time || ""} • {e?.payMode === "online" ? "📱 Online" : "💵 Cash"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`font-black text-sm ${e?.type === "income" ? "text-emerald-700" : "text-rose-600"}`}>
                          {e?.type === "income" ? "+" : "-"}₹{e?.amount || 0}
                        </span>
                        {allowDelete && (
                          <button
                            onClick={() => updateShopSettings({ diaryEntries: diaryEntries.filter((x) => x?.id !== e?.id) }, "नोंद काढली")}
                            className="text-red-500 font-black px-1.5"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "udhar" && (
          <div className="space-y-4">
            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-black text-sm">🤝 उधार / जमा नोंदवा</h2>
                {!allowAddUdhar && <span className="text-[11px] font-bold text-amber-500">🔒 सेटिंग्जमधून बंद आहे</span>}
              </div>
              {allowAddUdhar && (
                <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setUdharType("given")}
                  className={`py-2.5 rounded-xl text-xs font-black border ${udharType === "given" ? "bg-rose-600 text-white border-rose-600" : "bg-gray-50 text-gray-900"}`}
                >
                  🔴 उधार दिला (बाकी)
                </button>
                <button
                  onClick={() => setUdharType("received")}
                  className={`py-2.5 rounded-xl text-xs font-black border ${udharType === "received" ? "bg-emerald-600 text-white border-emerald-600" : "bg-gray-50 text-gray-900"}`}
                >
                  🟢 पैसे जमा आले
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="ग्राहकाचे नाव *" className={`border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
                <input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="WhatsApp नंबर (ऐच्छिक)" className={`border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
                <input type="number" value={udharAmt} onChange={(e) => setUdharAmt(e.target.value)} placeholder="रक्कम (₹) *" className={`border rounded-xl px-3 py-2.5 text-sm font-bold ${inputCls}`} />
                <input value={udharNote} onChange={(e) => setUdharNote(e.target.value)} placeholder="माल / तपशील (ऐच्छिक)" className={`border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
              </div>
              <button onClick={addUdharEntry} className="w-full bg-lime-400 text-slate-950 font-black py-3 rounded-xl text-sm shadow">
                + उधार खात्यात सेव्ह करा ✅
              </button>
                </>
              )}
            </div>

            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-black text-sm">👥 ग्राहकनिहाय उधार यादी ({udharBalances.length})</h3>
                <input value={udharSearch} onChange={(e) => setUdharSearch(e.target.value)} placeholder="नाव शोधा..." className={`border rounded-xl px-2.5 py-1.5 text-xs w-36 ${inputCls}`} />
              </div>
              {udharBalances.length === 0 ? (
                <p className={`text-xs ${mutedCls}`}>अजून कोणाचीही उधारी नोंदवलेली नाही.</p>
              ) : (
                <div className="space-y-2">
                  {udharBalances
                    .filter((c) => !udharSearch.trim() || c.name.toLowerCase().includes(udharSearch.toLowerCase()))
                    .map((c) => (
                      <div key={c.name} className="tp-card-opt border rounded-2xl p-3 bg-gray-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-black text-sm">{c.name}</div>
                          <div className={`text-[11px] ${mutedCls}`}>{c.phone ? `📞 ${c.phone} • ` : ""}शेवटची नोंद: {c.lastDate}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`font-black text-sm px-2.5 py-1 rounded-xl ${c.balance > 0 ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                            {c.balance > 0 ? `बाकी ₹${c.balance}` : c.balance === 0 ? "चुकते ✅" : `जमा ₹${Math.abs(c.balance)}`}
                          </span>
                          {showWaReminder && c.balance > 0 && c.phone && (
                            <a
                              href={`https://wa.me/91${c.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`नमस्कार ${c.name}, ${shop.name} मधील तुमची ₹${c.balance} उधारी बाकी आहे. कृपया सोयीनुसार जमा करावी. धन्यवाद!`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-emerald-600 text-white font-bold px-2.5 py-1.5 rounded-xl"
                            >
                              📲 रिमाइंडर
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "backup" && (
          <div className="space-y-4">
            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <h2 className="font-black text-sm">📊 Google Sheet ऑटो-सिंक (महिना / वर्ष डेटा)</h2>
              <p className={`text-xs ${mutedCls}`}>
                तुमची Google Sheet Apps Script लिंक येथे पेस्ट करा — प्रत्येक नवीन आवक, माल खरेदी आणि उधार एंट्री आपोआप तुमच्या Google Sheet मध्ये सेव्ह होईल.
              </p>
              <div className="flex gap-2">
                <input
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/..."
                  className={`flex-1 border rounded-xl px-3 py-2 text-xs ${inputCls}`}
                />
                <button
                  onClick={() => updateShopSettings({ sheetWebhookUrl: sheetUrl.trim() }, "Google Sheet लिंक सेव्ह झाली ✅")}
                  className="bg-emerald-700 text-white font-black px-4 py-2 rounded-xl text-xs"
                >
                  सेव्ह करा
                </button>
              </div>
            </div>

            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <h2 className="font-black text-sm">📥 फोनवर डेटा डाऊनलोड करा (Excel / CSV)</h2>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  ["today", "आजचा"],
                  ["month", "हा महिना"],
                  ["year", "हे वर्ष"],
                  ["all", "सर्व डेटा"],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    onClick={() => setExportRange(k as any)}
                    className={`py-2 rounded-xl text-xs font-extrabold border ${exportRange === k ? "bg-slate-900 text-lime-300 border-slate-900" : "bg-gray-50 text-gray-900"}`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <button onClick={downloadCsv} className="w-full bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-black py-3 rounded-2xl text-sm shadow">
                📥 CSV / Excel फाईल डाऊनलोड करा
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TablePeDiaryPage() {
  return (
    <DiaryErrorBoundary>
      <TablePeDiaryInner />
    </DiaryErrorBoundary>
  );
}
