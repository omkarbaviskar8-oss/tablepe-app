"use client";

import CountUp from "@/components/CountUp";
import SmartDiaryCalci from "@/components/SmartDiaryCalci";
import { APP_VERSION } from "@/lib/version";
import RiftSplash from "@/components/RiftSplash";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type DiaryTab = "hisob" | "udhar" | "supplier" | "staff" | "backup" | "premium";

const DIARY_PREMIUM_CATALOG = [
  {
    key: "autoGsheet",
    icon: "📊",
    title: "स्वयंचलित Google Sheet सिंक",
    desc: "प्रत्येक नवीन हिशोब, उधार आणि सप्लायर नोंद आपोआप तुमच्या Google Sheet वर सेव्ह होते.",
  },
  {
    key: "caPdf",
    icon: "📄",
    title: "CA-Ready मंथली PDF व Excel रिपोर्ट",
    desc: "महिन्याचे एकूण आवक, खर्च, निव्वळ नफा आणि बाकी उधारीचे CA साठी तयार PDF व CSV स्टेटमेंट काढा.",
  },
  {
    key: "upiReminder",
    icon: "📲",
    title: "उधार रिमाइंडरमध्ये थेट UPI लिंक व QR",
    desc: "ग्राहकाला WhatsApp वर उधारीची आठवण पाठवताना तुमचा UPI पेमेंट लिंक आणि थेट QR कोड पाठवा.",
  },
  {
    key: "nightReport",
    icon: "🌙",
    title: "रात्रीचा WhatsApp डेली रिपोर्ट",
    desc: "दिवसभराची आवक, खर्च, गल्ला व उधारीचा संपूर्ण सारांश एका टॅपवर WhatsApp वर पाठवा.",
  },
];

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
              onClick={() => window.location.reload()}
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
  const [pinGateAction, setPinGateAction] = useState<{ label: string; onPass: () => void } | null>(null);
  const [gatePinInput, setGatePinInput] = useState("");
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  // Live Calculator Modal
  const [showCalc, setShowCalc] = useState(false);
  const [calcExpr, setCalcExpr] = useState("0");

  // Note Counter (Galla) Modal
  const [showGalla, setShowGalla] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({
    "500": "",
    "200": "",
    "100": "",
    "50": "",
    "20": "",
    "10": "",
    "5": "",
    "1": "",
  });

  // Voice Entry
  const [voiceLang, setVoiceLang] = useState<"mr-IN" | "hi-IN" | "en-IN">("mr-IN");
  const [listening, setListening] = useState(false);

  // Hisob (Daily Income & Stock/Expense) + Search & Date Filter (#4)
  const todayStr = useMemo(() => new Date().toLocaleDateString("en-CA"), []);
  const [entryType, setEntryType] = useState<"income" | "expense">("income");
  const [payMode, setPayMode] = useState<"cash" | "online">("cash");
  const [entryTitle, setEntryTitle] = useState("");
  const [entryAmt, setEntryAmt] = useState("");
  const [entryDate, setEntryDate] = useState(todayStr);
  const [hisobSearch, setHisobSearch] = useState("");
  const [hisobDateFilter, setHisobDateFilter] = useState("");

  // Udhar (Credit Ledger) + Bill Photo (#6)
  const [udharType, setUdharType] = useState<"given" | "received">("given");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [udharAmt, setUdharAmt] = useState("");
  const [udharNote, setUdharNote] = useState("");
  const [udharPhoto, setUdharPhoto] = useState("");
  const [viewPhoto, setViewPhoto] = useState<string | null>(null);
  const [udharSearch, setUdharSearch] = useState("");
  const [limitWarn, setLimitWarn] = useState<{ name: string; current: number; added: number; nextTotal: number } | null>(null);
  const [showCashTally, setShowCashTally] = useState(false);
  const [tallyOpening, setTallyOpening] = useState("");
  const [note500, setNote500] = useState("");
  const [note200, setNote200] = useState("");
  const [note100, setNote100] = useState("");
  const [note50, setNote50] = useState("");
  const [note20, setNote20] = useState("");
  const [note10, setNote10] = useState("");
  const [noteCoins, setNoteCoins] = useState("");

  // Supplier / Wholesaler Ledger (#1)
  const [supType, setSupType] = useState<"bill" | "paid">("bill");
  const [supName, setSupName] = useState("");
  const [supAmt, setSupAmt] = useState("");
  const [supNote, setSupNote] = useState("");

  // Staff Attendance & Salary (#13 Optional)
  const [staffName, setStaffName] = useState("");
  const [staffSalary, setStaffSalary] = useState("");
  const [staffAdvAmt, setStaffAdvAmt] = useState<Record<string, string>>({});

  // Google Sheet, Backup & Premium
  const [sheetUrl, setSheetUrl] = useState("");
  const [exportRange, setExportRange] = useState<"today" | "month" | "year" | "all">("month");
  const [limitInput, setLimitInput] = useState("2000");
  const [sweepKey, setSweepKey] = useState(0);
  const [premSplashKey, setPremSplashKey] = useState(0);
  const [shopUpiId, setShopUpiId] = useState("");
  const [shopUpiName, setShopUpiName] = useState("");
  const [caMonth, setCaMonth] = useState(() => new Date().toLocaleDateString("en-CA").slice(0, 7));
  const [qrCustomer, setQrCustomer] = useState<{ name: string; balance: number } | null>(null);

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

  // Only load Dark Mode preference on mount — NEVER auto-login without PIN!
  useEffect(() => {
    try {
      if (localStorage.getItem("tablepe_diary_dark") === "1") setDarkMode(true);
      localStorage.removeItem("tablepe_diary_pin");
    } catch {}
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

  function syncShop(data: any) {
    const safeSettings = data?.settings && typeof data.settings === "object" ? data.settings : {};
    latestSettingsRef.current = safeSettings;
    setShop({ ...data, settings: safeSettings });
    setSheetUrl(safeSettings.sheetWebhookUrl || "");
    setLimitInput(String(safeSettings.diaryConfig?.udharLimit ?? 2000));
    const savedTally = safeSettings.cashTally?.[todayStr];
    if (savedTally) {
      setTallyOpening(String(savedTally.opening ?? ""));
      setNote500(String(savedTally.n500 ?? ""));
      setNote200(String(savedTally.n200 ?? ""));
      setNote100(String(savedTally.n100 ?? ""));
      setNote50(String(savedTally.n50 ?? ""));
      setNote20(String(savedTally.n20 ?? ""));
      setNote10(String(savedTally.n10 ?? ""));
      setNoteCoins(String(savedTally.coins ?? ""));
    }
    setShopUpiId(safeSettings.shopUpiId || "");
    setShopUpiName(safeSettings.shopUpiName || data?.name || "");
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
      setPin("");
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

  const isPremUnlocked = (k: string) =>
    Boolean(shop?.settings?.premiumEnabled && (shop?.settings?.premiumUnlocked?.[k] ?? true));
  const isPremReady = (k: string) =>
    Boolean(isPremUnlocked(k) && (shop?.settings?.premiumActive?.[k] ?? true));

  async function togglePremiumFeature(key: string, title: string) {
    const base = latestSettingsRef.current || shop?.settings || {};
    const currentlyActive = Boolean(base.premiumActive?.[key] ?? true);
    await updateShopSettings(
      { premiumActive: { ...(base.premiumActive || {}), [key]: !currentlyActive } },
      `${title}: ${!currentlyActive ? "ON ✅" : "OFF"}`
    );
  }

  async function syncToGoogleSheet(payload: Record<string, any>, force = false) {
    if (!force && !isPremReady("autoGsheet")) return;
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
  const supplierList: any[] = Array.isArray(shop?.settings?.supplierList) ? shop.settings.supplierList : [];
  const staffList: any[] = Array.isArray(shop?.settings?.staffList) ? shop.settings.staffList : [];

  const cfg = shop?.settings?.diaryConfig || {};
  const allowAddHisob = cfg.allowAddHisob !== false;
  const allowAddUdhar = cfg.allowAddUdhar !== false;
  const allowDelete = cfg.allowDelete !== false;
  const showOnlinePay = cfg.showOnlinePay !== false;
  const showWaReminder = cfg.showWaReminder !== false;
  const showPdfExport = cfg.showPdfExport !== false;
  const showStaffTab = Boolean(cfg.showStaffTab);
  const pinLockSettings = Boolean(cfg.pinLockSettings);
  const udharLimit = Number(cfg.udharLimit ?? 2000);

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

  function runProtected(label: string, fn: () => void) {
    if (!pinLockSettings) return fn();
    setGatePinInput("");
    setPinGateAction({ label, onPass: fn });
  }

  // Calculations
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
    const map: Record<string, { name: string; phone: string; balance: number; lastDate: string; oldestDate: string; daysPending: number; lastPhoto: string }> = {};
    const todayMs = new Date(todayStr + "T00:00:00").getTime();
    udharList.forEach((u) => {
      const rawName = String(u?.name || "").trim();
      const key = rawName.toLowerCase();
      if (!key) return;
      const dStr = String(u?.date || todayStr);
      if (!map[key]) map[key] = { name: rawName, phone: String(u?.phone || ""), balance: 0, lastDate: dStr, oldestDate: dStr, daysPending: 0, lastPhoto: "" };
      if (u?.phone) map[key].phone = String(u.phone);
      if (u?.date && dStr > map[key].lastDate) map[key].lastDate = dStr;
      if (u?.type === "given" && dStr < map[key].oldestDate) map[key].oldestDate = dStr;
      if (u?.photo) map[key].lastPhoto = String(u.photo);
      map[key].balance += u?.type === "given" ? Number(u?.amount || 0) : -Number(u?.amount || 0);
    });
    return Object.values(map).map((c) => {
      const oldMs = new Date((c.oldestDate || todayStr) + "T00:00:00").getTime();
      const days = c.balance > 0 ? Math.max(0, Math.floor((todayMs - oldMs) / 86400000)) : 0;
      return { ...c, daysPending: days };
    }).sort((a, b) => b.balance - a.balance);
  }, [udharList, todayStr]);

  const totalUdharPending = useMemo(
    () => udharBalances.filter((c) => c.balance > 0).reduce((s, c) => s + c.balance, 0),
    [udharBalances]
  );

  const supplierBalances = useMemo(() => {
    const map: Record<string, { name: string; balance: number; lastDate: string }> = {};
    supplierList.forEach((s) => {
      const rawName = String(s?.name || "").trim();
      const key = rawName.toLowerCase();
      if (!key) return;
      if (!map[key]) map[key] = { name: rawName, balance: 0, lastDate: String(s?.date || todayStr) };
      if (s?.date) map[key].lastDate = String(s.date);
      map[key].balance += s?.type === "bill" ? Number(s?.amount || 0) : -Number(s?.amount || 0);
    });
    return Object.values(map).sort((a, b) => b.balance - a.balance);
  }, [supplierList, todayStr]);

  // 7-day chart data (#3)
  const weeklyChart = useMemo(() => {
    const days: { date: string; label: string; income: number; expense: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toLocaleDateString("en-CA");
      const inc = diaryEntries.filter((e) => e?.date === ds && e?.type === "income").reduce((s, e) => s + Number(e?.amount || 0), 0);
      const exp = diaryEntries.filter((e) => e?.date === ds && e?.type === "expense").reduce((s, e) => s + Number(e?.amount || 0), 0);
      days.push({ date: ds, label: ds.slice(5), income: inc, expense: exp });
    }
    const maxVal = Math.max(100, ...days.map((d) => Math.max(d.income, d.expense)));
    return { days, maxVal };
  }, [diaryEntries]);

  // Filtered Hisob (#4)
  const filteredHisob = useMemo(() => {
    return diaryEntries.filter((e) => {
      if (hisobDateFilter && e?.date !== hisobDateFilter) return false;
      if (hisobSearch.trim()) {
        const q = hisobSearch.toLowerCase();
        if (!String(e?.title || "").toLowerCase().includes(q) && !String(e?.amount || "").includes(q)) return false;
      }
      return true;
    });
  }, [diaryEntries, hisobSearch, hisobDateFilter]);

  // Sharp Multi-Language Voice Input (#5)
  function startVoiceEntry(target: "hisob" | "udhar" | "search") {
    if (typeof window === "undefined") return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      showToast("या ब्राउझरमध्ये व्हॉईस सपोर्ट नाही");
      return;
    }
    try {
      const rec = new SR();
      rec.lang = voiceLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      rec.onresult = (e: any) => {
        const raw = String(e.results?.[0]?.[0]?.transcript || "").trim();
        setListening(false);
        if (!raw) return;
        if (target === "search") {
          setHisobSearch(raw);
          return;
        }
        const numMatch = raw.match(/(\d+(?:\.\d+)?)/);
        const amt = numMatch ? numMatch[1] : "";
        const cleanTitle = raw.replace(/(\d+(?:\.\d+)?)/g, "").replace(/\s*(रुपये|rupees|rs)\s*/gi, " ").trim();
        if (target === "hisob") {
          if (cleanTitle) setEntryTitle(cleanTitle);
          if (amt) setEntryAmt(amt);
        } else {
          if (cleanTitle) setCustName(cleanTitle);
          if (amt) setUdharAmt(amt);
        }
        showToast(`🎙️ ऐकले: "${raw}"`);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  }

  // Compress & attach Udhar Bill Photo (#6)
  function handleBillPhoto(file: File) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxW = 540;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setUdharPhoto(canvas.toDataURL("image/jpeg", 0.65));
        showToast("📸 बिलाचा फोटो जोडला ✅");
      };
      img.src = String(ev.target?.result || "");
    };
    reader.readAsDataURL(file);
  }

  // Live Calculator eval
  function pressCalc(val: string) {
    if (val === "C") return setCalcExpr("0");
    if (val === "⌫") return setCalcExpr((p) => (p.length <= 1 ? "0" : p.slice(0, -1)));
    if (val === "=") {
      try {
        const sanitized = calcExpr.replace(/×/g, "*").replace(/÷/g, "/").replace(/[^0-9+\-*/.%()]/g, "");
        const res = Function(`"use strict"; return (${sanitized})`)();
        if (typeof res === "number" && Number.isFinite(res)) {
          setCalcExpr(String(Math.round(res * 100) / 100));
        }
      } catch {
        setCalcExpr("Error");
      }
      return;
    }
    setCalcExpr((p) => (p === "0" || p === "Error" ? val : p + val));
  }

  const gallaTotal = useMemo(
    () =>
      Object.entries(notes).reduce((s, [denom, cnt]) => s + Number(denom) * Number(cnt || 0), 0),
    [notes]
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

  async function addUdharEntry(forceSave = false) {
    if (!custName.trim() || !udharAmt || Number(udharAmt) <= 0) return;
    const amtNum = Number(udharAmt);
    if (!forceSave && udharType === "given" && udharLimit > 0) {
      const existing = udharBalances.find((c) => c.name.toLowerCase() === custName.trim().toLowerCase());
      const curBal = existing ? Math.max(0, existing.balance) : 0;
      if (curBal + amtNum > udharLimit) {
        setLimitWarn({ name: custName.trim(), current: curBal, added: amtNum, nextTotal: curBal + amtNum });
        return;
      }
    }
    setLimitWarn(null);
    const item = {
      id: Date.now().toString(),
      type: udharType,
      name: custName.trim(),
      phone: custPhone.trim(),
      amount: Number(udharAmt),
      note: udharNote.trim() || (udharType === "given" ? "उधार माल" : "उधार जमा"),
      photo: udharPhoto || "",
      date: todayStr,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    const next = [item, ...udharList];
    await updateShopSettings({ udharList: next }, udharType === "given" ? "उधार नोंदवले ✅" : "जमा नोंदवली ✅");
    syncToGoogleSheet({ kind: "udhar", ...item, photo: item.photo ? "[Photo Attached]" : "" });
    setCustName("");
    setCustPhone("");
    setUdharAmt("");
    setUdharNote("");
    setUdharPhoto("");
  }

  async function addSupplierEntry() {
    if (!supName.trim() || !supAmt || Number(supAmt) <= 0) return;
    const item = {
      id: Date.now().toString(),
      type: supType,
      name: supName.trim(),
      amount: Number(supAmt),
      note: supNote.trim() || (supType === "bill" ? "होलसेल माल घेतला" : "होलसेलरला पैसे दिले"),
      date: todayStr,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    await updateShopSettings({ supplierList: [item, ...supplierList] }, "सप्लायर नोंद सेव्ह झाली ✅");
    syncToGoogleSheet({ kind: "supplier", ...item });
    setSupName("");
    setSupAmt("");
    setSupNote("");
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

  const nightReportText = [
    `📒 *${shop?.name || "TablePe Diary"} — दिवसाचा हिशोब (${todayStr})*`,
    `🟢 आजची आवक: ₹${todayIncome} (💵 Cash: ₹${todayCashIn} | 📱 Online: ₹${todayOnlineIn})`,
    `🔴 माल खरेदी / खर्च: ₹${todayExpense}`,
    `💰 *आजचा निव्वळ नफा: ₹${todayIncome - todayExpense}*`,
    `🤝 एकूण येणे उधार बाकी: ₹${totalUdharPending}`,
  ].join("\n");

  function buildUpiUrl(amount: number, note: string) {
    const pa = (shop?.settings?.shopUpiId || shopUpiId || "").trim();
    const pn = (shop?.settings?.shopUpiName || shopUpiName || shop?.name || "Shop").trim();
    if (!pa) return "";
    return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
  }

  const caMonthStats = useMemo(() => {
    const mEntries = diaryEntries.filter((e) => String(e?.date || "").startsWith(caMonth));
    const inc = mEntries.filter((e) => e.type === "income").reduce((s, e) => s + Number(e.amount || 0), 0);
    const exp = mEntries.filter((e) => e.type === "expense").reduce((s, e) => s + Number(e.amount || 0), 0);
    const cashIn = mEntries.filter((e) => e.type === "income" && e.payMode === "cash").reduce((s, e) => s + Number(e.amount || 0), 0);
    const onlineIn = mEntries.filter((e) => e.type === "income" && e.payMode === "online").reduce((s, e) => s + Number(e.amount || 0), 0);
    return { entries: mEntries, inc, exp, profit: inc - exp, cashIn, onlineIn };
  }, [diaryEntries, caMonth]);

  function downloadCaMonthCsv() {
    const rows = [
      ["CA Monthly Statement", shop?.name || "TablePe Diary", caMonth],
      ["Total Income (₹)", caMonthStats.inc, "Cash (₹)", caMonthStats.cashIn, "Online (₹)", caMonthStats.onlineIn],
      ["Total Expense (₹)", caMonthStats.exp, "Net Profit (₹)", caMonthStats.profit, "Pending Udhar (₹)", totalUdharPending],
      [],
      ["Date", "Time", "Type", "Mode", "Particulars", "Amount (₹)"],
      ...caMonthStats.entries.map((e) => [
        e.date,
        e.time || "",
        e.type === "income" ? "Income" : "Expense",
        e.payMode || "",
        e.title || "",
        e.amount,
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${shop?.name || "Shop"}_CA_Statement_${caMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("CA Excel (CSV) डाऊनलोड झाले ✅");
  }

  function printCaStatement() {
    const w = window.open("", "_blank");
    if (!w) {
      window.print();
      return;
    }
    const rowsHtml = caMonthStats.entries
      .map(
        (e) =>
          `<tr><td>${e.date}</td><td>${e.type === "income" ? "आवक (Income)" : "खर्च (Expense)"}</td><td>${e.payMode || "-"}</td><td>${e.title || "-"}</td><td style="text-align:right;font-weight:700">₹${e.amount}</td></tr>`
      )
      .join("");
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${shop?.name} - CA Statement ${caMonth}</title>
      <style>body{font-family:system-ui,sans-serif;padding:24px;color:#111}h1{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px}th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}th{background:#f3f4f6}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}.box{border:1px solid #ccc;padding:10px;border-radius:8px}</style>
      </head><body>
      <h1>📒 ${shop?.name || "TablePe Diary"} — CA Monthly Statement</h1>
      <p style="font-size:12px;color:#555">मालक: ${shop?.owner_name || ""} • महिना: <b>${caMonth}</b> • तयार दिनांक: ${todayStr}</p>
      <div class="grid">
        <div class="box"><div style="font-size:11px;color:#555">एकूण आवक</div><div style="font-size:18px;font-weight:800;color:#059669">₹${caMonthStats.inc}</div></div>
        <div class="box"><div style="font-size:11px;color:#555">एकूण खर्च / माल</div><div style="font-size:18px;font-weight:800;color:#dc2626">₹${caMonthStats.exp}</div></div>
        <div class="box"><div style="font-size:11px;color:#555">निव्वळ नफा</div><div style="font-size:18px;font-weight:800">₹${caMonthStats.profit}</div></div>
        <div class="box"><div style="font-size:11px;color:#555">बाकी उधार</div><div style="font-size:18px;font-weight:800;color:#d97706">₹${totalUdharPending}</div></div>
      </div>
      <table><thead><tr><th>तारीख</th><th>प्रकार</th><th>मोड</th><th>तपशील</th><th style="text-align:right">रक्कम</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="5" style="text-align:center">या महिन्यात नोंदी नाहीत</td></tr>'}</tbody></table>
      <script>window.onload=function(){window.print();}</script></body></html>`);
    w.document.close();
  }

  const isPremiumTab = tab === "premium";

  if (!shop) {
    return (
      <>
      <RiftSplash variant="diary" title="Diary" />
      <div className="min-h-screen bg-gradient-to-br from-[#070d1f] via-[#0b1736] to-[#0f291e] text-white flex items-center justify-center p-4">
        <div className="bg-slate-900/90 border border-lime-400/30 rounded-3xl p-6 max-w-sm w-full space-y-4 text-center shadow-2xl">
          <img src="/diary-logo.png" alt="TablePe Diary" className="w-24 h-24 mx-auto rounded-3xl object-cover shadow-lg ring-2 ring-lime-400/60" />
          <div>
            <h1 className="text-2xl font-black tracking-tight text-lime-300">TablePe Diary <span className="text-[10px] font-bold align-middle px-2 py-0.5 rounded-full bg-lime-400/15 border border-lime-400/40 text-lime-200">{APP_VERSION}</span></h1>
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
            key={err ? `derr-${err}` : "dok"} className={`${err ? "tp-pin-shake border-red-500" : "border-slate-700"} w-full bg-slate-800 border rounded-2xl px-4 py-3 text-center text-lg font-bold tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-lime-400`}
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
      </>
    );
  }

  return (
    <div className={`min-h-screen pb-24 transition-colors duration-500 ${isPremiumTab ? "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-950 via-slate-950 to-black text-amber-50" : pageCls}`}>
      {isPremiumTab && <div key={sweepKey} className="tp-golden-sweep" />}
      {qrCustomer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setQrCustomer(null)}>
          <div className={`rounded-3xl p-5 max-w-xs w-full border space-y-3 text-center shadow-2xl ${cardCls}`} onClick={(e) => e.stopPropagation()}>
            <h3 className="font-black text-base">📱 {qrCustomer.name} — UPI QR</h3>
            <p className="text-xs font-extrabold text-amber-500">बाकी रक्कम: ₹{qrCustomer.balance}</p>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(buildUpiUrl(qrCustomer.balance, `${shop.name} Udhar`))}`}
              alt="UPI QR"
              className="w-48 h-48 mx-auto rounded-2xl border bg-white p-2"
            />
            <p className={`text-[11px] ${mutedCls}`}>UPI ID: {shopUpiId}</p>
            <button onClick={() => setQrCustomer(null)} className="w-full py-2.5 rounded-xl font-black text-xs bg-lime-400 text-slate-950">बंद करा</button>
          </div>
        </div>
      )}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-lime-300 border border-lime-400/50 text-xs font-black px-4 py-2.5 rounded-2xl shadow-xl">
          {toast}
        </div>
      )}

      {/* PIN Gate Modal (#15) */}
      {pinGateAction && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPinGateAction(null)}>
          <div className={`rounded-3xl p-5 max-w-xs w-full border space-y-3 text-center shadow-2xl ${cardCls}`} onClick={(e) => e.stopPropagation()}>
            <h3 className="font-black text-base">🔐 सुरक्षा PIN टाका</h3>
            <p className={`text-xs ${mutedCls}`}>{pinGateAction.label}</p>
            <input
              type="password"
              inputMode="numeric"
              value={gatePinInput}
              onChange={(e) => setGatePinInput(e.target.value)}
              placeholder="दुकान PIN..."
              className={`w-full border rounded-xl px-3 py-2.5 text-center text-base font-bold tracking-widest ${inputCls}`}
            />
            <div className="flex gap-2">
              <button onClick={() => setPinGateAction(null)} className="flex-1 py-2.5 rounded-xl bg-gray-500/20 text-xs font-bold">रद्द</button>
              <button
                onClick={() => {
                  if (gatePinInput.trim() === String(shop.pin)) {
                    const act = pinGateAction.onPass;
                    setPinGateAction(null);
                    act();
                  } else {
                    showToast("चुकीचा PIN ❌");
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-lime-400 text-slate-950 text-xs font-black"
              >
                उघडा ✅
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Big Screen Calculator Modal */}
      {showCalc && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowCalc(false)}>
          <div className={`rounded-3xl p-4 max-w-xs w-full border space-y-3 shadow-2xl ${cardCls}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-black text-sm">🧮 झटपट कॅल्क्युलेटर</h3>
              <button onClick={() => setShowCalc(false)} className="bg-gray-500/20 px-2.5 py-1 rounded-xl text-xs font-black">✕</button>
            </div>
            <div className="bg-slate-950 text-lime-300 rounded-2xl p-4 text-right font-mono text-2xl font-black overflow-x-auto border border-lime-400/30">
              {calcExpr}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {["C", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "-", "1", "2", "3", "+", "0", "00", ".", "="].map((btn) => (
                <button
                  key={btn}
                  onClick={() => pressCalc(btn)}
                  className={`py-3.5 rounded-2xl font-black text-base active:scale-95 transition-transform ${
                    btn === "="
                      ? "bg-lime-400 text-slate-950"
                      : ["C", "⌫"].includes(btn)
                      ? "bg-rose-500/20 text-rose-500"
                      : ["+", "-", "×", "÷", "%"].includes(btn)
                      ? "bg-indigo-500/20 text-indigo-400"
                      : subCardCls
                  }`}
                >
                  {btn}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const num = parseFloat(calcExpr);
                  if (!isNaN(num) && num > 0) setEntryAmt(String(num));
                  setTab("hisob");
                  setShowCalc(false);
                  showToast("रक्कम हिशोबमध्ये भरली ✅");
                }}
                className="bg-emerald-600 text-white font-black py-2.5 rounded-xl text-xs"
              >
                📒 हिशोबमध्ये भरा
              </button>
              <button
                onClick={() => {
                  const num = parseFloat(calcExpr);
                  if (!isNaN(num) && num > 0) setUdharAmt(String(num));
                  setTab("udhar");
                  setShowCalc(false);
                  showToast("रक्कम उधारमध्ये भरली ✅");
                }}
                className="bg-amber-400 text-slate-950 font-black py-2.5 rounded-xl text-xs"
              >
                🤝 उधारमध्ये भरा
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Note Counter (Galla) Modal (#2) */}
      {showGalla && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowGalla(false)}>
          <div className={`rounded-3xl p-5 max-w-sm w-full border space-y-3 shadow-2xl max-h-[85vh] overflow-y-auto ${cardCls}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-500/20 pb-2">
              <h3 className="font-black text-base">💵 गल्ला मोजणी (Note Counter)</h3>
              <button onClick={() => setShowGalla(false)} className="bg-gray-500/20 px-2.5 py-1 rounded-xl text-xs font-black">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {["500", "200", "100", "50", "20", "10", "5", "1"].map((d) => (
                <div key={d} className={`flex items-center gap-2 p-2 rounded-xl border ${subCardCls}`}>
                  <span className="font-black w-10">₹{d} ×</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={notes[d]}
                    onChange={(e) => setNotes({ ...notes, [d]: e.target.value })}
                    placeholder="0"
                    className={`flex-1 w-12 border rounded-lg px-2 py-1 text-center font-bold ${inputCls}`}
                  />
                </div>
              ))}
            </div>
            <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-2xl p-3 text-center space-y-1">
              <div className="text-xs font-bold">गल्ल्यातील एकूण रोख रक्कम:</div>
              <div className="text-2xl font-black text-emerald-500">₹{gallaTotal}</div>
              <div className={`text-[11px] font-bold ${mutedCls}`}>
                आजची नोंदलेली रोख आवक: ₹{todayCashIn} (फरक: ₹{gallaTotal - todayCashIn})
              </div>
            </div>
            <button onClick={() => setNotes({ "500": "", "200": "", "100": "", "50": "", "20": "", "10": "", "5": "", "1": "" })} className="w-full py-2 rounded-xl bg-gray-500/20 text-xs font-bold">
              सर्व रीसेट करा
            </button>
          </div>
        </div>
      )}

      {/* Bill Photo Viewer Modal (#6) */}
      {viewPhoto && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setViewPhoto(null)}>
          <div className="max-w-sm w-full space-y-2 text-center" onClick={(e) => e.stopPropagation()}>
            <img src={viewPhoto} alt="Bill Proof" className="w-full rounded-2xl border border-white/20 max-h-[75vh] object-contain" />
            <button onClick={() => setViewPhoto(null)} className="bg-white text-slate-950 font-black px-6 py-2 rounded-xl text-xs">बंद करा ✕</button>
          </div>
        </div>
      )}

      {/* Settings Modal with Plain-Marathi Guide */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowSettings(false)}>
          <div className={`rounded-3xl p-5 max-w-sm w-full border space-y-3 shadow-2xl max-h-[88vh] overflow-y-auto ${cardCls}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-500/20 pb-2.5">
              <div>
                <h2 className="font-black text-base">⚙️ डायरी व एडिटिंग सेटिंग्ज</h2>
                <p className={`text-[10px] ${mutedCls}`}>कोणतीही सेटिंग एका टॅपवर चालू/बंद करा</p>
              </div>
              <button onClick={() => setShowSettings(false)} className="bg-gray-500/20 px-2.5 py-1 rounded-xl text-xs font-black">✕</button>
            </div>
            <div className="space-y-2 text-xs">
              <div className={`flex items-center justify-between p-3 rounded-2xl border ${subCardCls}`}>
                <div>
                  <div className="font-black">🌙 डार्क मोड (Dark Mode)</div>
                  <div className={`text-[10px] ${mutedCls}`}>रात्री वापरताना डोळ्यांना त्रास होऊ नये म्हणून काळी थीम</div>
                </div>
                <button onClick={toggleDarkMode} className={`px-3 py-1.5 rounded-xl font-black ${darkMode ? "bg-lime-400 text-slate-950" : "bg-slate-800 text-white"}`}>
                  {darkMode ? "ON ✅" : "OFF"}
                </button>
              </div>

              {[
                { key: "allowAddHisob", title: "✍️ नवीन हिशोब लिहा / जोडा", desc: "बंद केल्यास कामगार नवीन आवक/खर्च टाकू शकणार नाहीत (फक्त पाहता येईल)" },
                { key: "allowAddUdhar", title: "🤝 नवीन उधार / जमा लिहा", desc: "बंद केल्यास उधार खात्यात नवीन नोंद करणे लॉक होईल" },
                { key: "allowDelete", title: "🗑️ नोंदी डिलीट करणे (Delete)", desc: "बंद केल्यास चुकून किंवा कोणाकडूनही जुनी नोंद डिलीट होणार नाही" },
                { key: "showOnlinePay", title: "📱 ऑनलाइन (UPI) पर्याय", desc: "हिशोब लिहिताना रोख सोबत PhonePe/GPay पर्याय दाखवावा का" },
                { key: "showWaReminder", title: "📲 WhatsApp उधारी रिमाइंडर", desc: "उधार यादीत ग्राहकांना थेट WhatsApp वर पैसे मागण्याचा मेसेज बटण" },
                { key: "showPdfExport", title: "📄 मासिक PDF स्टेटमेंट (Optional)", desc: "बॅकअप टॅबमध्ये महिन्याचे प्रिंट/PDF स्टेटमेंट काढायचे बटण" },
                { key: "showStaffTab", title: "👷 कामगार हजेरी व पगार (Optional)", desc: "दुकानातील कामगारांची रोजची हजेरी व उचल हिशोबासाठी नवीन टॅब" },
                { key: "pinLockSettings", title: "🔐 सेटिंग्ज व डिलीटसाठी PIN लॉक", desc: "चालू केल्यास सेटिंग्ज उघडताना किंवा नोंद डिलीट करताना PIN विचारेल" },
              ].map((item) => {
                const defaultVal = !["showStaffTab", "pinLockSettings"].includes(item.key);
                const isOn = cfg[item.key] !== undefined ? Boolean(cfg[item.key]) : defaultVal;
                return (
                  <div key={item.key} className={`flex items-center justify-between gap-2 p-3 rounded-2xl border ${subCardCls}`}>
                    <div className="min-w-0">
                      <div className="font-black">{item.title}</div>
                      <div className={`text-[10px] leading-snug ${mutedCls}`}>{item.desc}</div>
                    </div>
                    <button
                      onClick={() =>
                        updateShopSettings(
                          { diaryConfig: { ...cfg, [item.key]: !isOn } },
                          !isOn ? `${item.title} चालू केले ✅` : `${item.title} बंद केले 🔒`
                        )
                      }
                      className={`shrink-0 px-3 py-1.5 rounded-xl font-black ${isOn ? "bg-emerald-600 text-white" : "bg-red-500/80 text-white"}`}
                    >
                      {isOn ? "ON" : "OFF"}
                    </button>
                  </div>
                );
              })}

              {/* Shopkeeper Credit Limit (#8) */}
              <div className={`p-3 rounded-2xl border space-y-2 ${subCardCls}`}>
                <div>
                  <div className="font-black">🚨 उधार मर्यादा अलर्ट (Credit Limit ₹)</div>
                  <div className={`text-[10px] ${mutedCls}`}>ग्राहकाची बाकी या रकमेपेक्षा जास्त झाल्यास लाल अलर्ट दिसेल</div>
                </div>
                <div className="flex gap-2">
                  <input type="number" value={limitInput} onChange={(e) => setLimitInput(e.target.value)} className={`flex-1 border rounded-xl px-3 py-1.5 text-xs font-bold ${inputCls}`} />
                  <button
                    onClick={() => updateShopSettings({ diaryConfig: { ...cfg, udharLimit: Number(limitInput || 0) } }, "उधार मर्यादा सेव्ह झाली ✅")}
                    className="bg-lime-400 text-slate-950 font-black px-3 py-1.5 rounded-xl text-xs"
                  >
                    सेव्ह
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-br from-[#070d1f] via-[#0d1f3a] to-[#123322] text-white p-4 shadow-xl">
        <div className="max-w-2xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src="/diary-logo.png" alt="Diary" className="w-11 h-11 rounded-2xl object-cover ring-2 ring-lime-400/70 shrink-0" />
              <div className="min-w-0">
                <h1 className="font-black text-base text-lime-300 truncate">{shop.name || "TablePe Diary"}</h1>
                <p className="text-[11px] text-slate-300 truncate">📒 {shop.owner_name || ""}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={() => setShowCalc(true)} title="कॅल्क्युलेटर" className="bg-lime-400 text-slate-950 font-black px-2.5 py-1.5 rounded-xl text-xs shadow">
                🧮
              </button>
              <button onClick={() => setShowGalla(true)} title="गल्ला मोजणी" className="bg-amber-400 text-slate-950 font-black px-2.5 py-1.5 rounded-xl text-xs shadow">
                💵
              </button>
              <button onClick={toggleDarkMode} title="Dark Mode" className="bg-white/10 border border-white/20 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs">
                {darkMode ? "☀️" : "🌙"}
              </button>
              <button onClick={() => runProtected("सेटिंग्ज उघडण्यासाठी PIN टाका", () => setShowSettings(true))} title="सेटिंग्ज" className="bg-white/15 border border-lime-400/40 text-lime-200 font-bold px-2.5 py-1.5 rounded-xl text-xs">
                ⚙️
              </button>
              <button
                onClick={() => setShop(null)}
                className="bg-white/10 border border-white/20 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs"
              >
                🔒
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
              <div className="text-[10px] text-slate-300">🤝 उधार बाकी</div>
              <div className="text-base font-black text-amber-300"><CountUp value={totalUdharPending} /></div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto p-3 space-y-4">
        <div className={`flex gap-1.5 overflow-x-auto p-1.5 rounded-2xl shadow-sm border ${cardCls}`}>
          {[
            ["hisob", "📒 हिशोब"],
            ["udhar", "🤝 उधार"],
            ["supplier", "🏭 सप्लायर"],
            ...(showStaffTab ? [["staff", "👷 कामगार"]] : []),
            ["backup", "📊 रिपोर्ट"],
            ["premium", "👑 Premium"],
          ].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => {
                setTab(k as DiaryTab);
                if (k === "premium") { setSweepKey((n) => n + 1); setPremSplashKey((n) => n + 1); }
              }}
              className={`flex-1 min-w-[78px] py-2.5 px-2 rounded-xl text-xs font-black whitespace-nowrap transition ${
                k === "premium"
                  ? tab === "premium"
                    ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-400 text-slate-950 shadow"
                    : "bg-amber-500/15 text-amber-500 border border-amber-400/40"
                  : tab === k
                  ? "bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 shadow"
                  : "opacity-80 hover:opacity-100"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {tab === "hisob" && (
          <div key="dtab-hisob" className="tp-tab-enter space-y-4">
            {/* 🧮 Always-On Premium Smart Shopkeeper Calculator */}
            <SmartDiaryCalci
              darkMode={darkMode}
              voiceLang={voiceLang}
              onSendAmount={(target, amount, note) => {
                if (target === "udhar") {
                  setTab("udhar");
                  setUdharType("given");
                  setUdharAmt(String(amount));
                  setUdharNote(note);
                  showToast("रक्कम उधारमध्ये भरली ✅");
                } else {
                  setEntryType(target);
                  setEntryAmt(String(amount));
                  setEntryTitle(note);
                  showToast(target === "income" ? "रक्कम आवकमध्ये भरली ✅" : "रक्कम खर्चामध्ये भरली ✅");
                }
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
            />
            {/* 🧮 Opening & Closing Cash Tally + Note Counter */}
            {(() => {
              const openVal = Number(tallyOpening || 0);
              const expectedCash = openVal + todayIncome - todayExpense;
              const actualCash =
                Number(note500 || 0) * 500 +
                Number(note200 || 0) * 200 +
                Number(note100 || 0) * 100 +
                Number(note50 || 0) * 50 +
                Number(note20 || 0) * 20 +
                Number(note10 || 0) * 10 +
                Number(noteCoins || 0);
              const diff = actualCash - expectedCash;
              return (
                <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
                  <button
                    onClick={() => setShowCashTally((v) => !v)}
                    className="w-full flex items-center justify-between gap-2 text-left"
                  >
                    <div>
                      <h2 className="font-black text-sm">🧮 ओपनिंग व क्लोजिंग गल्ला मॅच (Cash Tally)</h2>
                      <p className={`text-[11px] ${mutedCls}`}>नोट मोजणी कॅलक्युलेटर व आजचा गल्ला फरक चेक करा.</p>
                    </div>
                    <span className="shrink-0 bg-emerald-500/15 text-emerald-500 font-black text-xs px-3 py-1.5 rounded-xl border border-emerald-500/30">
                      {showCashTally ? "▲ बंद" : "▼ उघडा"}
                    </span>
                  </button>
                  {showCashTally && (
                    <div className="space-y-3 pt-2 border-t border-slate-500/20">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className={`rounded-2xl p-2.5 border ${subCardCls}`}>
                          <label className={`text-[10px] font-bold block mb-1 ${mutedCls}`}>🌅 सकाळचा ओपनिंग गल्ला (₹)</label>
                          <input type="number" value={tallyOpening} onChange={(e) => setTallyOpening(e.target.value)} placeholder="उदा. 1000" className={`w-full border rounded-xl px-2.5 py-1.5 text-sm font-black ${inputCls}`} />
                        </div>
                        <div className={`rounded-2xl p-2.5 border flex flex-col justify-center ${subCardCls}`}>
                          <span className={`text-[10px] font-bold ${mutedCls}`}>अपेक्षित रोख गल्ला</span>
                          <span className="text-lg font-black text-emerald-500">₹{expectedCash}</span>
                          <span className={`text-[9px] ${mutedCls}`}>ओपनिंग + आवक ₹{todayIncome} − खर्च ₹{todayExpense}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        {[
                          { label: "₹500 नोटा", val: note500, set: setNote500, mul: 500 },
                          { label: "₹200 नोटा", val: note200, set: setNote200, mul: 200 },
                          { label: "₹100 नोटा", val: note100, set: setNote100, mul: 100 },
                          { label: "₹50 नोटा", val: note50, set: setNote50, mul: 50 },
                          { label: "₹20 नोटा", val: note20, set: setNote20, mul: 20 },
                          { label: "₹10 नोटा", val: note10, set: setNote10, mul: 10 },
                          { label: "🪙 नाणी (₹)", val: noteCoins, set: setNoteCoins, mul: 1 },
                        ].map((nt) => (
                          <div key={nt.label} className={`rounded-xl p-2 border space-y-1 ${subCardCls}`}>
                            <div className="flex justify-between text-[10px] font-bold">
                              <span>{nt.label}</span>
                              <span className="text-emerald-500">₹{Number(nt.val || 0) * nt.mul}</span>
                            </div>
                            <input
                              type="number"
                              value={nt.val}
                              onChange={(e) => nt.set(e.target.value)}
                              placeholder="0"
                              className={`w-full border rounded-lg px-2 py-1 text-xs font-black ${inputCls}`}
                            />
                          </div>
                        ))}
                        <div className={`rounded-xl p-2 border flex flex-col justify-center items-center ${subCardCls}`}>
                          <span className={`text-[10px] font-bold ${mutedCls}`}>मोजलेली रोख</span>
                          <span className="text-base font-black">₹{actualCash}</span>
                        </div>
                      </div>
                      <div className={`rounded-2xl p-3 text-center font-black text-sm border ${
                        diff === 0
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-500"
                          : diff < 0
                          ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                          : "bg-sky-500/15 border-sky-500/40 text-sky-400"
                      }`}>
                        {diff === 0
                          ? "✅ गल्ला एकदम बरोबर जुळला! (फरक ₹0)"
                          : diff < 0
                          ? `⚠️ ₹${Math.abs(diff)} कमी पडले आहेत (Short)`
                          : `💚 ₹${diff} जास्त आहेत (Extra)`}
                      </div>
                      <button
                        onClick={async () => {
                          const prev = { ...(shop?.settings?.cashTally || {}) };
                          prev[todayStr] = {
                            opening: openVal,
                            n500: Number(note500 || 0),
                            n200: Number(note200 || 0),
                            n100: Number(note100 || 0),
                            n50: Number(note50 || 0),
                            n20: Number(note20 || 0),
                            n10: Number(note10 || 0),
                            coins: Number(noteCoins || 0),
                            expected: expectedCash,
                            actual: actualCash,
                            diff,
                          };
                          await updateShopSettings({ cashTally: prev }, "आजचा गल्ला मॅच सेव्ह झाला ✅");
                        }}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-2.5 rounded-xl text-xs shadow"
                      >
                        💾 आजचा गल्ला सेव्ह करा
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-black text-sm">✍️ नवीन हिशोब नोंदवा</h2>
                <div className="flex items-center gap-1.5">
                  <select value={voiceLang} onChange={(e) => setVoiceLang(e.target.value as any)} className={`border rounded-lg px-2 py-1 text-[11px] font-bold ${inputCls}`}>
                    <option value="mr-IN">मराठी</option>
                    <option value="hi-IN">हिंदी</option>
                    <option value="en-IN">English</option>
                  </select>
                  <button
                    onClick={() => startVoiceEntry("hisob")}
                    className={`px-3 py-1 rounded-xl text-xs font-black ${listening ? "bg-red-500 text-white animate-pulse" : "bg-lime-400 text-slate-950"}`}
                  >
                    {listening ? "🎙️ ऐकत आहे..." : "🎤 बोलून लिहा"}
                  </button>
                </div>
              </div>
              {!allowAddHisob ? (
                <p className="text-xs font-bold text-amber-500">🔒 नवीन हिशोब नोंदवणे सेटिंग्जमधून बंद आहे.</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setEntryType("income")} className={`py-2.5 rounded-xl text-xs font-black border ${entryType === "income" ? "bg-emerald-600 text-white border-emerald-600" : subCardCls}`}>
                      🟢 आजचा गल्ला / आवक
                    </button>
                    <button onClick={() => setEntryType("expense")} className={`py-2.5 rounded-xl text-xs font-black border ${entryType === "expense" ? "bg-rose-600 text-white border-rose-600" : subCardCls}`}>
                      🔴 माल आणला / खर्च
                    </button>
                  </div>
                  {showOnlinePay && (
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => setPayMode("cash")} className={`py-2 rounded-xl text-xs font-bold border ${payMode === "cash" ? "bg-amber-400 text-slate-950 border-amber-500" : subCardCls}`}>
                        💵 रोख (Cash)
                      </button>
                      <button onClick={() => setPayMode("online")} className={`py-2 rounded-xl text-xs font-bold border ${payMode === "online" ? "bg-sky-600 text-white border-sky-600" : subCardCls}`}>
                        📱 ऑनलाइन (UPI)
                      </button>
                    </div>
                  )}
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input value={entryTitle} onChange={(e) => setEntryTitle(e.target.value)} placeholder={entryType === "income" ? "तपशील (उदा. आजचा गल्ला)" : "माल तपशील (उदा. साखर 50kg)"} className={`sm:col-span-2 border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
                    <input type="number" value={entryAmt} onChange={(e) => setEntryAmt(e.target.value)} placeholder="रक्कम (₹)" className={`border rounded-xl px-3 py-2.5 text-sm font-bold ${inputCls}`} />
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-black text-sm">📜 नोंदी ({filteredHisob.length})</h3>
                <div className="flex gap-1.5">
                  <input value={hisobSearch} onChange={(e) => setHisobSearch(e.target.value)} placeholder="शोधा..." className={`border rounded-xl px-2.5 py-1 text-xs w-28 ${inputCls}`} />
                  <input type="date" value={hisobDateFilter} onChange={(e) => setHisobDateFilter(e.target.value)} className={`border rounded-xl px-2 py-1 text-xs ${inputCls}`} />
                  {hisobDateFilter && <button onClick={() => setHisobDateFilter("")} className="text-xs font-bold text-red-500">✕</button>}
                </div>
              </div>
              {filteredHisob.length === 0 ? (
                <p className={`text-xs ${mutedCls}`}>कोणतीही नोंद सापडली नाही.</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {filteredHisob.map((e, idx) => (
                    <div key={e?.id || idx} className={`tp-card-opt flex items-center justify-between gap-2 border rounded-2xl p-3 text-xs ${subCardCls}`}>
                      <div className="min-w-0">
                        <div className="font-black truncate">{e?.type === "income" ? "🟢" : "🔴"} {e?.title || "नोंद"}</div>
                        <div className={`text-[11px] ${mutedCls}`}>{e?.date || ""} • {e?.time || ""} • {e?.payMode === "online" ? "📱 Online" : "💵 Cash"}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`font-black text-sm ${e?.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                          {e?.type === "income" ? "+" : "-"}₹{e?.amount || 0}
                        </span>
                        {allowDelete && (
                          <button
                            onClick={() => runProtected("नोंद डिलीट करण्यासाठी PIN टाका", () => updateShopSettings({ diaryEntries: diaryEntries.filter((x) => x?.id !== e?.id) }, "नोंद काढली"))}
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
          <div key="dtab-udhar" className="tp-tab-enter space-y-4">
            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-black text-sm">🤝 उधार / जमा नोंदवा</h2>
                <button onClick={() => startVoiceEntry("udhar")} className={`px-3 py-1 rounded-xl text-xs font-black ${listening ? "bg-red-500 text-white animate-pulse" : "bg-lime-400 text-slate-950"}`}>
                  {listening ? "🎙️..." : "🎤 बोलून लिहा"}
                </button>
              </div>
              {!allowAddUdhar ? (
                <p className="text-xs font-bold text-amber-500">🔒 उधार नोंदवणे सेटिंग्जमधून बंद आहे.</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setUdharType("given")} className={`py-2.5 rounded-xl text-xs font-black border ${udharType === "given" ? "bg-rose-600 text-white border-rose-600" : subCardCls}`}>
                      🔴 उधार दिला (बाकी)
                    </button>
                    <button onClick={() => setUdharType("received")} className={`py-2.5 rounded-xl text-xs font-black border ${udharType === "received" ? "bg-emerald-600 text-white border-emerald-600" : subCardCls}`}>
                      🟢 पैसे जमा आले
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="ग्राहकाचे नाव *" className={`border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
                    <input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="WhatsApp नंबर (ऐच्छिक)" className={`border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
                    <input type="number" value={udharAmt} onChange={(e) => setUdharAmt(e.target.value)} placeholder="रक्कम (₹) *" className={`border rounded-xl px-3 py-2.5 text-sm font-bold ${inputCls}`} />
                    <input value={udharNote} onChange={(e) => setUdharNote(e.target.value)} placeholder="माल / तपशील (ऐच्छिक)" className={`border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className={`flex-1 text-center border rounded-xl py-2 text-xs font-bold cursor-pointer ${subCardCls}`}>
                      {udharPhoto ? "✅ बिलाचा फोटो जोडला (बदला)" : "📸 बिलाचा फोटो जोडा (ऐच्छिक)"}
                      <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && handleBillPhoto(e.target.files[0])} />
                    </label>
                    {udharPhoto && <img src={udharPhoto} alt="Preview" className="w-10 h-10 rounded-xl object-cover border" />}
                  </div>
                  {limitWarn && (
                    <div className="rounded-2xl p-3.5 bg-red-600/15 border-2 border-red-500 space-y-2.5 text-xs">
                      <div className="font-black text-red-500 text-sm">🚨 डिफॉल्टर / जास्त उधारी ब्लॉक अलर्ट!</div>
                      <p className="font-bold">
                        <b>{limitWarn.name}</b> यांची आधीची बाकी <b>₹{limitWarn.current}</b> + नवीन <b>₹{limitWarn.added}</b> = एकूण <b>₹{limitWarn.nextTotal}</b> होत आहे (मर्यादा: <b>₹{udharLimit}</b>).
                      </p>
                      <div className="flex gap-2">
                        <button onClick={() => setLimitWarn(null)} className="flex-1 bg-slate-800 text-white font-bold py-2 rounded-xl">रद्द करा</button>
                        <button onClick={() => addUdharEntry(true)} className="flex-1 bg-red-600 text-white font-black py-2 rounded-xl">तरीही नोंदवा ⚠️</button>
                      </div>
                    </div>
                  )}
                  <button onClick={() => addUdharEntry(false)} className="w-full bg-lime-400 text-slate-950 font-black py-3 rounded-xl text-sm shadow">
                    + उधार खात्यात सेव्ह करा ✅
                  </button>
                </>
              )}
            </div>

            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-black text-sm">👥 ग्राहक उधार यादी ({udharBalances.length})</h3>
                <input value={udharSearch} onChange={(e) => setUdharSearch(e.target.value)} placeholder="नाव शोधा..." className={`border rounded-xl px-2.5 py-1.5 text-xs w-32 ${inputCls}`} />
              </div>
              {udharBalances.some((c) => c.balance > 0) && (() => {
                const pending = udharBalances.filter((c) => c.balance > 0);
                const b7 = pending.filter((c) => c.daysPending <= 7);
                const b29 = pending.filter((c) => c.daysPending >= 8 && c.daysPending <= 29);
                const b30 = pending.filter((c) => c.daysPending >= 30);
                const sumAmt = (arr: any[]) => arr.reduce((s, x) => s + x.balance, 0);
                return (
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px] pb-1">
                    <div className="rounded-xl p-2 bg-emerald-500/15 border border-emerald-500/30">
                      <div className="font-black text-emerald-500">🟢 0–7 दिवस</div>
                      <div className="font-black text-xs mt-0.5">₹{sumAmt(b7)} ({b7.length})</div>
                    </div>
                    <div className="rounded-xl p-2 bg-amber-500/15 border border-amber-500/30">
                      <div className="font-black text-amber-500">🟡 8–29 दिवस</div>
                      <div className="font-black text-xs mt-0.5">₹{sumAmt(b29)} ({b29.length})</div>
                    </div>
                    <div className="rounded-xl p-2 bg-rose-500/15 border border-rose-500/30">
                      <div className="font-black text-rose-500">🔴 30+ दिवस</div>
                      <div className="font-black text-xs mt-0.5">₹{sumAmt(b30)} ({b30.length})</div>
                    </div>
                  </div>
                );
              })()}
              {udharBalances.length === 0 ? (
                <p className={`text-xs ${mutedCls}`}>अजून कोणाचीही उधारी नोंदवलेली नाही.</p>
              ) : (
                <div className="space-y-2">
                  {udharBalances
                    .filter((c) => !udharSearch.trim() || c.name.toLowerCase().includes(udharSearch.toLowerCase()))
                    .map((c) => {
                      const overLimit = udharLimit > 0 && c.balance > udharLimit;
                      return (
                        <div key={c.name} className={`tp-card-opt border rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${overLimit ? "border-red-500 bg-red-500/10" : subCardCls}`}>
                          <div>
                            <div className="font-black text-sm flex items-center gap-1.5">
                              <span>{c.name}</span>
                              {overLimit && <span className="bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full">🚨 मर्यादा ओलांडली</span>}
                            </div>
                            <div className={`text-[11px] flex flex-wrap items-center gap-1.5 ${mutedCls}`}>
                              <span>{c.phone ? `📞 ${c.phone} • ` : ""}शेवटची नोंद: {c.lastDate}</span>
                              {c.balance > 0 && (
                                <span className={`font-black px-1.5 py-0.5 rounded-md text-[10px] ${
                                  c.daysPending >= 30
                                    ? "bg-rose-600 text-white"
                                    : c.daysPending >= 8
                                    ? "bg-amber-400 text-slate-950"
                                    : "bg-emerald-500/20 text-emerald-500"
                                }`}>
                                  ⏱️ {c.daysPending} दिवस बाकी
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`font-black text-sm px-2.5 py-1 rounded-xl ${c.balance > 0 ? "bg-rose-500/20 text-rose-500" : "bg-emerald-500/20 text-emerald-500"}`}>
                              {c.balance > 0 ? `बाकी ₹${c.balance}` : c.balance === 0 ? "चुकते ✅" : `जमा ₹${Math.abs(c.balance)}`}
                            </span>
                            {c.lastPhoto && (
                              <button onClick={() => setViewPhoto(c.lastPhoto)} className="bg-indigo-600 text-white font-bold px-2.5 py-1.5 rounded-xl">📸 बिल</button>
                            )}
                            {c.balance > 0 && allowAddUdhar && (
                              <button
                                onClick={() => {
                                  setUdharType("received");
                                  setCustName(c.name);
                                  setCustPhone(c.phone);
                                  setUdharAmt(String(c.balance));
                                  window.scrollTo({ top: 0, behavior: "smooth" });
                                }}
                                className="bg-lime-400 text-slate-950 font-black px-2.5 py-1.5 rounded-xl"
                              >
                                ✅ जमा
                              </button>
                            )}
                            {isPremReady("upiReminder") && shopUpiId.trim() && c.balance > 0 && (
                              <button
                                onClick={() => setQrCustomer({ name: c.name, balance: c.balance })}
                                className="bg-amber-400 text-slate-950 font-black px-2.5 py-1.5 rounded-xl"
                              >
                                📱 QR
                              </button>
                            )}
                            {showWaReminder && c.balance > 0 && c.phone && (
                              <a
                                href={`https://wa.me/91${c.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                                  isPremReady("upiReminder") && shopUpiId.trim()
                                    ? `नमस्कार ${c.name}, ${shop.name} मधील तुमची ₹${c.balance} उधारी बाकी आहे.\n\n💳 थेट UPI ने भरा:\n${buildUpiUrl(c.balance, `${shop.name} Udhar`)}\n\n(UPI ID: ${shopUpiId}) धन्यवाद!`
                                    : `नमस्कार ${c.name}, ${shop.name} मधील तुमची ₹${c.balance} उधारी बाकी आहे. कृपया सोयीनुसार जमा करावी. धन्यवाद!`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="bg-emerald-600 text-white font-bold px-2.5 py-1.5 rounded-xl"
                              >
                                📲
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* #1 Supplier / Wholesaler Ledger */}
        {tab === "supplier" && (
          <div key="dtab-supplier" className="tp-tab-enter space-y-4">
            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <h2 className="font-black text-sm">🏭 होलसेलर / सप्लायर खाते</h2>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setSupType("bill")} className={`py-2.5 rounded-xl text-xs font-black border ${supType === "bill" ? "bg-rose-600 text-white border-rose-600" : subCardCls}`}>
                  📦 माल घेतला (देणे बाकी)
                </button>
                <button onClick={() => setSupType("paid")} className={`py-2.5 rounded-xl text-xs font-black border ${supType === "paid" ? "bg-emerald-600 text-white border-emerald-600" : subCardCls}`}>
                  💸 पैसे दिले (चुकते)
                </button>
              </div>
              <div className="grid sm:grid-cols-3 gap-2">
                <input value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="एजन्सी / सप्लायर नाव *" className={`border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
                <input type="number" value={supAmt} onChange={(e) => setSupAmt(e.target.value)} placeholder="रक्कम (₹) *" className={`border rounded-xl px-3 py-2.5 text-sm font-bold ${inputCls}`} />
                <input value={supNote} onChange={(e) => setSupNote(e.target.value)} placeholder="तपशील (ऐच्छिक)" className={`border rounded-xl px-3 py-2.5 text-sm ${inputCls}`} />
              </div>
              <button onClick={addSupplierEntry} className="w-full bg-lime-400 text-slate-950 font-black py-3 rounded-xl text-sm shadow">
                + सप्लायर नोंद सेव्ह करा ✅
              </button>
            </div>

            <div className={`rounded-3xl p-4 border shadow-sm space-y-2.5 ${cardCls}`}>
              <h3 className="font-black text-sm">📋 सप्लायर देणे बाकी ({supplierBalances.length})</h3>
              {supplierBalances.length === 0 ? (
                <p className={`text-xs ${mutedCls}`}>अजून सप्लायर नोंद नाही.</p>
              ) : (
                <div className="space-y-2">
                  {supplierBalances.map((s) => (
                    <div key={s.name} className={`border rounded-2xl p-3 flex items-center justify-between text-xs ${subCardCls}`}>
                      <div>
                        <div className="font-black text-sm">{s.name}</div>
                        <div className={`text-[11px] ${mutedCls}`}>शेवटची नोंद: {s.lastDate}</div>
                      </div>
                      <span className={`font-black text-sm px-3 py-1 rounded-xl ${s.balance > 0 ? "bg-rose-500/20 text-rose-500" : "bg-emerald-500/20 text-emerald-500"}`}>
                        {s.balance > 0 ? `देणे ₹${s.balance}` : "पूर्ण चुकते ✅"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* #13 Optional Staff Attendance & Salary */}
        {tab === "staff" && showStaffTab && (
          <div className="space-y-4">
            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <h2 className="font-black text-sm">👷 कामगार जोडा व पगार हिशोब</h2>
              <div className="flex flex-wrap gap-2">
                <input value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="कामगाराचे नाव" className={`flex-1 border rounded-xl px-3 py-2 text-sm ${inputCls}`} />
                <input type="number" value={staffSalary} onChange={(e) => setStaffSalary(e.target.value)} placeholder="मासिक पगार (₹)" className={`w-36 border rounded-xl px-3 py-2 text-sm font-bold ${inputCls}`} />
                <button
                  onClick={() => {
                    if (!staffName.trim() || !staffSalary) return;
                    const next = [...staffList, { id: Date.now().toString(), name: staffName.trim(), salary: Number(staffSalary), presentDays: 0, advance: 0, lastMarked: "" }];
                    updateShopSettings({ staffList: next }, "कामगार जोडला ✅");
                    setStaffName(""); setStaffSalary("");
                  }}
                  className="bg-lime-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs"
                >
                  + जोडा
                </button>
              </div>
              <div className="space-y-2">
                {staffList.map((st) => (
                  <div key={st.id} className={`border rounded-2xl p-3 space-y-2 text-xs ${subCardCls}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm">{st.name} (पगार ₹{st.salary})</span>
                      <span className="font-bold text-emerald-500">हजर: {st.presentDays || 0} दिवस • उचल: ₹{st.advance || 0}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          const next = staffList.map((x) => x.id === st.id ? { ...x, presentDays: Number(x.presentDays || 0) + 1, lastMarked: todayStr } : x);
                          updateShopSettings({ staffList: next }, `${st.name} आज हजर ✅`);
                        }}
                        className="bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl"
                      >
                        ✅ आज हजर
                      </button>
                      <input
                        type="number"
                        value={staffAdvAmt[st.id] || ""}
                        onChange={(e) => setStaffAdvAmt({ ...staffAdvAmt, [st.id]: e.target.value })}
                        placeholder="उचल ₹"
                        className={`w-24 border rounded-xl px-2 py-1 ${inputCls}`}
                      />
                      <button
                        onClick={() => {
                          const amt = Number(staffAdvAmt[st.id] || 0);
                          if (amt <= 0) return;
                          const next = staffList.map((x) => x.id === st.id ? { ...x, advance: Number(x.advance || 0) + amt } : x);
                          updateShopSettings({ staffList: next }, `उचल ₹${amt} नोंदवली`);
                          setStaffAdvAmt({ ...staffAdvAmt, [st.id]: "" });
                        }}
                        className="bg-amber-400 text-slate-950 font-black px-3 py-1.5 rounded-xl"
                      >
                        + उचल
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Reports, Weekly Profit Chart (#3), Night WhatsApp Report (#14), PDF (#12), Google Sheet */}
        {tab === "backup" && (
          <div key="dtab-backup" className="tp-tab-enter space-y-4">
            {/* #3 Visual Profit Bar Chart */}
            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <h2 className="font-black text-sm">📈 ७ दिवसांचा आवक vs खर्च ग्राफ</h2>
              <div className="grid grid-cols-7 gap-1.5 items-end h-32 pt-4">
                {weeklyChart.days.map((d) => {
                  const incH = Math.max(4, Math.round((d.income / weeklyChart.maxVal) * 90));
                  const expH = Math.max(4, Math.round((d.expense / weeklyChart.maxVal) * 90));
                  return (
                    <div key={d.date} className="flex flex-col items-center gap-1">
                      <div className="flex items-end gap-0.5 h-24">
                        <div className="w-2.5 bg-emerald-500 rounded-t" style={{ height: `${incH}px` }} title={`आवक ₹${d.income}`} />
                        <div className="w-2.5 bg-rose-500 rounded-t" style={{ height: `${expH}px` }} title={`खर्च ₹${d.expense}`} />
                      </div>
                      <span className={`text-[9px] font-bold ${mutedCls}`}>{d.label}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-center gap-4 text-[11px] font-bold">
                <span className="text-emerald-500">■ आवक</span>
                <span className="text-rose-500">■ माल / खर्च</span>
              </div>
            </div>

            {/* #14 Night WhatsApp Daily Report + #12 Optional PDF */}
            <div className={`rounded-3xl p-4 border shadow-sm space-y-2.5 ${cardCls}`}>
              <h2 className="font-black text-sm">📲 रात्रीचा डेली रिपोर्ट व PDF</h2>
              <div className="grid sm:grid-cols-2 gap-2">
                <a href={`https://wa.me/?text=${encodeURIComponent(nightReportText)}`} target="_blank" rel="noreferrer" className="bg-emerald-600 text-white font-black py-3 rounded-2xl text-xs text-center shadow">
                  📲 WhatsApp वर आजचा रिपोर्ट पाठवा
                </a>
                {showPdfExport && (
                  <button onClick={() => window.print()} className="bg-indigo-600 text-white font-black py-3 rounded-2xl text-xs shadow">
                    📄 PDF / प्रिंट स्टेटमेंट काढा
                  </button>
                )}
              </div>
            </div>

            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-black text-sm">📊 Google Sheet ऑटो-सिंक</h2>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isPremReady("autoGsheet") ? "bg-emerald-500/20 text-emerald-500" : "bg-amber-500/20 text-amber-500"}`}>
                  {isPremReady("autoGsheet") ? "👑 ON ✅" : "🔒 Premium"}
                </span>
              </div>
              {isPremReady("autoGsheet") ? (
                <>
                  <p className={`text-xs ${mutedCls}`}>तुमची Google Sheet Apps Script लिंक पेस्ट करा — सर्व डेटा आपोआप Google Sheet वर सेव्ह राहील.</p>
                  <div className="flex gap-2">
                    <input value={sheetUrl} onChange={(e) => setSheetUrl(e.target.value)} placeholder="https://script.google.com/macros/s/..." className={`flex-1 border rounded-xl px-3 py-2 text-xs ${inputCls}`} />
                    <button onClick={() => updateShopSettings({ sheetWebhookUrl: sheetUrl.trim() }, "Google Sheet लिंक सेव्ह झाली ✅")} className="bg-emerald-700 text-white font-black px-4 py-2 rounded-xl text-xs">
                      सेव्ह
                    </button>
                  </div>
                </>
              ) : (
                <button onClick={() => { setTab("premium"); setSweepKey((n) => n + 1); setPremSplashKey((n) => n + 1); }} className="w-full py-2.5 rounded-xl font-black text-xs bg-amber-400 text-slate-950">
                  👑 Premium टॅबमध्ये जाऊन चालू करा →
                </button>
              )}
            </div>

            <div className={`rounded-3xl p-4 border shadow-sm space-y-3 ${cardCls}`}>
              <h2 className="font-black text-sm">📥 फोनवर डेटा डाऊनलोड (Excel / CSV)</h2>
              <div className="grid grid-cols-4 gap-1.5">
                {[["today", "आजचा"], ["month", "हा महिना"], ["year", "हे वर्ष"], ["all", "सर्व"]].map(([k, lbl]) => (
                  <button key={k} onClick={() => setExportRange(k as any)} className={`py-2 rounded-xl text-xs font-extrabold border ${exportRange === k ? "bg-lime-400 text-slate-950 border-lime-400" : subCardCls}`}>
                    {lbl}
                  </button>
                ))}
              </div>
              <button onClick={downloadCsv} className="w-full bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-black py-3 rounded-2xl text-sm shadow">
                📥 CSV / Excel डाऊनलोड करा
              </button>
            </div>
          </div>
        )}

        {/* 👑 Premium Add-ons Tab (Exact Hotel Premium Experience) */}
        {tab === "premium" && (
          <>
          {premSplashKey > 0 && <RiftSplash key={`diary-prem-${premSplashKey}`} variant="premium" title="Premium" />}
          <div className="space-y-4">
            <div className="rounded-3xl p-5 bg-gradient-to-r from-amber-500/25 via-yellow-400/20 to-amber-500/25 border-2 border-amber-300/60 shadow-2xl space-y-1.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-xl font-black text-amber-200">👑 TablePe Diary Premium</h2>
                <span className="text-xs font-black px-3 py-1 rounded-full bg-amber-300 text-slate-950">VIP Golden Control</span>
              </div>
              <p className="text-xs text-amber-100/90">
                सर्व Premium सेटिंग्ज इथेच कार्डमध्ये उघडतात — तुमच्या दुकानासाठी खास प्रोफेशनल टूल्स.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5 items-start">
              {DIARY_PREMIUM_CATALOG.map((pf) => {
                const unlocked = isPremUnlocked(pf.key);
                const active = Boolean(shop?.settings?.premiumActive?.[pf.key] ?? true);
                const isOpenNow = unlocked && active;
                return (
                  <div
                    key={pf.key}
                    className={`rounded-2xl p-4 border-2 space-y-3 transition-all ${
                      unlocked ? "bg-amber-950/80 border-amber-400/75 shadow-lg" : "bg-black/40 border-amber-500/25 opacity-85"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="font-extrabold text-sm text-amber-100">{pf.icon} {pf.title}</h3>
                        <p className="text-xs text-amber-200/80">{pf.desc}</p>
                        {!unlocked && (
                          <span className="inline-block mt-1 text-[11px] font-extrabold bg-amber-500/15 text-amber-200 border border-amber-400/35 px-2.5 py-0.5 rounded-full">
                            👑 Premium पॅक फीचर — अ‍ॅक्टिव्हेट करण्यासाठी TablePe सपोर्टशी संपर्क साधा
                          </span>
                        )}
                      </div>
                      {unlocked ? (
                        <button
                          onClick={() => togglePremiumFeature(pf.key, pf.title)}
                          className={`shrink-0 px-4 py-2 rounded-xl text-xs font-black ${
                            active ? "bg-amber-300 text-slate-950 shadow" : "bg-white/15 text-amber-100 border border-amber-300/40"
                          }`}
                        >
                          {active ? "ON ✅" : "OFF"}
                        </button>
                      ) : (
                        <span className="shrink-0 px-3 py-2 rounded-xl text-xs font-black bg-black/40 text-amber-300/60 border border-amber-400/20">
                          🔒
                        </span>
                      )}
                    </div>

                    {/* #1 Auto Google Sheet Sync Inline Config */}
                    {isOpenNow && pf.key === "autoGsheet" && (
                      <div className="pt-2.5 border-t border-amber-400/30 space-y-2 text-xs">
                        <input
                          value={sheetUrl}
                          onChange={(e) => setSheetUrl(e.target.value)}
                          placeholder="https://script.google.com/macros/s/..."
                          className="w-full rounded-xl px-3 py-2 bg-black/45 border border-amber-400/40 text-white placeholder:text-amber-200/40"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateShopSettings({ sheetWebhookUrl: sheetUrl.trim() }, "Google Sheet लिंक सेव्ह झाली ✅")}
                            className="flex-1 bg-amber-300 text-slate-950 font-black py-2 rounded-xl"
                          >
                            💾 लिंक सेव्ह करा
                          </button>
                          <button
                            onClick={async () => {
                              await syncToGoogleSheet({ kind: "test", date: todayStr, note: "TablePe Diary Test Sync" }, true);
                              showToast("टेस्ट सिंक पाठवला ✅");
                            }}
                            className="px-3 bg-white/15 text-amber-100 font-bold py-2 rounded-xl border border-amber-300/30"
                          >
                            🧪 टेस्ट
                          </button>
                        </div>
                      </div>
                    )}

                    {/* #1 CA-Ready Monthly PDF & CSV Inline Config */}
                    {isOpenNow && pf.key === "caPdf" && (
                      <div className="pt-2.5 border-t border-amber-400/30 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-amber-200 font-bold">महिना निवडा:</span>
                          <input
                            type="month"
                            value={caMonth}
                            onChange={(e) => setCaMonth(e.target.value)}
                            className="rounded-xl px-2.5 py-1.5 bg-black/45 border border-amber-400/40 text-white"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 text-center bg-black/35 p-2 rounded-xl border border-amber-400/20">
                          <div>
                            <div className="text-[10px] text-amber-200/70">आवक</div>
                            <div className="font-black text-emerald-300">₹{caMonthStats.inc}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-amber-200/70">खर्च</div>
                            <div className="font-black text-rose-300">₹{caMonthStats.exp}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-amber-200/70">नफा</div>
                            <div className="font-black text-amber-300">₹{caMonthStats.profit}</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button onClick={printCaStatement} className="bg-amber-300 text-slate-950 font-black py-2 rounded-xl">
                            📄 CA PDF काढा
                          </button>
                          <button onClick={downloadCaMonthCsv} className="bg-white/15 text-amber-100 font-bold py-2 rounded-xl border border-amber-300/30">
                            📥 CA Excel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* #2 Udhar UPI Payment Link & QR Inline Config */}
                    {isOpenNow && pf.key === "upiReminder" && (
                      <div className="pt-2.5 border-t border-amber-400/30 space-y-2 text-xs">
                        <input
                          value={shopUpiId}
                          onChange={(e) => setShopUpiId(e.target.value)}
                          placeholder="तुमचा UPI ID (उदा. dukan@ybl)"
                          className="w-full rounded-xl px-3 py-2 bg-black/45 border border-amber-400/40 text-white placeholder:text-amber-200/40"
                        />
                        <input
                          value={shopUpiName}
                          onChange={(e) => setShopUpiName(e.target.value)}
                          placeholder="बँक / दुकान नाव"
                          className="w-full rounded-xl px-3 py-2 bg-black/45 border border-amber-400/40 text-white placeholder:text-amber-200/40"
                        />
                        <button
                          onClick={() => updateShopSettings({ shopUpiId: shopUpiId.trim(), shopUpiName: shopUpiName.trim() }, "UPI माहिती सेव्ह झाली ✅")}
                          className="w-full bg-amber-300 text-slate-950 font-black py-2 rounded-xl"
                        >
                          💾 UPI लिंक सेव्ह करा
                        </button>
                        {shopUpiId.trim() && (
                          <div className="flex items-center gap-3 bg-black/35 p-2 rounded-xl border border-amber-400/20">
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=${encodeURIComponent(buildUpiUrl(100, shop.name || "Shop"))}`}
                              alt="Shop UPI QR"
                              className="w-14 h-14 rounded-lg bg-white p-1"
                            />
                            <div className="text-[11px] text-amber-100">
                              <div className="font-black">UPI रिमाइंडर सक्रिय ✅</div>
                              <div className="text-amber-200/70">आता उधारच्या प्रत्येक WhatsApp मेसेजसोबत थेट पेमेंट लिंक जाईल.</div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Night WhatsApp Report Inline Preview */}
                    {isOpenNow && pf.key === "nightReport" && (
                      <div className="pt-2.5 border-t border-amber-400/30 space-y-2 text-xs">
                        <div className="bg-black/35 p-2.5 rounded-xl text-[11px] text-amber-100 whitespace-pre-line border border-amber-400/20">
                          {nightReportText}
                        </div>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(nightReportText)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-center bg-emerald-500 text-slate-950 font-black py-2.5 rounded-xl"
                        >
                          📲 WhatsApp वर आजचा रिपोर्ट पाठवा
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          </>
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
