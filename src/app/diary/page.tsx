"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type DiaryTab = "hisob" | "udhar" | "backup";

export default function TablePeDiaryPage() {
  const [pin, setPin] = useState("");
  const [shop, setShop] = useState<any>(null);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [tab, setTab] = useState<DiaryTab>("hisob");
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  // Hisob (Daily Income & Stock/Expense)
  const todayStr = new Date().toLocaleDateString("en-CA");
  const [entryType, setEntryType] = useState<"income" | "expense">("income");
  const [payMode, setPayMode] = useState<"cash" | "online">("cash");
  const [entryTitle, setEntryTitle] = useState("");
  const [entryAmt, setEntryAmt] = useState("");
  const [entryDate, setEntryDate] = useState(todayStr);

  // Udhar (Credit Ledger)
  const [udharType, setUdharType] = useState<"given" | "received">("given");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [udharAmt, setUdharAmt] = useState("");
  const [udharNote, setUdharNote] = useState("");
  const [udharSearch, setUdharSearch] = useState("");

  // Google Sheet & Backup
  const [sheetUrl, setSheetUrl] = useState("");
  const [exportRange, setExportRange] = useState<"today" | "month" | "year" | "all">("month");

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
    try {
      const savedPin = localStorage.getItem("tablepe_diary_pin");
      if (savedPin) {
        setPin(savedPin);
        loginWithPin(savedPin);
      }
    } catch {}
  }, []);

  function syncShop(data: any) {
    latestSettingsRef.current = data.settings || {};
    setShop(data);
    setSheetUrl(data.settings?.sheetWebhookUrl || "");
    try {
      localStorage.setItem("tablepe_diary_pin", data.pin);
    } catch {}
  }

  async function loginWithPin(customPin?: string) {
    setErr("");
    const targetPin = (customPin || pin).trim();
    if (!targetPin) return;
    const { data } = await supabase.from("hotels").select("*").eq("pin", targetPin).maybeSingle();
    if (!data) {
      return setErr("चुकीचा PIN! कृपया तपासा.");
    }
    if (data.settings?.portalType !== "shop") {
      return setErr("हा हॉटेलचा PIN आहे! कृपया दुकानाचा PIN वापरा.");
    }
    if (!data.active_by_admin) {
      return setErr("तुमची सेवा बंद आहे (प्लॅन संपला). कृपया TablePe सपोर्टशी संपर्क साधा.");
    }
    syncShop(data);
  }

  useEffect(() => {
    if (!shop?.id) return;
    const ch = supabase
      .channel(`diary_${shop.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "hotels", filter: `id=eq.${shop.id}` }, (p) => {
        const next = p.new as any;
        if (!next || !next.id) {
          setShop(null);
          try { localStorage.removeItem("tablepe_diary_pin"); } catch {}
          setErr("हे दुकान खाते सिस्टममधून काढण्यात आले आहे ❌");
          return;
        }
        if (!next.active_by_admin) {
          setShop(null);
          setErr("तुमची सेवा तात्पुरती बंद करण्यात आली आहे. कृपया सपोर्टशी संपर्क साधा.");
          return;
        }
        latestSettingsRef.current = next.settings || {};
        setShop(next);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [shop?.id]);

  async function updateShopSettings(partial: Record<string, any>, msg?: string) {
    if (!shop) return;
    const sId = shop.id;
    const nextSettings = { ...(latestSettingsRef.current || shop.settings || {}), ...partial };
    latestSettingsRef.current = nextSettings;
    setShop((prev: any) => (prev ? { ...prev, settings: nextSettings } : prev));
    if (msg) showToast(msg);
    saveQueueRef.current = saveQueueRef.current.then(async () => {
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

  const diaryEntries: any[] = shop?.settings?.diaryEntries || [];
  const udharList: any[] = shop?.settings?.udharList || [];

  const todayIncome = useMemo(
    () => diaryEntries.filter((e) => e.date === todayStr && e.type === "income").reduce((s, e) => s + Number(e.amount || 0), 0),
    [diaryEntries, todayStr]
  );
  const todayExpense = useMemo(
    () => diaryEntries.filter((e) => e.date === todayStr && e.type === "expense").reduce((s, e) => s + Number(e.amount || 0), 0),
    [diaryEntries, todayStr]
  );
  const todayCashIn = useMemo(
    () => diaryEntries.filter((e) => e.date === todayStr && e.type === "income" && e.payMode === "cash").reduce((s, e) => s + Number(e.amount || 0), 0),
    [diaryEntries, todayStr]
  );
  const todayOnlineIn = useMemo(
    () => diaryEntries.filter((e) => e.date === todayStr && e.type === "income" && e.payMode === "online").reduce((s, e) => s + Number(e.amount || 0), 0),
    [diaryEntries, todayStr]
  );

  const udharBalances = useMemo(() => {
    const map: Record<string, { name: string; phone: string; balance: number; lastDate: string }> = {};
    udharList.forEach((u) => {
      const key = String(u.name || "").trim().toLowerCase();
      if (!key) return;
      if (!map[key]) map[key] = { name: u.name.trim(), phone: u.phone || "", balance: 0, lastDate: u.date };
      if (u.phone) map[key].phone = u.phone;
      map[key].lastDate = u.date;
      map[key].balance += u.type === "given" ? Number(u.amount || 0) : -Number(u.amount || 0);
    });
    return Object.values(map).sort((a, b) => b.balance - a.balance);
  }, [udharList]);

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
        .filter((e) => filterFn(e.date))
        .map((e) => [e.type === "income" ? "आवक" : "माल/खर्च", e.date, e.time || "", e.title, e.payMode || "", e.amount]),
      ...udharList
        .filter((u) => filterFn(u.date))
        .map((u) => [u.type === "given" ? "उधार दिला" : "उधार जमा", u.date, u.time || "", `${u.name} (${u.note || ""})`, u.phone || "", u.amount]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${shop.name}_Diary_${exportRange}_${todayStr}.csv`;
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
            placeholder="तुमचा दुकान PIN टाका"
            className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 text-center text-lg font-bold tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-lime-400"
          />
          <button
            onClick={() => loginWithPin()}
            className="w-full bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-black py-3.5 rounded-2xl text-base shadow-lg active:scale-95 transition-transform"
          >
            डायरी उघडा →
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
    <div className="min-h-screen bg-slate-100 text-gray-900 pb-20">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-lime-300 border border-lime-400/50 text-xs font-black px-4 py-2.5 rounded-2xl shadow-xl">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-br from-[#070d1f] via-[#0d1f3a] to-[#123322] text-white p-4 shadow-xl">
        <div className="max-w-2xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img src="/diary-logo.png" alt="Diary" className="w-12 h-12 rounded-2xl object-cover ring-2 ring-lime-400/70 shrink-0" />
              <div className="min-w-0">
                <h1 className="font-black text-lg text-lime-300 truncate">{shop.name}</h1>
                <p className="text-[11px] text-slate-300">📒 TablePe Diary • {shop.owner_name}</p>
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

      {/* Main Content */}
      <div className="max-w-2xl mx-auto p-3 space-y-4">
        <div className="grid grid-cols-3 gap-2 bg-white p-1.5 rounded-2xl shadow-sm border">
          {[
            ["hisob", "📒 रोजचा हिशोब"],
            ["udhar", "🤝 उधार खाते"],
            ["backup", "📊 Google Sheet"],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setTab(k as DiaryTab)}
              className={`py-2.5 rounded-xl text-xs font-black transition ${
                tab === k ? "bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 shadow" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {tab === "hisob" && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-4 border shadow-sm space-y-3">
              <h2 className="font-black text-sm">✍️ नवीन हिशोब नोंदवा</h2>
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
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setPayMode("cash")}
                  className={`py-2 rounded-xl text-xs font-bold border ${payMode === "cash" ? "bg-amber-400 text-slate-950 border-amber-500" : "bg-gray-50"}`}
                >
                  💵 रोख (Cash)
                </button>
                <button
                  onClick={() => setPayMode("online")}
                  className={`py-2 rounded-xl text-xs font-bold border ${payMode === "online" ? "bg-sky-600 text-white border-sky-600" : "bg-gray-50"}`}
                >
                  📱 ऑनलाइन (UPI)
                </button>
              </div>
              <div className="grid sm:grid-cols-3 gap-2">
                <input
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                  placeholder={entryType === "income" ? "तपशील (उदा. आजचा गल्ला)" : "माल तपशील (उदा. साखर 50kg)"}
                  className="sm:col-span-2 border rounded-xl px-3 py-2.5 text-sm bg-gray-50"
                />
                <input
                  type="number"
                  value={entryAmt}
                  onChange={(e) => setEntryAmt(e.target.value)}
                  placeholder="रक्कम (₹)"
                  className="border rounded-xl px-3 py-2.5 text-sm bg-gray-50 font-bold"
                />
              </div>
              <div className="flex gap-2">
                <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className="border rounded-xl px-3 py-2 text-xs bg-gray-50" />
                <button onClick={addHisobEntry} className="flex-1 bg-slate-900 text-lime-300 font-black py-2.5 rounded-xl text-sm shadow">
                  + नोंद सेव्ह करा ✅
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-4 border shadow-sm space-y-2.5">
              <h3 className="font-black text-sm">📜 अलीकडील नोंदी ({diaryEntries.length})</h3>
              {diaryEntries.length === 0 ? (
                <p className="text-xs text-gray-500">अजून एकही नोंद नाही.</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {diaryEntries.map((e) => (
                    <div key={e.id} className="tp-card-opt flex items-center justify-between gap-2 border rounded-2xl p-3 bg-gray-50 text-xs">
                      <div className="min-w-0">
                        <div className="font-black text-gray-900 truncate">
                          {e.type === "income" ? "🟢" : "🔴"} {e.title}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          {e.date} • {e.time} • {e.payMode === "online" ? "📱 Online" : "💵 Cash"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`font-black text-sm ${e.type === "income" ? "text-emerald-700" : "text-rose-600"}`}>
                          {e.type === "income" ? "+" : "-"}₹{e.amount}
                        </span>
                        <button
                          onClick={() => updateShopSettings({ diaryEntries: diaryEntries.filter((x) => x.id !== e.id) }, "नोंद काढली")}
                          className="text-red-500 font-black px-1.5"
                        >
                          ✕
                        </button>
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
            <div className="bg-white rounded-3xl p-4 border shadow-sm space-y-3">
              <h2 className="font-black text-sm">🤝 उधार / जमा नोंदवा</h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setUdharType("given")}
                  className={`py-2.5 rounded-xl text-xs font-black border ${udharType === "given" ? "bg-rose-600 text-white border-rose-600" : "bg-gray-50"}`}
                >
                  🔴 उधार दिला (बाकी)
                </button>
                <button
                  onClick={() => setUdharType("received")}
                  className={`py-2.5 rounded-xl text-xs font-black border ${udharType === "received" ? "bg-emerald-600 text-white border-emerald-600" : "bg-gray-50"}`}
                >
                  🟢 पैसे जमा आले
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="ग्राहकाचे नाव *" className="border rounded-xl px-3 py-2.5 text-sm bg-gray-50" />
                <input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="WhatsApp नंबर (ऐच्छिक)" className="border rounded-xl px-3 py-2.5 text-sm bg-gray-50" />
                <input type="number" value={udharAmt} onChange={(e) => setUdharAmt(e.target.value)} placeholder="रक्कम (₹) *" className="border rounded-xl px-3 py-2.5 text-sm bg-gray-50 font-bold" />
                <input value={udharNote} onChange={(e) => setUdharNote(e.target.value)} placeholder="माल / तपशील (ऐच्छिक)" className="border rounded-xl px-3 py-2.5 text-sm bg-gray-50" />
              </div>
              <button onClick={addUdharEntry} className="w-full bg-slate-900 text-lime-300 font-black py-3 rounded-xl text-sm shadow">
                + उधार खात्यात सेव्ह करा ✅
              </button>
            </div>

            <div className="bg-white rounded-3xl p-4 border shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-black text-sm">👥 ग्राहकनिहाय उधार यादी ({udharBalances.length})</h3>
                <input value={udharSearch} onChange={(e) => setUdharSearch(e.target.value)} placeholder="नाव शोधा..." className="border rounded-xl px-2.5 py-1.5 text-xs bg-gray-50 w-36" />
              </div>
              {udharBalances.length === 0 ? (
                <p className="text-xs text-gray-500">अजून कोणाचीही उधारी नोंदवलेली नाही.</p>
              ) : (
                <div className="space-y-2">
                  {udharBalances
                    .filter((c) => !udharSearch.trim() || c.name.toLowerCase().includes(udharSearch.toLowerCase()))
                    .map((c) => (
                      <div key={c.name} className="border rounded-2xl p-3 bg-gray-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-black text-sm text-gray-900">{c.name}</div>
                          <div className="text-[11px] text-gray-500">{c.phone ? `📞 ${c.phone} • ` : ""}शेवटची नोंद: {c.lastDate}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`font-black text-sm px-2.5 py-1 rounded-xl ${c.balance > 0 ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                            {c.balance > 0 ? `बाकी ₹${c.balance}` : c.balance === 0 ? "चुकते ✅" : `जमा ₹${Math.abs(c.balance)}`}
                          </span>
                          {c.balance > 0 && c.phone && (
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
            <div className="bg-white rounded-3xl p-4 border shadow-sm space-y-3">
              <h2 className="font-black text-sm">📊 Google Sheet ऑटो-सिंक (महिना / वर्ष डेटा)</h2>
              <p className="text-xs text-gray-600">
                तुमची Google Sheet Apps Script लिंक येथे पेस्ट करा — प्रत्येक नवीन आवक, माल खरेदी आणि उधार एंट्री आपोआप तुमच्या Google Sheet मध्ये सेव्ह होईल.
              </p>
              <div className="flex gap-2">
                <input
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/..."
                  className="flex-1 border rounded-xl px-3 py-2 text-xs bg-gray-50"
                />
                <button
                  onClick={() => updateShopSettings({ sheetWebhookUrl: sheetUrl.trim() }, "Google Sheet लिंक सेव्ह झाली ✅")}
                  className="bg-emerald-700 text-white font-black px-4 py-2 rounded-xl text-xs"
                >
                  सेव्ह करा
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-4 border shadow-sm space-y-3">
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
                    className={`py-2 rounded-xl text-xs font-extrabold border ${exportRange === k ? "bg-slate-900 text-lime-300 border-slate-900" : "bg-gray-50"}`}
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
