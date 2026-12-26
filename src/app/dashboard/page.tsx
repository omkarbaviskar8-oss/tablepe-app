"use client";

import CountUp from "@/components/CountUp";
import { APP_VERSION } from "@/lib/version";
import RiftSplash from "@/components/RiftSplash";
import TablePePlansModal from "@/components/TablePePlansModal";
import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { supabase, PLAN_LIMITS } from "@/lib/supabase";

type TabKey = "live" | "history" | "menu" | "tables" | "blocked" | "settings" | "premium";

const PREMIUM_CATALOG = [
  { key: "photoGallery", icon: "📸", title: "डिश फोटो गॅलरी", desc: "एका पदार्थाचे २-३ वेगवेगळे फोटो दाखवा (फक्त फोटोंसाठी)" },
  { key: "auditLog", icon: "🛡️", title: "स्टाफ अँटी-चोरी लॉग (Audit Log)", desc: "कोणी बिल पेड केले, टेबल मोकळे केले किंवा ऑर्डर बदलली त्याची वेळेसह नोंद" },
  { key: "managerPin", icon: "🔑", title: "मॅनेजर / कॅशियर सब-PIN", desc: "मॅनेजर फक्त लाईव्ह ऑर्डर्स व टेबल्स बघू शकेल — नफा व सेटिंग्ज लपलेले राहतील" },
  { key: "waitingList", icon: "⏳", title: "टेबल वेटिंग लिस्ट व टोकन", desc: "गर्दीत बाहेर थांबलेल्या ग्राहकांना टोकन द्या आणि एका क्लिकवर WhatsApp वर बोलवा" },
  { key: "customBranding", icon: "🎨", title: "कस्टम लोगो व हॉटेल ब्रँड कलर", desc: "हॉटेलचा स्वतःचा लोगो व कस्टम थीम कलर मेनूवर लावा" },
  { key: "waiterTimer", icon: "⏱️", title: "वेटर कॉल रेड टायमर", desc: "ग्राहकाने पाणी/बिल मागवून ३ मिनिटांत न मिळाल्यास लाल अलर्ट टायमर दिसेल" },
  { key: "tablePasscode", icon: "🔐", title: "फेक ऑर्डर सुरक्षा (Table PIN)", desc: "बाहेरून खोट्या ऑर्डर्स रोखण्यासाठी ४-अंकी टेबल पासकोड" },
  { key: "vipCabin", icon: "🥂", title: "खास VIP टेबल व AC केबिन मोड", desc: "फॅमिली केबिन / AC रूमसाठी वेगळा दर व वेगळा गोल्डन QR कोड" },
  { key: "preOrder", icon: "📦", title: "प्री-बुकिंग व पार्सल टेक-अवे लिंक", desc: "घरूनच पार्सल ऑर्डर किंवा टेबल प्री-बुकिंगसाठी वेगळी लिंक व QR कार्ड" },
  { key: "socialLinks", icon: "🌐", title: "सोशल मीडिया व रिव्ह्यू कार्ड (IG/YT/FB)", desc: "पेमेंटनंतर कस्टम थीम रंगात Instagram, YouTube, Facebook व Review लिंक्स दाखवा" },
];

const OPTIONAL_FEATURES = [
  { key: "waterService", icon: "💧", title: "पाण्याची बाटली व सर्व्हिस बॉक्स", desc: "मेनूच्या वर पाण्याची बाटली (₹10/₹20/Free) आणि पाणी/नॅपकिन/चमचा/बिल बटणे दाखवा", plans: ["silver", "gold", "diamond"] },
  { key: "serviceBtns", icon: "🔔", title: "क्विक सर्व्हिस बटणे", desc: "पाणी, नॅपकिन, चमचा आणि बिल मागण्याची झटपट बटणे", plans: ["silver", "gold", "diamond"] },
  { key: "cookingNote", icon: "📝", title: "कुकिंग नोट बॉक्स", desc: "ग्राहकांना 'कमी तिखट' किंवा खास सूचना लिहिण्याची सोय", plans: ["silver", "gold", "diamond"] },
  { key: "upiLink", icon: "📱", title: "थेट UPI App पेमेंट बटण", desc: "ऑनलाइन पेमेंटमध्ये PhonePe / GPay थेट उघडणारे बटण", plans: ["silver", "gold", "diamond"] },
  { key: "gst", icon: "🧾", title: "5% GST बिलात जोडा", desc: "सर्व ऑर्डरच्या एकूण बिलावर आपोआप 5% GST आकारला जाईल", plans: ["silver", "gold", "diamond"] },
  { key: "wifi", icon: "📶", title: "मोफत WiFi पासवर्ड दाखवा", desc: "ऑर्डर मेनूच्या वर हॉटेलचा WiFi पासवर्ड ग्राहकांना दिसेल", plans: ["silver", "gold", "diamond"] },
  { key: "review", icon: "⭐", title: "Google Review लिंक", desc: "पेमेंट पूर्ण झाल्यावर ग्राहकांना Google वर रिव्ह्यू देण्याची विनंती", plans: ["silver", "gold", "diamond"] },
  { key: "comboOffer", icon: "🍱", title: "कॉम्बो / थाळी ऑफर", desc: "मेनूवर खास कॉम्बो पॅक आणि थाळी ऑफर दाखवा", plans: ["silver", "gold", "diamond"] },
  { key: "timeMenu", icon: "⏰", title: "वेळेनुसार मेनू (Gold / Diamond)", desc: "सकाळ, दुपार आणि रात्रीच्या वेळेनुसार वेगवेगळे पदार्थ दाखवा", plans: ["gold", "diamond"] },
  { key: "couponsEnabled", icon: "🎟️", title: "डिस्काउंट कूपन कोड (Gold / Diamond)", desc: "ग्राहकांना कूपन कोड वापरून बिलात सूट मिळेल", plans: ["gold", "diamond"] },
  { key: "thermalPrint", icon: "🖨️", title: "थर्मल बिल प्रिंटर (Diamond)", desc: "58mm Bluetooth थर्मल प्रिंटरवर पावती प्रिंट करा", plans: ["diamond"] },
  { key: "spiceLevel", icon: "🌶️", title: "तिखट लेव्हल निवड (Diamond)", desc: "ग्राहकाला कमी तिखट / मध्यम / झणझणीत निवडता येईल", plans: ["diamond"] },
  { key: "prepTime", icon: "⏱️", title: "अंदाजे तयार होण्याची वेळ", desc: "मेनूवर प्रत्येक पदार्थाची अंदाजे मिनिटे दाखवा", plans: ["silver", "gold", "diamond"] },
  { key: "quickExtras", icon: "⚡", title: "झटपट 1-टॅप Extra आयटम (Gold / Diamond)", desc: "ग्राहकाला वरतीच १ क्लिकवर रोटी, भात, ताक जोडता येईल", plans: ["gold", "diamond"] },
  { key: "voiceAlert", icon: "🔊", title: "मराठी बोलणारा ऑर्डर अलर्ट (Gold / Diamond)", desc: "नवीन ऑर्डर आल्यावर टेबल नंबरसह मराठीत आवाज येईल", plans: ["gold", "diamond"] },
  { key: "waiterLog", icon: "🧑‍🍳", title: "स्टाफ / वेटर हजेरी यादी (Gold / Diamond)", desc: "आज कामावर असलेले वेटर व त्यांची टेबल जबाबदारी नोंदवा", plans: ["gold", "diamond"] },
  { key: "customWaiterReq", icon: "🙋", title: "वेटर कस्टम विनंती (Extra Plate / Salad)", desc: "ग्राहकांना एक्स्ट्रा प्लेट, सॅलड, गरम पाणी किंवा कस्टम मेसेज पाठवण्याची सोय द्या", plans: ["silver", "gold", "diamond"] },
  { key: "tableTransfer", icon: "🔄", title: "टेबल शिफ्ट व मर्ज (Table Transfer)", desc: "डॅशबोर्डवरून ऑर्डर दुसऱ्या टेबलवर शिफ्ट/मर्ज करा आणि (ऐच्छिक) ग्राहकांनाही टेबल बदलू द्या", plans: ["silver", "gold", "diamond"] },
];

export default function HotelDashboardPage() {
  const [pin, setPin] = useState("");
  const settingsLockRef = useRef<number>(0);
  const [gpsDetecting, setGpsDetecting] = useState(false);
  const [gpsRadiusInput, setGpsRadiusInput] = useState("500");
  const [largeLimitInput, setLargeLimitInput] = useState("2000");
  const [blockTarget, setBlockTarget] = useState<{ orderId: string; deviceId: string; custName: string; tableName: string } | null>(null);
  const [blockDuration, setBlockDuration] = useState<"1h" | "24h" | "7d" | "custom" | "perm">("24h");
  const [blockCustomDays, setBlockCustomDays] = useState("3");
  const [blockReason, setBlockReason] = useState("");
  const settingsQueueRef = useRef<Promise<void>>(Promise.resolve());
  const latestSettingsRef = useRef<Record<string, any>>({});
  const [hotel, setHotel] = useState<any>(null);
  const [linkedHotels, setLinkedHotels] = useState<{ id: string; name: string; pin: string }[]>([]);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [linkPin, setLinkPin] = useState("");

  const [tab, setTab] = useState<TabKey>("live");
  const [orderSubTab, setOrderSubTab] = useState<"menu" | "parcel">("menu");
  const [orderViewMode, setOrderViewMode] = useState<"list" | "kitchen">("list");
  const [settingsSubTab, setSettingsSubTab] = useState<"security" | "payment" | "features" | "offers" | "staff">("security");
  const [showAllOrders, setShowAllOrders] = useState(false);
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});
  const [orders, setOrders] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [menu, setMenu] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toLocaleDateString("en-CA"));
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [guideTab, setGuideTab] = useState<"admin" | "menu">("admin");
  const [openGuideIdx, setOpenGuideIdx] = useState<number | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportCategory, setReportCategory] = useState("ऑर्डर अडचण");
  const [reportText, setReportText] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  // One-step phone Back button handling on Admin Dashboard
  useEffect(() => {
    if (!hotel || typeof window === "undefined") return;
    try {
      if (!window.history.state?.tpDash) {
        window.history.pushState({ tpDash: true }, "");
      }
    } catch {}
    const onPop = () => {
      if (showReportModal) {
        setShowReportModal(false);
        try { window.history.pushState({ tpDash: true }, ""); } catch {}
        return;
      }
      if (showGuide) {
        if (openGuideIdx !== null) {
          setOpenGuideIdx(null);
        } else {
          setShowGuide(false);
        }
        try { window.history.pushState({ tpDash: true }, ""); } catch {}
        return;
      }
      if (showSwitcher) {
        setShowSwitcher(false);
        try { window.history.pushState({ tpDash: true }, ""); } catch {}
        return;
      }
      if (tab !== "live") {
        setTab("live");
        try { window.history.pushState({ tpDash: true }, ""); } catch {}
        return;
      }
      try { window.history.pushState({ tpDash: true }, ""); } catch {}
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [hotel, showReportModal, showGuide, openGuideIdx, showSwitcher, tab]);

  async function submitHotelReport() {
    const clean = reportText.trim();
    if (!clean || !hotel) return;
    setReportBusy(true);
    try {
      const now = new Date();
      const entry = {
        id: "RPT-" + Date.now(),
        hotelId: hotel.id,
        hotelName: hotel.name,
        category: reportCategory,
        text: clean,
        date: now.toLocaleDateString("en-IN"),
        day: now.toLocaleDateString("mr-IN", { weekday: "long" }),
        time: now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        ts: now.getTime(),
        status: "new",
      };
      const nextReports = [entry, ...(hotel.settings?.reports || [])].slice(0, 50);
      await updateHotelSettings({ reports: nextReports }, "📩 तुमचा रिपोर्ट Admin ला पाठवला गेला ✅");
      setReportText("");
      setShowReportModal(false);
    } finally {
      setReportBusy(false);
    }
  }
  const [waLoading, setWaLoading] = useState(false);
  const [isManagerMode, setIsManagerMode] = useState(false);
  const [sweepKey, setSweepKey] = useState(0);
  const [premSplashKey, setPremSplashKey] = useState(0);
  const [mgrPinInput, setMgrPinInput] = useState("");
  const [tblPassInput, setTblPassInput] = useState("");
  const [brandLogoInput, setBrandLogoInput] = useState("");
  const [brandColorInput, setBrandColorInput] = useState("#7c2d12");
  const [socialIg, setSocialIg] = useState("");
  const [socialYt, setSocialYt] = useState("");
  const [socialFb, setSocialFb] = useState("");
  const [socialWa, setSocialWa] = useState("");
  const [socialX, setSocialX] = useState("");
  const [socialReview, setSocialReview] = useState("");
  const [socialThemeColor, setSocialThemeColor] = useState("#ec4899");
  const [showDiaryReport, setShowDiaryReport] = useState(false);
  const [waitName, setWaitName] = useState("");
  const [waitGuests, setWaitGuests] = useState("2");
  const [waitPhone, setWaitPhone] = useState("");
  const [galDishId, setGalDishId] = useState("");
  const [galUrl1, setGalUrl1] = useState("");
  const [galUrl2, setGalUrl2] = useState("");
  const [vipCabinName, setVipCabinName] = useState("VIP Cabin 1");
  const [vipExtraPct, setVipExtraPct] = useState("15");
  const [vipQrUrl, setVipQrUrl] = useState("");
  const [preOrderQrUrl, setPreOrderQrUrl] = useState("");

  // Menu form
  const [editId, setEditId] = useState<string | null>(null);
  const [dNameMr, setDNameMr] = useState("");
  const [dNameEn, setDNameEn] = useState("");
  const [dFull, setDFull] = useState("");
  const [dHalf, setDHalf] = useState("");
  const [dCat, setDCat] = useState<"veg" | "nonveg" | "cold">("veg");
  const [dSlot, setDSlot] = useState<"all" | "morning" | "afternoon" | "night">("all");
  const [dSpecial, setDSpecial] = useState(false);
  const [dImg, setDImg] = useState("");
  const [dPrep, setDPrep] = useState("");

  // Daily Expense (#7)
  const [expName, setExpName] = useState("");
  const [expQty, setExpQty] = useState("");
  const [expPrice, setExpPrice] = useState("");
  const [simpleExp, setSimpleExp] = useState("");

  // Table Shift (#8)
  const [shiftFrom, setShiftFrom] = useState<string | null>(null);
  const [shiftTo, setShiftTo] = useState("");

  // Waiters (#10)
  const [wName, setWName] = useState("");
  const [wTables, setWTables] = useState("");

  // Combo form
  const [cName, setCName] = useState("");
  const [cItems, setCItems] = useState("");
  const [cPrice, setCPrice] = useState("");

  // Coupon form
  const [cpCode, setCpCode] = useState("");
  const [cpPct, setCpPct] = useState("");

  // Time slots
  const [slotMorningStart, setSlotMorningStart] = useState("07:00");
  const [slotMorningEnd, setSlotMorningEnd] = useState("11:30");
  const [slotNoonStart, setSlotNoonStart] = useState("11:30");
  const [slotNoonEnd, setSlotNoonEnd] = useState("16:30");
  const [slotNightStart, setSlotNightStart] = useState("18:00");
  const [slotNightEnd, setSlotNightEnd] = useState("23:30");

  // Table & Settings
  const [newTable, setNewTable] = useState("");
  const [tableQrs, setTableQrs] = useState<Record<string, string>>({});
  const [wifiPass, setWifiPass] = useState("");
  const [upiId, setUpiId] = useState("");
  const [upiScannerImg, setUpiScannerImg] = useState("");
  const [reviewUrl, setReviewUrl] = useState("");
  const [promoEnabled, setPromoEnabled] = useState(false);
  const [promoText, setPromoText] = useState("");
  const [sheetUrl, setSheetUrl] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }

  useEffect(() => {
    try {
      if (localStorage.getItem("tablepe_dash_dark") === "1") setDarkMode(true);
      const saved = localStorage.getItem("tablepe_linked_hotels");
      if (saved) setLinkedHotels(JSON.parse(saved));
    } catch {}
  }, []);

  function syncHotelFields(data: any) {
    latestSettingsRef.current = data.settings || {};
    setHotel(data);
    setWifiPass(data.wifi_pass || "");
    setUpiId(data.upi_id || "");
    setGpsRadiusInput(String(data.settings?.gpsRadius ?? 500));
    setLargeLimitInput(String(data.settings?.largeOrderLimit ?? 2000));
    setUpiScannerImg(data.settings?.upiScannerImg || "");
    setReviewUrl(data.google_review_url || "");
    setPromoEnabled(Boolean(data.promo_ad?.enabled));
    setPromoText(data.promo_ad?.text || "");
    setSheetUrl(data.settings?.sheetWebhookUrl || "");
    setMgrPinInput(data.settings?.managerPin || "");
    setTblPassInput(data.settings?.tablePasscode || "");
    setBrandLogoInput(data.logo_url || "");
    setBrandColorInput(data.settings?.brandColor || "#7c2d12");
    setSocialIg(data.settings?.socialIg || "");
    setSocialYt(data.settings?.socialYt || "");
    setSocialFb(data.settings?.socialFb || "");
    setSocialWa(data.settings?.socialWa || "");
    setSocialX(data.settings?.socialX || "");
    setSocialReview(data.settings?.socialReview || "");
    setSocialThemeColor(data.settings?.socialThemeColor || "#ec4899");
    setVipCabinName(data.settings?.vipCabinName || "VIP Cabin 1");
    setVipExtraPct(String(data.settings?.vipExtraPct ?? "15"));
    const ts = data.settings?.timeSlots;
    if (ts) {
      setSlotMorningStart(ts.morning?.start || "07:00");
      setSlotMorningEnd(ts.morning?.end || "11:30");
      setSlotNoonStart(ts.afternoon?.start || "11:30");
      setSlotNoonEnd(ts.afternoon?.end || "16:30");
      setSlotNightStart(ts.night?.start || "18:00");
      setSlotNightEnd(ts.night?.end || "23:30");
    }
    setLinkedHotels((prev) => {
      const exists = prev.some((x) => x.id === data.id);
      const next = exists ? prev.map((x) => (x.id === data.id ? { id: data.id, name: data.name, pin: data.pin } : x)) : [...prev, { id: data.id, name: data.name, pin: data.pin }];
      try {
        localStorage.setItem("tablepe_linked_hotels", JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  async function loginWithPin(customPin?: string) {
    setErr("");
    const targetPin = (customPin || pin).trim();
    const { data } = await supabase.from("hotels").select("*").eq("pin", targetPin).maybeSingle();
    if (data) {
      if (data.settings?.portalType === "shop") return setErr("हा हॉटेलचा PIN नाही.");
      if (!data.active_by_admin) return setErr("तुमचे खाते तात्पुरते बंद आहे. कृपया TablePe सपोर्टशी संपर्क साधा.");
      setIsManagerMode(false);
      syncHotelFields(data);
      return;
    }
    const { data: allHotels } = await supabase.from("hotels").select("*");
    const mgrHotel = (allHotels || []).find(
      (h: any) => (typeof h.settings?.premiumEnabled === "boolean" ? h.settings.premiumEnabled : Boolean(h.settings?.premiumUnlocked?.managerPin)) && h.settings?.premiumActive?.managerPin && String(h.settings?.managerPin || "") === targetPin
    );
    if (mgrHotel) {
      if (!mgrHotel.active_by_admin) return setErr("तुमचे खाते तात्पुरते बंद आहे.");
      setIsManagerMode(true);
      setTab("live");
      syncHotelFields(mgrHotel);
      return;
    }
    return setErr("चुकीचा PIN! कृपया तपासा.");
  }

  async function linkAnotherHotel() {
    if (!linkPin.trim()) return;
    const { data } = await supabase.from("hotels").select("*").eq("pin", linkPin.trim()).maybeSingle();
    if (!data || data.settings?.portalType === "shop") return showToast("चुकीचा PIN! हॉटेल सापडले नाही ❌");
    setLinkPin("");
    setShowSwitcher(false);
    syncHotelFields(data);
    showToast(`${data.name} जोडले व उघडले ✅`);
  }

  async function refreshAll(hId: string) {
    const [{ data: h }, { data: o }, { data: t }, { data: m }, { data: d }, { data: r }] = await Promise.all([
      supabase.from("hotels").select("*").eq("id", hId).maybeSingle(),
      supabase.from("orders").select("*").eq("hotel_id", hId).order("created_at", { ascending: false }),
      supabase.from("hotel_tables").select("*").eq("hotel_id", hId).order("table_name"),
      supabase.from("menu_items").select("*").eq("hotel_id", hId).order("created_at", { ascending: false }),
      supabase.from("kitchen_devices").select("*").eq("hotel_id", hId),
      supabase.from("service_requests").select("*").eq("hotel_id", hId).eq("resolved", false).order("created_at", { ascending: false }),
    ]);
    if (!h) {
      setHotel(null);
      try { localStorage.removeItem("tablepe_owner_pin"); } catch {}
      setErr("हे हॉटेल सिस्टममधून डिलीट करण्यात आले आहे किंवा बंद झाले आहे ❌");
      return;
    }
    if (!h.active_by_admin) {
      setHotel(null);
      setErr("तुमचे खाते तात्पुरते बंद आहे. कृपया TablePe सपोर्टशी संपर्क साधा.");
      return;
    }
    setHotel((prev: any) => {
      if (prev && Date.now() - settingsLockRef.current < 2500) {
        return { ...h, settings: latestSettingsRef.current };
      }
      latestSettingsRef.current = h.settings || {};
      return h;
    });
    if (o) setOrders(o);
    if (t) setTables(t);
    if (m) setMenu(m);
    if (d) setDevices(d);
    if (r) setRequests(r);
  }

  useEffect(() => {
    if (!hotel) return;
    refreshAll(hotel.id);

    const ch = supabase
      .channel(`dash_${hotel.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders", filter: `hotel_id=eq.${hotel.id}` }, (payload) => {
        refreshAll(hotel.id);
        if ((hotel.plan === "gold" || hotel.plan === "diamond") && hotel.settings?.voiceAlert && typeof window !== "undefined" && "speechSynthesis" in window) {
          try {
            const tbl = (payload.new as any)?.table_name || "टेबल";
            const msg = new SpeechSynthesisUtterance(`${tbl} वरून नवीन ऑर्डर आली आहे`);
            msg.lang = "mr-IN";
            window.speechSynthesis.speak(msg);
          } catch {}
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `hotel_id=eq.${hotel.id}` }, () => refreshAll(hotel.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "hotel_tables", filter: `hotel_id=eq.${hotel.id}` }, () => refreshAll(hotel.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "service_requests", filter: `hotel_id=eq.${hotel.id}` }, () => refreshAll(hotel.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "hotels", filter: `id=eq.${hotel.id}` }, (p) => {
        if (p.new && (p.new as any).id) {
          const incoming = p.new as any;
          setHotel((prev: any) => {
            if (prev && Date.now() - settingsLockRef.current < 2500) {
              return { ...incoming, settings: latestSettingsRef.current };
            }
            latestSettingsRef.current = incoming.settings || {};
            return incoming;
          });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [hotel?.id]);

  async function buildQrCard(url: string, opts: { topLabel?: string; bottomText: string; golden?: boolean }) {
    const qrData = await QRCode.toDataURL(url, {
      width: 320,
      margin: 1,
      color: { dark: opts.golden ? "#92400e" : "#0f172a", light: "#ffffff" },
    });
    const canvas = document.createElement("canvas");
    canvas.width = 460;
    canvas.height = 560;
    const ctx = canvas.getContext("2d");
    if (!ctx) return qrData;

    ctx.fillStyle = opts.golden ? "#09090b" : "#ffffff";
    ctx.fillRect(0, 0, 460, 560);

    ctx.strokeStyle = opts.golden ? "#f59e0b" : "#0f172a";
    ctx.lineWidth = opts.golden ? 10 : 6;
    ctx.strokeRect(12, 12, 436, 536);

    ctx.fillStyle = opts.golden ? "#fde68a" : "#0f172a";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(hotel?.name || "TablePe", 230, 52);

    if (opts.topLabel) {
      ctx.fillStyle = opts.golden ? "#fbbf24" : "#047857";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText(opts.topLabel, 230, 92);
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(70, 110, 320, 320);

    await new Promise<void>((res) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 70, 110, 320, 320);
        res();
      };
      img.src = qrData;
    });

    ctx.fillStyle = opts.golden ? "#fef3c7" : "#1e293b";
    ctx.font = "bold 14px sans-serif";
    const parts = opts.bottomText.split(" • ");
    let yPos = 465;
    parts.forEach((line) => {
      ctx.fillText(line, 230, yPos);
      yPos += 24;
    });

    return canvas.toDataURL("image/png");
  }

  useEffect(() => {
    if (!hotel || typeof window === "undefined") return;
    const origin = window.location.origin;
    tables.forEach((t) => {
      const url = `${origin}/menu/${encodeURIComponent(hotel.id)}/${encodeURIComponent(t.table_name)}`;
      buildQrCard(url, {
        topLabel: t.table_name,
        bottomText: "तुमचं जेवण ऑर्डर करा • अपना खाना ऑर्डर करें • Order Your Food",
      }).then((dataUrl) => {
        setTableQrs((prev) => ({ ...prev, [t.id]: dataUrl }));
      });
    });

    const vipUrl = `${origin}/menu/${encodeURIComponent(hotel.id)}/${encodeURIComponent(vipCabinName || "VIP Cabin 1")}?vip=1`;
    buildQrCard(vipUrl, {
      topLabel: `👑 ${vipCabinName || "VIP Cabin"}`,
      bottomText: "तुमचं जेवण ऑर्डर करा • अपना खाना ऑर्डर करें • Order Your Food",
      golden: true,
    }).then(setVipQrUrl);

    const preUrl = `${origin}/menu/${encodeURIComponent(hotel.id)}/TakeAway-PreOrder?preorder=1`;
    buildQrCard(preUrl, {
      bottomText: "पार्सल व टेबल प्री-बुकिंग करा • पार्सल व टेबल प्री-बुक करें • Pre-Book Table & Parcel",
      golden: true,
    }).then(setPreOrderQrUrl);
  }, [tables, hotel?.id, vipCabinName]);

  const todayStr = new Date().toLocaleDateString("en-CA");
  const todayOrders = useMemo(
    () => orders.filter((o) => o.status !== "cancelled" && new Date(o.created_at).toLocaleDateString("en-CA") === todayStr),
    [orders, todayStr]
  );

  const paidToday = todayOrders.filter((o) => o.pay_status === "paid");
  const cashTotal = paidToday.filter((o) => o.pay_mode === "cash").reduce((s, o) => s + Number(o.total || 0), 0);
  const onlineTotal = paidToday.filter((o) => o.pay_mode === "online").reduce((s, o) => s + Number(o.total || 0), 0);

  const bestSeller = useMemo(() => {
    const counts: Record<string, number> = {};
    todayOrders.forEach((o) => {
      (o.items || []).forEach((it: any) => {
        const clean = String(it.name || "").replace(/\s*\((Full|Half)\)/g, "").replace(/\s*\[Parcel\]/g, "");
        counts[clean] = (counts[clean] || 0) + Number(it.qty || 1);
      });
    });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return top ? `${top[0]} (${top[1]})` : "अजून नाही";
  }, [todayOrders]);

  const monthHistory = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const byDate: Record<string, { orders: any[]; cash: number; online: number; total: number }> = {};
    orders.forEach((o) => {
      if (o.status === "cancelled") return;
      const ts = new Date(o.created_at).getTime();
      if (ts < cutoff) return;
      const dStr = new Date(o.created_at).toLocaleDateString("en-CA");
      if (!byDate[dStr]) byDate[dStr] = { orders: [], cash: 0, online: 0, total: 0 };
      byDate[dStr].orders.push(o);
      if (o.pay_status === "paid") {
        const amt = Number(o.total || 0);
        byDate[dStr].total += amt;
        if (o.pay_mode === "cash") byDate[dStr].cash += amt;
        if (o.pay_mode === "online") byDate[dStr].online += amt;
      }
    });
    return byDate;
  }, [orders]);

  const crmCustomers = useMemo(() => {
    const map: Record<string, { phone: string; visits: number; spent: number; lastDate: string }> = {};
    orders.forEach((o) => {
      const ph = String(o.whatsapp_number || "").replace(/\D/g, "").slice(-10);
      if (ph.length < 10) return;
      if (!map[ph]) map[ph] = { phone: ph, visits: 0, spent: 0, lastDate: new Date(o.created_at).toLocaleDateString("en-CA") };
      map[ph].visits += 1;
      map[ph].spent += Number(o.total || 0);
    });
    return Object.values(map);
  }, [orders]);

  async function updateHotelSettings(partial: Record<string, any>, msg?: string) {
    if (!hotel) return;
    const hId = hotel.id;
    settingsLockRef.current = Date.now();
    const base = latestSettingsRef.current || hotel.settings || {};
    const nextSettings = {
      ...base,
      ...partial,
      ...(partial.premiumActive ? { premiumActive: { ...(base.premiumActive || {}), ...partial.premiumActive } } : {}),
    };
    latestSettingsRef.current = nextSettings;
    setHotel((prev: any) => (prev ? { ...prev, settings: nextSettings } : prev));
    if (msg) showToast(msg);
    settingsQueueRef.current = settingsQueueRef.current.then(async () => {
      settingsLockRef.current = Date.now();
      await supabase.from("hotels").update({ settings: latestSettingsRef.current }).eq("id", hId);
    });
    await settingsQueueRef.current;
  }

  async function togglePremiumFeature(key: string, title: string) {
    if (!hotel) return;
    const base = latestSettingsRef.current || hotel.settings || {};
    const currentlyActive = Boolean(base.premiumActive?.[key]);
    await updateHotelSettings(
      { premiumActive: { [key]: !currentlyActive } },
      !currentlyActive ? `${title} चालू केले ✅` : `${title} बंद केले`
    );
  }

  async function toggleOptionalFeature(key: string) {
    if (!hotel) return;
    const defaultOn = ["waterService", "serviceBtns", "cookingNote", "upiLink", "wifi"].includes(key);
    const current = hotel.settings?.[key] !== undefined ? Boolean(hotel.settings[key]) : defaultOn;
    await updateHotelSettings({ [key]: !current }, !current ? "फीचर ON केले ✅" : "फीचर OFF केले 🔴");
  }

  async function togglePromoFeature() {
    if (!hotel) return;
    const nextPromo = { ...(hotel.promo_ad || { type: "text", url: "", text: "" }), enabled: !hotel.promo_ad?.enabled };
    setPromoEnabled(nextPromo.enabled);
    setHotel({ ...hotel, promo_ad: nextPromo });
    await supabase.from("hotels").update({ promo_ad: nextPromo }).eq("id", hotel.id);
    showToast(nextPromo.enabled ? "प्रोमो ऑफर ON केली ✅" : "प्रोमो ऑफर OFF केली 🔴");
  }

  function detectHotelGps() {
    if (!navigator.geolocation) {
      showToast("तुमच्या फोनमध्ये GPS उपलब्ध नाही ❌");
      return;
    }
    setGpsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Math.round(pos.coords.accuracy || 0);
        await updateHotelSettings(
          {
            gpsLat: lat,
            gpsLng: lng,
            gpsAccuracy: acc,
            gpsRadius: Number(gpsRadiusInput || 500),
            gpsGuardEnabled: true,
          },
          `📍 GPS लोकेशन सेव्ह झाले (±${acc}m अचूकता) ✅`
        );
        setGpsDetecting(false);
      },
      () => {
        setGpsDetecting(false);
        showToast("लोकेशन परवानगी मिळाली नाही — पुन्हा प्रयत्न करा ⚠️");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function confirmBlockDevice() {
    if (!blockTarget || !hotel) return;
    let expiresAt: number | null = null;
    if (blockDuration === "1h") expiresAt = Date.now() + 3600 * 1000;
    else if (blockDuration === "24h") expiresAt = Date.now() + 24 * 3600 * 1000;
    else if (blockDuration === "7d") expiresAt = Date.now() + 7 * 24 * 3600 * 1000;
    else if (blockDuration === "custom") expiresAt = Date.now() + Math.max(1, Number(blockCustomDays || 1)) * 24 * 3600 * 1000;
    const prev: any[] = Array.isArray(hotel.settings?.blockedDevices) ? hotel.settings.blockedDevices : [];
    const entry = {
      id: "blk-" + Date.now(),
      deviceId: blockTarget.deviceId,
      custName: blockTarget.custName || "अज्ञात ग्राहक",
      tableName: blockTarget.tableName,
      reason: blockReason.trim() || "फेक / स्पॅम ऑर्डर",
      blockedAt: Date.now(),
      expiresAt,
    };
    const filtered = prev.filter((b) => b?.deviceId !== blockTarget.deviceId);
    await updateHotelSettings({ blockedDevices: [entry, ...filtered] }, `🚫 ${entry.custName} ब्लॉक केला`);
    setBlockTarget(null);
    setBlockReason("");
  }

  async function unblockDevice(devId: string) {
    const prev: any[] = Array.isArray(hotel.settings?.blockedDevices) ? hotel.settings.blockedDevices : [];
    await updateHotelSettings({ blockedDevices: prev.filter((b) => b?.deviceId !== devId) }, "✅ ग्राहक अनब्लॉक केला");
  }

  async function verifyLargeOrder(orderId: string) {
    const prevMeta = hotel.settings?.orderMeta && typeof hotel.settings.orderMeta === "object" ? hotel.settings.orderMeta : {};
    const cur = prevMeta[orderId] || {};
    await updateHotelSettings(
      { orderMeta: { ...prevMeta, [orderId]: { ...cur, verified: true, needsVerify: false } } },
      "✅ मोठी ऑर्डर मंजूर केली"
    );
  }

  async function freeTable(tableName: string) {
    await supabase.from("orders").update({ status: "completed", pay_status: "paid", pay_mode: "cash" }).eq("hotel_id", hotel.id).eq("table_name", tableName).neq("pay_status", "paid");
    await supabase.from("hotel_tables").update({ status: "free" }).eq("hotel_id", hotel.id).eq("table_name", tableName);
    const nextLocks = { ...(hotel.settings?.activeTableLocks || {}) };
    if (nextLocks[tableName]) delete nextLocks[tableName];
    const nextSharedCarts = { ...(hotel.settings?.sharedCarts || {}) };
    if (nextSharedCarts[tableName]) delete nextSharedCarts[tableName];
    const nextResetAt = { ...(hotel.settings?.tableResetAt || {}), [tableName]: Date.now() };
    await updateHotelSettings({ activeTableLocks: nextLocks, sharedCarts: nextSharedCarts, tableResetAt: nextResetAt });
    if ((typeof hotel.settings?.premiumEnabled === "boolean" ? hotel.settings.premiumEnabled : Boolean(hotel.settings?.premiumUnlocked?.auditLog)) && hotel.settings?.premiumActive?.auditLog) {
      const logs = [{ time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), date: todayStr, actor: isManagerMode ? "Manager" : "Owner", action: `${tableName} मोकळा / Paid (Cash)` }, ...(hotel.settings?.auditLogs || [])].slice(0, 50);
      await updateHotelSettings({ auditLogs: logs });
    }
    refreshAll(hotel.id);
    showToast(`${tableName} मोकळा केला ✅`);
  }

  async function executeShiftTable() {
    if (!shiftFrom || !shiftTo || shiftFrom === shiftTo) return;
    const fromTbl = tables.find((t) => t.table_name === shiftFrom);
    const toTbl = tables.find((t) => t.table_name === shiftTo);
    const nextStatus = fromTbl?.status === "ordered" ? "ordered" : "occupied";
    const { data: fromOrders } = await supabase.from("orders").select("*").eq("hotel_id", hotel.id).eq("table_name", shiftFrom).neq("pay_status", "paid");
    const { data: toOrders } = await supabase.from("orders").select("*").eq("hotel_id", hotel.id).eq("table_name", shiftTo).neq("pay_status", "paid");
    if (toTbl && toTbl.status !== "free" && fromOrders && fromOrders.length > 0 && toOrders && toOrders.length > 0) {
      const targetOrder = toOrders[0];
      const mergedItems = [...(targetOrder.items || [])];
      let extraTotal = 0;
      for (const fo of fromOrders) {
        for (const it of (fo.items || [])) mergedItems.push(it);
        extraTotal += Number(fo.total || 0);
        await supabase.from("orders").delete().eq("id", fo.id);
      }
      await supabase.from("orders").update({ items: mergedItems, total: Number(targetOrder.total || 0) + extraTotal }).eq("id", targetOrder.id);
      await supabase.from("hotel_tables").update({ status: "free" }).eq("hotel_id", hotel.id).eq("table_name", shiftFrom);
      showToast(`${shiftFrom} + ${shiftTo} मर्ज केले ✅`);
    } else {
      await supabase.from("orders").update({ table_name: shiftTo }).eq("hotel_id", hotel.id).eq("table_name", shiftFrom).neq("pay_status", "paid");
      await supabase.from("hotel_tables").update({ status: "free" }).eq("hotel_id", hotel.id).eq("table_name", shiftFrom);
      await supabase.from("hotel_tables").update({ status: nextStatus }).eq("hotel_id", hotel.id).eq("table_name", shiftTo);
      showToast(`${shiftFrom} → ${shiftTo} शिफ्ट केले ✅`);
    }
    setShiftFrom(null);
    setShiftTo("");
    refreshAll(hotel.id);
  }

  function handleImageUpload(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 240;
        canvas.height = 240;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, 240, 240);
          setDImg(canvas.toDataURL("image/jpeg", 0.78));
        }
      };
      img.src = String(e.target?.result || "");
    };
    reader.readAsDataURL(file);
  }

  function handleGalleryUpload(file: File, slot: 1 | 2) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 320;
        canvas.height = 320;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, 320, 320);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
          if (slot === 1) setGalUrl1(dataUrl);
          else setGalUrl2(dataUrl);
        }
      };
      img.src = String(e.target?.result || "");
    };
    reader.readAsDataURL(file);
  }

  function handleUpiScannerUpload(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 520;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setUpiScannerImg(canvas.toDataURL("image/jpeg", 0.86));
          showToast("UPI Scanner फोटो निवडला — आता 'सेव्ह करा' दाबा ✅");
        }
      };
      img.src = String(e.target?.result || "");
    };
    reader.readAsDataURL(file);
  }

  function handleBrandLogoUpload(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 240;
        canvas.height = 240;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, 240, 240);
          setBrandLogoInput(canvas.toDataURL("image/jpeg", 0.85));
          showToast("हॉटेल फोटो निवडला — आता 'सेव्ह करा' दाबा ✅");
        }
      };
      img.src = String(e.target?.result || "");
    };
    reader.readAsDataURL(file);
  }

  async function saveDish() {
    if (!dNameMr.trim() || !dFull) return;
    const payload = {
      hotel_id: hotel.id,
      name_mr: dNameMr.trim(),
      name_en: dNameEn.trim(),
      full_price: Number(dFull),
      half_price: dHalf ? Number(dHalf) : null,
      category: dCat,
      is_special: dSpecial,
      image_url: dImg || "/logo.jpg",
    };
    let savedId = editId;
    if (editId) {
      await supabase.from("menu_items").update(payload).eq("id", editId);
      showToast("पदार्थ अपडेट झाला ✅");
    } else {
      const { data } = await supabase.from("menu_items").insert(payload).select().single();
      savedId = data?.id || null;
      showToast("नवीन पदार्थ जोडला ✅");
    }
    if (savedId) {
      const nextSlots = { ...(hotel.settings?.dishSlots || {}), [savedId]: dSlot };
      const nextPreps = { ...(hotel.settings?.prepTimes || {}), [savedId]: dPrep.trim() };
      await updateHotelSettings({ dishSlots: nextSlots, prepTimes: nextPreps });
    }
    setEditId(null);
    setDNameMr("");
    setDNameEn("");
    setDFull("");
    setDHalf("");
    setDSpecial(false);
    setDSlot("all");
    setDImg("");
    setDPrep("");
    refreshAll(hotel.id);
  }

  function printThermalReceipt(o: any) {
    const w = window.open("", "_blank", "width=320,height=600");
    if (!w) return;
    const rows = (o.items || []).map((i: any) => `<tr><td>${i.name} x${i.qty}</td><td style="text-align:right">₹${Number(i.price) * Number(i.qty)}</td></tr>`).join("");
    w.document.write(`
      <html><body style="font-family:monospace;width:58mm;margin:0 auto;padding:8px;font-size:12px;">
        <h3 style="text-align:center;margin:0;">${hotel.name}</h3>
        <p style="text-align:center;margin:2px 0;">${o.table_name} | ${new Date(o.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
        <hr style="border-top:1px dashed #000;" />
        <table style="width:100%;font-size:12px;">${rows}</table>
        <hr style="border-top:1px dashed #000;" />
        <h4 style="display:flex;justify-content:space-between;margin:4px 0;"><span>TOTAL</span><span>₹${o.total}</span></h4>
        <p style="text-align:center;font-size:10px;">धन्यवाद! • TablePe</p>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  }

  async function addTable() {
    if (!newTable.trim()) return;
    await supabase.from("hotel_tables").upsert({ hotel_id: hotel.id, table_name: newTable.trim(), status: "free" }, { onConflict: "hotel_id,table_name" });
    setNewTable("");
    refreshAll(hotel.id);
    showToast("नवीन टेबल जोडले ✅");
  }

  async function saveSettings() {
    const nextPromo = { ...(hotel.promo_ad || { type: "text", url: "" }), enabled: promoEnabled, text: promoText };
    const nextSettings = {
      ...(hotel.settings || {}),
      upiScannerImg,
      sheetWebhookUrl: sheetUrl.trim(),
      timeSlots: {
        morning: { start: slotMorningStart, end: slotMorningEnd },
        afternoon: { start: slotNoonStart, end: slotNoonEnd },
        night: { start: slotNightStart, end: slotNightEnd },
      },
    };
    const { data } = await supabase
      .from("hotels")
      .update({ wifi_pass: wifiPass, upi_id: upiId, google_review_url: reviewUrl, promo_ad: nextPromo, settings: nextSettings })
      .eq("id", hotel.id)
      .select()
      .single();
    if (data) setHotel(data);
    showToast("सेटिंग्ज सेव्ह झाल्या ✅");
  }

  function exportCsv(onlyToday = true) {
    const list = onlyToday
      ? todayOrders
      : orders.filter((o) => o.status !== "cancelled" && new Date(o.created_at).getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = [["Date", "Time", "Table", "Dishes", "Total", "Mode", "Status", "WhatsApp"].join(",")];
    list.forEach((o) => {
      const dt = new Date(o.created_at);
      const dishes = (o.items || []).map((i: any) => `${i.name} x${i.qty}`).join(" | ").replace(/,/g, " ");
      rows.push([dt.toLocaleDateString("en-CA"), dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), o.table_name, `"${dishes}"`, o.total, o.pay_mode || "-", o.pay_status, o.whatsapp_number || "-"].join(","));
    });
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = onlyToday ? `tablepe_${todayStr}.csv` : `tablepe_30days_${todayStr}.csv`;
    a.click();
  }

  if (!hotel) {
    return (
      <>
      <RiftSplash variant="hotel" />
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#060b18] text-white">
        <div className="bg-slate-900/90 border border-purple-400/30 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4">
          <img src="/logo.jpg" alt="TablePe" className="w-20 h-20 rounded-2xl mx-auto shadow-lg ring-2 ring-pink-400/50" />
          <h1 className="text-xl font-black bg-gradient-to-r from-indigo-300 via-pink-300 to-amber-200 bg-clip-text text-transparent">Hotel Dashboard</h1>
          <p className="text-xs text-slate-300">तुमचा ४ किंवा ६ अंकी युनिक PIN टाका</p>
          <input key={err ? `err-${err}` : "ok"} type="password" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === "Enter" && loginWithPin()} placeholder="••••" className={`${err ? "tp-pin-shake border-red-500" : "border-slate-700"} w-full text-center tracking-[0.5em] text-2xl font-bold border border-slate-700 rounded-2xl py-2.5 text-white bg-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400`} />
          {err && <p className="text-xs text-red-400 font-bold">{err}</p>}
          <button onClick={() => loginWithPin()} className="w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-black py-3.5 rounded-2xl shadow-lg active:scale-95 transition-transform">अनलॉक करा</button>
          <p className="text-[11px] font-bold tracking-widest text-slate-500 pt-1">TablePe • {APP_VERSION}</p>
        </div>
      </div>
      </>
    );
  }

  const planMeta = PLAN_LIMITS[hotel.plan as keyof typeof PLAN_LIMITS] || PLAN_LIMITS.silver;
  const isDiamond = hotel.plan === "diamond";
  const isGoldOrDiamond = hotel.plan === "gold" || hotel.plan === "diamond";
  const isTimeMenuOn = isGoldOrDiamond && Boolean(hotel.settings?.timeMenu);
  const isCouponsOn = isGoldOrDiamond && Boolean(hotel.settings?.couponsEnabled);
  const isComboOn = Boolean(hotel.settings?.comboOffer);
  const isWifiOn = hotel.settings?.wifi !== false;
  const isReviewOn = Boolean(hotel.settings?.review);
  const isPromoOn = Boolean(hotel.promo_ad?.enabled);
  const isPrepTimeOn = Boolean(hotel.settings?.prepTime);
  const isWaiterLogOn = isGoldOrDiamond && Boolean(hotel.settings?.waiterLog);
  const todayExpData = hotel.settings?.dailyExpenses?.[todayStr] || { total: 0, items: [] };
  const todayExpItems: any[] = Array.isArray(todayExpData.items) ? todayExpData.items : [];
  const todayExpenseTotal = isDiamond
    ? todayExpItems.reduce((s: number, it: any) => s + Number(it.price || 0), 0) || Number(todayExpData.total || 0)
    : Number(todayExpData.total || 0);
  const netProfit = (cashTotal + onlineTotal) - todayExpenseTotal;
  const waiters: any[] = Array.isArray(hotel.settings?.waiters) ? hotel.settings.waiters : [];
  const sortedDates = Object.keys(monthHistory).sort((a, b) => b.localeCompare(a));
  const combos: any[] = hotel.settings?.combos || [];
  const coupons: any[] = hotel.settings?.coupons || [];

  const totalRev = cashTotal + onlineTotal;
  const cashPct = totalRev > 0 ? Math.round((cashTotal / totalRev) * 100) : 0;
  const onlinePct = totalRev > 0 ? 100 - cashPct : 0;
  const activeTablesCount = tables.filter((t) => t.status !== "free").length;
  const tablePct = tables.length > 0 ? Math.round((activeTablesCount / tables.length) * 100) : 0;
  const unpaidOrders = todayOrders.filter((o) => o.pay_status !== "paid");
  const waSummaryText = `📊 *${hotel.name} — आजचा हिशोब (${todayStr})*%0A• एकूण ऑर्डर्स: ${todayOrders.length}%0A• 💵 Cash: ₹${cashTotal}%0A• 📱 Online: ₹${onlineTotal}%0A• 💰 *एकूण कमाई: ₹${totalRev}*%0A• 🏆 Best-Seller: ${bestSeller}`;
  const cardCls = darkMode ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-gray-200 text-gray-900";
  const subCardCls = darkMode ? "bg-slate-800/80 border-slate-700 text-gray-100" : "bg-gray-50 border-gray-200 text-gray-900";
  const mutedCls = darkMode ? "text-slate-400" : "text-gray-500";
  const inputCls = darkMode ? "bg-slate-800 border-slate-700 text-white placeholder:text-slate-400" : "bg-white border-gray-300 text-gray-900";
  const planBadgeCls =
    hotel.plan === "diamond"
      ? "bg-gradient-to-r from-cyan-400 to-purple-500 text-slate-950"
      : hotel.plan === "gold"
      ? "bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950"
      : "bg-gradient-to-r from-slate-200 to-slate-400 text-slate-950";

  function toggleDarkMode() {
    const next = !darkMode;
    setDarkMode(next);
    try { localStorage.setItem("tablepe_dash_dark", next ? "1" : "0"); } catch {}
  }

  const isPremiumTab = tab === "premium";
  const isPremUnlocked = (k: string) => typeof hotel.settings?.premiumEnabled === "boolean" ? hotel.settings.premiumEnabled : Boolean(hotel.settings?.premiumUnlocked?.[k]);
  const isPremReady = (k: string) => Boolean(isPremUnlocked(k) && hotel.settings?.premiumActive?.[k]);

  return (
    <div className={`min-h-screen transition-colors duration-500 ${isPremiumTab ? "bg-[radial-gradient(ellipse_at_top,_rgba(251,191,36,0.22),_transparent_55%),linear-gradient(135deg,#09090b_0%,#1c1507_50%,#09090b_100%)] text-amber-50" : darkMode ? "bg-slate-950 text-white" : "bg-slate-100 text-gray-900"}`}>
    {isPremiumTab && <div key={sweepKey} className="tp-golden-sweep" />}
    <div className="relative z-10 max-w-5xl mx-auto p-3 sm:p-5 space-y-4 pb-20">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white text-sm font-bold px-4 py-2.5 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      {waLoading && (
        <div className="fixed inset-0 z-50 bg-emerald-950/95 text-white flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-12 h-12 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-lg font-extrabold">📲 WhatsApp उघडत आहे...</p>
          <p className="text-xs text-emerald-200">कृपया १ सेकंद थांबा</p>
        </div>
      )}

      {/* AI Help Guide Modal (Vibrant 2-Col Square Tiles + 1-Step Back + Report on Grid Only) */}
      {showGuide && (() => {
        const guideItems: [string, string, string, string, string][] = guideTab === "admin"
          ? [
              ["🔐", "PIN लॉगिन व स्विचर", "तुमच्या ४ किंवा ६ अंकी PIN ने डॅशबोर्ड उघडतो आणि काम झाल्यावर 'लॉक' बटणाने सुरक्षित बंद करता येतो. Diamond प्लॅन असल्यास वरच्या '▾ स्विच' बटनावर टॅप करून तुमची इतर हॉटेल्स एका क्लिकवर बदलता येतात.", "from-indigo-600/35 via-indigo-900/60 to-slate-900 border-indigo-400/70", "bg-indigo-500/30 border-indigo-300/50"],
              ["🎛️", "वरचे कंट्रोल बटन्स", "रात्री डोळ्यांना त्रास होऊ नये म्हणून '🌙 Dark' मोड वापरा. हॉटेल बंद असल्यास 'हॉटेल चालू/बंद' बटणाने ऑर्डर्स थांबवा आणि 'अलर्ट ON/OFF' ने रिंगटोन नियंत्रित करा.", "from-sky-500/35 via-cyan-900/60 to-slate-900 border-sky-400/70", "bg-sky-500/30 border-sky-300/50"],
              ["💰", "कमाई व WhatsApp हिशोब", "वरती आजची एकूण कमाई, Cash vs Online रक्कम आणि आज सर्वात जास्त विकलेली डिश (Best-Seller) दिसते. '📲 आजचा हिशोब WhatsApp वर पाठवा' दाबून संपूर्ण हिशोब पाठवता येतो.", "from-emerald-500/35 via-teal-900/60 to-slate-900 border-emerald-400/70", "bg-emerald-500/30 border-emerald-300/50"],
              ["📒", "खर्च वही व नफा", "आज भाजी, दूध, गॅस किंवा किराण्यावर झालेला खर्च टाका — लगेच तुमचा खरा निव्वळ नफा (कमाई − खर्च) आपोआप दिसतो.", "from-amber-500/35 via-amber-900/60 to-slate-900 border-amber-400/70", "bg-amber-500/30 border-amber-300/50"],
              ["🔔", "बाकी बिले व अलर्ट", "ज्या टेबल्सचे पैसे बाकी आहेत ते वरच्या पट्टीत दिसतात ('✅ Paid' दाबून क्लिअर करा). ग्राहकांचे पाणी/चमचा/बिल किंवा कमी स्टार तक्रार अलर्ट 'पूर्ण ✅' दाबून बंद करा.", "from-rose-500/35 via-pink-900/60 to-slate-900 border-rose-400/70", "bg-rose-500/30 border-rose-300/50"],
              ["🪑", "टेबल नकाशा व शिफ्ट", "हिरवा = मोकळा, पिवळा = ग्राहक बसलेले, लाल = ऑर्डर चालू. ग्राहक दुसऱ्या टेबलवर बसल्यास '🔄 शिफ्ट' ने ऑर्डर ट्रान्सफर करा. टेबल फ्री करताच त्या ग्राहकाच्या फोनवरील मेनूही आपोआप रीसेट होतो.", "from-orange-500/35 via-orange-900/60 to-slate-900 border-orange-400/70", "bg-orange-500/30 border-orange-300/50"],
              ["🔊", "आवाज, इतिहास व प्रिंट", "नवीन ऑर्डर आल्यावर मराठीत आवाज येतो. Diamond मध्ये '📅 १ महिना इतिहास' टॅबवर ३० दिवसांचा डेटा, Google Sheet CSV आणि 58mm थर्मल प्रिंट मिळते.", "from-violet-500/35 via-purple-900/60 to-slate-900 border-violet-400/70", "bg-violet-500/30 border-violet-300/50"],
              ["🍽️", "मेनू व कॉम्बो बिल्डर", "'🍽️ मेनू व कॉम्बो' टॅबमधून फोटोसह नवीन डिश जोडा, Full/Half दर बदला, एका क्लिकवर 'Out of Stock' करा आणि खास कॉम्बो पॅक बनवा.", "from-teal-500/35 via-emerald-900/60 to-slate-900 border-teal-400/70", "bg-teal-500/30 border-teal-300/50"],
              ["📱", "टेबल्स व QR कोड", "'🪑 टेबल्स व QR' टॅबमध्ये नवीन टेबल नंबर जोडून प्रत्येक टेबलचा QR कोड PNG मध्ये डाउनलोड करा आणि टेबलवर लावा.", "from-blue-500/35 via-blue-900/60 to-slate-900 border-blue-400/70", "bg-blue-500/30 border-blue-300/50"],
              ["🚫", "GPS गार्ड व ब्लॉक", "फेक ऑर्डर्स रोखण्यासाठी '🚫 ब्लॉक' टॅबमधून चुकीच्या डिव्हाइसला १ तास / २४ तास / ७ दिवस किंवा कायमचे ब्लॉक करा.", "from-red-500/35 via-red-900/60 to-slate-900 border-red-400/70", "bg-red-500/30 border-red-300/50"],
              ["⚙️", "सेटिंग्ज, कूपन व थीम", "'⚙️ फीचर्स व सेटिंग्ज' मध्ये मेनू टायमिंग, डिस्काउंट कूपन, WiFi, UPI ID, Google Review लिंक आणि थीम (Winter इ.) बदला.", "from-fuchsia-500/35 via-purple-900/60 to-slate-900 border-fuchsia-400/70", "bg-fuchsia-500/30 border-fuchsia-300/50"],
            ]
          : [
              ["📲", "QR स्कॅन व भाषा", "ग्राहक कोणतेही अ‍ॅप डाउनलोड न करता QR स्कॅन करून मराठी, हिंदी किंवा English भाषा निवडतो आणि Dine-in किंवा Parcel निवडतो.", "from-purple-500/35 via-indigo-900/60 to-slate-900 border-purple-400/70", "bg-purple-500/30 border-purple-300/50"],
              ["📶", "WiFi व सर्व्हिस बटणे", "मेनूच्या वरच हॉटेलचा WiFi पासवर्ड, आजची ऑफर आणि १-टॅपने पाणी, नॅपकिन, चमचा किंवा बिल मागवायची बटणे दिसतात.", "from-sky-500/35 via-blue-900/60 to-slate-900 border-sky-400/70", "bg-sky-500/30 border-sky-300/50"],
              ["⚡", "१-टॅप Extra व कॉम्बो", "रोटी, भात किंवा ताक हवे असल्यास वरच्या 'झटपट Extra' पट्टीतून १ क्लिकमध्ये जोडता येते. त्याखाली खास कॉम्बो पॅक दिसतात.", "from-amber-500/35 via-orange-900/60 to-slate-900 border-amber-400/70", "bg-amber-500/30 border-amber-300/50"],
              ["🔍", "सर्च व फिल्टर", "नाव सर्च करून किंवा Veg / Non-Veg / थंडा फिल्टरने डिश शोधा. प्रत्येक डिशवर Full/Half किंमत, वेळ, तिखट लेव्हल व पार्सल पर्याय असतो.", "from-emerald-500/35 via-teal-900/60 to-slate-900 border-emerald-400/70", "bg-emerald-500/30 border-emerald-300/50"],
              ["🛒", "कार्ट व कुकिंग नोट", "खालील कार्ट बारवर टॅप करून कार्ट पहा, कुकिंग नोट लिहा आणि 'ऑर्डर बुक करा' दाबा. नंतरही डिश काढता किंवा ऑर्डर कॅन्सल करता येते.", "from-fuchsia-500/35 via-pink-900/60 to-slate-900 border-fuchsia-400/70", "bg-fuchsia-500/30 border-fuchsia-300/50"],
              ["🎟️", "कूपन व बिल स्प्लिट", "बिल भरताना डिस्काउंट कूपन कोड लावा किंवा १ ते ८ मित्रांमध्ये बिल वाटून प्रत्येकाचा वाटा लगेच पहा.", "from-violet-500/35 via-purple-900/60 to-slate-900 border-violet-400/70", "bg-violet-500/30 border-violet-300/50"],
              ["💳", "Cash / Online पेमेंट", "Cash किंवा Online निवडा. Online मध्ये UPI QR स्कॅन किंवा PhonePe/GPay थेट बटणाने पेमेंट पूर्ण करा.", "from-cyan-500/35 via-teal-900/60 to-slate-900 border-cyan-400/70", "bg-cyan-500/30 border-cyan-300/50"],
              ["⭐", "WhatsApp बिल व रिव्ह्यू", "पेमेंटनंतर WhatsApp बिल व PDF घ्या आणि १ ते ५ स्टार रेटिंग द्या — चांगल्या रेटिंगवर Google Review लिंक दिसते.", "from-yellow-500/35 via-amber-900/60 to-slate-900 border-yellow-400/70", "bg-yellow-500/30 border-yellow-300/50"],
            ];
        const selected = openGuideIdx !== null ? guideItems[openGuideIdx] : null;
        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4" onClick={() => { if (selected) setOpenGuideIdx(null); else setShowGuide(false); }}>
            <div className={`rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border overflow-hidden ${darkMode ? "bg-slate-950 border-purple-400/45 text-white" : "bg-slate-50 border-purple-300 text-gray-900"}`} onClick={(e) => e.stopPropagation()}>
              <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-fuchsia-950 text-white p-4 flex items-center justify-between">
                <div>
                  <h2 className="font-extrabold text-base">{selected ? `${selected[0]} ${selected[1]}` : "ℹ️ TablePe Information"}</h2>
                  <p className="text-xs text-purple-200">{selected ? "मागे जाण्यासाठी ← किंवा ✕ दाबा" : "कोणत्याही चौकोनी बॉक्सवर टॅप करा"}</p>
                </div>
                <button
                  onClick={() => { if (selected) setOpenGuideIdx(null); else setShowGuide(false); }}
                  className="bg-white/20 hover:bg-white/30 text-white font-black px-3 py-1.5 rounded-xl text-sm"
                >
                  {selected ? "←" : "✕"}
                </button>
              </div>

              {!selected && (
                <div className={`grid grid-cols-2 gap-2 p-3 border-b ${darkMode ? "border-slate-800 bg-slate-900" : "border-purple-100 bg-white"}`}>
                  <button
                    onClick={() => { setGuideTab("admin"); setOpenGuideIdx(null); }}
                    className={`py-2.5 rounded-xl text-sm font-extrabold transition ${guideTab === "admin" ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg" : darkMode ? "bg-slate-800 text-slate-300" : "bg-gray-100 text-gray-700"}`}
                  >
                    📊 अ‍ॅडमिन गाईड
                  </button>
                  <button
                    onClick={() => { setGuideTab("menu"); setOpenGuideIdx(null); }}
                    className={`py-2.5 rounded-xl text-sm font-extrabold transition ${guideTab === "menu" ? "bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white shadow-lg" : darkMode ? "bg-slate-800 text-slate-300" : "bg-gray-100 text-gray-700"}`}
                  >
                    🍽️ ऑर्डर मेनू गाईड
                  </button>
                </div>
              )}

              <div className="p-3.5 overflow-y-auto space-y-4">
                {selected ? (
                  <div className={`rounded-3xl p-6 border-2 bg-gradient-to-br ${selected[3]} text-white space-y-4 shadow-2xl`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`w-16 h-16 rounded-2xl border flex items-center justify-center text-4xl shadow-inner ${selected[4]}`}>{selected[0]}</span>
                      <button
                        type="button"
                        onClick={() => setOpenGuideIdx(null)}
                        className="px-4 py-2 rounded-xl text-xs font-black bg-white/15 hover:bg-white/25 text-white border border-white/25 shadow"
                      >
                        ← सर्व बॉक्सेस पहा
                      </button>
                    </div>
                    <h3 className="font-black text-xl tracking-tight">{selected[1]}</h3>
                    <p className="text-sm leading-relaxed text-white/95">{selected[2]}</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      {guideItems.map(([ico, title, , grad, iconBg], idx) => (
                        <button
                          key={title}
                          type="button"
                          onClick={() => setOpenGuideIdx(idx)}
                          className={`rounded-2xl p-4 border-2 bg-gradient-to-br ${grad} text-white flex flex-col items-center justify-center text-center gap-2 min-h-[122px] shadow-lg active:scale-95 transition-transform`}
                        >
                          <span className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shadow-inner ${iconBg}`}>{ico}</span>
                          <span className="font-extrabold text-xs leading-snug text-white drop-shadow-sm">{title}</span>
                          <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/20">माहिती पहा →</span>
                        </button>
                      ))}
                    </div>

                    {/* BIG Prominent Report Box — ONLY on main Info Grid, NOT inside an opened topic */}
                    <div className={`rounded-3xl p-5 border-2 space-y-3 shadow-lg ${darkMode ? "bg-gradient-to-br from-amber-950/75 to-orange-950/50 border-amber-400/80" : "bg-gradient-to-br from-amber-50 to-orange-50 border-amber-400"}`}>
                      <div className="flex items-center gap-3">
                        <span className="w-12 h-12 rounded-2xl bg-amber-400/25 border border-amber-400/70 flex items-center justify-center text-2xl shrink-0">⚠️</span>
                        <div>
                          <h3 className={`font-black text-base ${darkMode ? "text-amber-300" : "text-amber-950"}`}>अडचण आहे का? रिपोर्ट करा</h3>
                          <p className={`text-xs ${darkMode ? "text-amber-200/85" : "text-amber-900/80"}`}>येथे लिहिलेला मेसेज थेट मुख्य अ‍ॅडमिनकडे (HQ) जाईल</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {["ऑर्डर अडचण", "QR / मेनू एरर", "पेमेंट / बिल", "इतर"].map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setReportCategory(cat)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                              reportCategory === cat
                                ? "bg-amber-400 text-slate-950 border-amber-300 shadow"
                                : darkMode
                                ? "bg-slate-900/80 text-slate-200 border-slate-700"
                                : "bg-white text-gray-800 border-amber-200"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={reportText}
                        onChange={(e) => setReportText(e.target.value)}
                        rows={4}
                        placeholder="तुम्हाला येणारी अडचण किंवा तक्रार येथे सविस्तर लिहा..."
                        className={`w-full rounded-2xl p-3.5 text-sm border-2 focus:outline-none focus:ring-2 focus:ring-amber-400 ${darkMode ? "bg-slate-900 text-white border-amber-500/40 placeholder:text-slate-400" : "bg-white text-gray-900 border-amber-300"}`}
                      />
                      <button
                        type="button"
                        disabled={reportBusy || !reportText.trim()}
                        onClick={submitHotelReport}
                        className="w-full py-3.5 rounded-2xl text-sm font-black bg-gradient-to-r from-amber-400 via-orange-400 to-orange-500 text-slate-950 shadow-lg disabled:opacity-50 active:scale-[0.98] transition-transform"
                      >
                        {reportBusy ? "पाठवत आहे..." : "📩 मुख्य अ‍ॅडमिनला रिपोर्ट पाठवा"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

            {/* Quick ⚠️ Report Modal accessible from main Dashboard header */}
      {showReportModal && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !reportBusy && setShowReportModal(false)}>
          <div className={`rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border-2 ${darkMode ? "bg-slate-950 border-amber-400/70 text-white" : "bg-white border-amber-400 text-gray-900"}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-black text-base flex items-center gap-2">⚠️ अडचण रिपोर्ट करा</h2>
              <button onClick={() => setShowReportModal(false)} className={`px-2.5 py-1 rounded-xl text-xs font-black ${darkMode ? "bg-slate-800 text-slate-200" : "bg-gray-100 text-gray-700"}`}>✕</button>
            </div>
            <p className={`text-xs ${darkMode ? "text-slate-300" : "text-gray-600"}`}>हॉटेल: <b>{hotel.name}</b> • तुमचा रिपोर्ट तारीख व वेळेसह मुख्य अ‍ॅडमिनला (HQ) दिसेल.</p>
            <div className="flex flex-wrap gap-1.5">
              {["ऑर्डर अडचण", "QR / मेनू एरर", "पेमेंट / बिल", "इतर"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setReportCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                    reportCategory === cat
                      ? "bg-amber-500 text-slate-950 border-amber-400"
                      : darkMode
                      ? "bg-slate-900 text-slate-300 border-slate-700"
                      : "bg-gray-50 text-gray-700 border-gray-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <textarea
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              rows={4}
              placeholder="काय अडचण येत आहे ते येथे सविस्तर लिहा..."
              className={`w-full rounded-xl p-3 text-xs border focus:outline-none focus:ring-2 focus:ring-amber-400 ${darkMode ? "bg-slate-900 text-white border-slate-700" : "bg-gray-50 text-gray-900 border-gray-200"}`}
            />
            <button
              type="button"
              disabled={reportBusy || !reportText.trim()}
              onClick={submitHotelReport}
              className="w-full py-2.5 rounded-xl text-sm font-black bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow disabled:opacity-50"
            >
              {reportBusy ? "पाठवत आहे..." : "📩 रिपोर्ट पाठवा"}
            </button>
          </div>
        </div>
      )}

            {/* Instagram-style Multi-Hotel Switcher Modal (Diamond) */}
      {showSwitcher && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3 text-gray-900 shadow-2xl">
            <div className="flex justify-between items-center">
              <h2 className="font-extrabold text-base">🏨 तुमची हॉटेल्स (स्विच करा)</h2>
              <button onClick={() => setShowSwitcher(false)} className="text-gray-500 font-bold text-base">✕</button>
            </div>
            <div className="space-y-2">
              {linkedHotels.map((lh) => (
                <button
                  key={lh.id}
                  onClick={() => {
                    setShowSwitcher(false);
                    loginWithPin(lh.pin);
                  }}
                  className={`w-full p-3 rounded-xl border text-left flex items-center justify-between ${lh.id === hotel.id ? "bg-emerald-50 border-emerald-500 font-extrabold" : "bg-gray-50 font-bold"}`}
                >
                  <span className="text-sm">{lh.name}</span>
                  <span className="text-xs text-emerald-700">{lh.id === hotel.id ? "✅ चालू" : "स्विच करा →"}</span>
                </button>
              ))}
            </div>
            <div className="border-t pt-3 space-y-2">
              <p className="text-sm font-bold text-gray-600">+ दुसरे हॉटेल जोडा (PIN टाका)</p>
              <div className="flex gap-2">
                <input value={linkPin} onChange={(e) => setLinkPin(e.target.value)} placeholder="दुसऱ्या हॉटेलचा PIN" className="flex-1 border rounded-xl px-3 py-2 text-sm bg-white text-gray-900" />
                <button onClick={linkAnotherHotel} className="bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs">जोडा</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* #1 Premium Dark Neon Header + #3 Dark Toggle + #15 VIP Badge & Limit Bar */}
      <div className="bg-gradient-to-br from-slate-900 via-purple-950 to-indigo-950 text-white rounded-3xl p-4 sm:p-5 border border-purple-500/30 shadow-xl space-y-3">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <img src={hotel.logo_url || "/logo.jpg"} alt={hotel.name} className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-300/60 shadow-lg shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="inline-block max-w-full bg-slate-950/80 border border-amber-400/50 rounded-2xl px-3.5 py-1.5 shadow-inner">
                <h1 className="text-lg sm:text-2xl font-black text-amber-200 tracking-wide truncate">{hotel.name}</h1>
              </div>
              <p className="text-xs text-purple-200/85 mt-1">PIN: {hotel.pin} • TablePe Admin</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-xs font-black uppercase px-2.5 py-1 rounded-full shadow ${planBadgeCls}`}>
                {hotel.plan === "diamond" ? "💎" : hotel.plan === "gold" ? "🥇" : "🥈"} {planMeta.label}
              </span>
              {isDiamond && (
                <button onClick={() => setShowSwitcher(true)} className="text-xs font-extrabold bg-white/15 text-purple-100 px-3 py-1 rounded-full border border-white/25">
                  ▾ हॉटेल स्विच
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowReportModal(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-lg border border-amber-200 active:scale-95 transition-transform"
              >
                ⚠️ रिपोर्ट
              </button>
              <button
                onClick={() => setShowGuide(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-lg border border-white/30 active:scale-95 transition-transform"
              >
                ℹ️ Information
              </button>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={toggleDarkMode} className="px-3.5 py-2 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/20 text-white border border-white/15">
              {darkMode ? "☀️ Light" : "🌙 Dark"}
            </button>
            <button
              onClick={async () => {
                const next = !hotel.is_open;
                const { error } = await supabase.from("hotels").update({ is_open: next }).eq("id", hotel.id);
                if (error) {
                  showToast("स्टेटस अपडेट झाले नाही ❌");
                } else {
                  setHotel({ ...hotel, is_open: next });
                  showToast(next ? "हॉटेल ऑर्डर्स चालू केल्या 🟢" : "हॉटेल ऑर्डर्स बंद केल्या 🔴");
                }
              }}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold ${hotel.is_open ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/40" : "bg-red-500/25 text-red-200 border border-red-400/40"}`}
            >
              {hotel.is_open ? "🟢 हॉटेल चालू" : "🔴 हॉटेल बंद"}
            </button>
            <button
              onClick={async () => {
                const next = !hotel.ringtone_on;
                setHotel({ ...hotel, ringtone_on: next });
                await supabase.from("hotels").update({ ringtone_on: next }).eq("id", hotel.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold ${hotel.ringtone_on ? "bg-amber-400/25 text-amber-200 border border-amber-400/40" : "bg-white/10 text-gray-300"}`}
            >
              {hotel.ringtone_on ? "🔔 अलर्ट ON" : "🔕 अलर्ट OFF"}
            </button>
            <button onClick={() => setHotel(null)} className="bg-red-500/20 text-red-200 border border-red-400/30 font-bold px-3.5 py-2 rounded-xl text-sm">लॉक</button>
          </div>
        </div>
        <div className="bg-black/25 rounded-2xl px-3.5 py-2 border border-white/10 space-y-1.5">
          <div className="flex justify-between text-sm font-bold text-purple-100">
            <span>🪑 सक्रिय टेबल्स: {activeTablesCount} / {tables.length}</span>
            <span>{tablePct}% Occupied</span>
          </div>
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-pink-500 rounded-full transition-all duration-500" style={{ width: `${tablePct}%` }} />
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(isManagerMode
          ? ([["live", "📊 आजच्या ऑर्डर्स"], ["tables", "🪑 टेबल्स व QR"]] as [TabKey, string][])
          : ([
              ["live", "📊 आजच्या ऑर्डर्स"],
              ["history", "📅 १ महिना इतिहास (Diamond)"],
              ["menu", "🍽️ मेनू व कॉम्बो"],
              ["tables", "🪑 टेबल्स व QR"],
              ["blocked", `🚫 ब्लॉक (${(hotel.settings?.blockedDevices || []).length})`],
              ["settings", "⚙️ फीचर्स व सेटिंग्ज"],
              ["premium", "👑 Premium"],
            ] as [TabKey, string][])
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => { setTab(k); if (k === "premium") { setSweepKey((n) => n + 1); setPremSplashKey((n) => n + 1); } }}
            className={`px-4 py-2.5 rounded-xl text-sm font-extrabold whitespace-nowrap border transition-all ${
              k === "premium"
                ? tab === "premium"
                  ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-slate-950 border-yellow-200 shadow-lg shadow-amber-500/30"
                  : "bg-gradient-to-r from-amber-500/25 to-yellow-500/25 text-amber-300 border-amber-400/60"
                : tab === k
                ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-500 shadow"
                : darkMode
                ? "bg-slate-900 text-slate-200 border-slate-800"
                : "bg-white text-gray-800 border-gray-200"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === "live" && (
        <div key="tab-live" className="tp-tab-enter space-y-4">
          {isManagerMode && (
            <div className="bg-amber-100 border border-amber-400 text-amber-950 rounded-2xl px-4 py-2.5 text-xs font-extrabold">
              🔑 मॅनेजर मोड सुरू आहे — तुम्ही फक्त लाईव्ह ऑर्डर्स व टेबल्स सांभाळू शकता.
            </div>
          )}
          {/* #2 Colorful Gradient KPI Cards */}
          {!isManagerMode && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-gradient-to-br from-emerald-500 to-teal-700 text-white rounded-2xl p-4 shadow-md">
              <p className="text-sm text-emerald-100 font-extrabold">💰 आजची एकूण कमाई</p>
              <p className="text-3xl font-black mt-1"><CountUp value={totalRev} /></p>
            </div>
            <div className="bg-gradient-to-br from-sky-500 to-indigo-700 text-white rounded-2xl p-4 shadow-md">
              <p className="text-sm text-sky-100 font-extrabold">💵 Cash / 📱 Online</p>
              <p className="text-lg font-black mt-1.5">₹{cashTotal} | ₹{onlineTotal}</p>
            </div>
            <div className="bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl p-4 shadow-md">
              <p className="text-sm text-amber-100 font-extrabold">🏆 आजचा Best-Seller</p>
              <p className="text-base font-black mt-1.5 truncate">{bestSeller}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-600 to-fuchsia-700 text-white rounded-2xl p-4 shadow-md">
              <p className="text-sm text-purple-100 font-extrabold">📱 किचन डिव्हाइस</p>
              <p className="text-2xl font-black mt-1">{devices.length}</p>
            </div>
          </div>
          )}

          {/* #7 Cash vs Online Split Progress Bar + #14 1-Click WhatsApp Summary */}
          <div className={`rounded-2xl p-4 border space-y-2.5 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-extrabold">📊 पेमेंट प्रमाण: 💵 Cash {cashPct}% | 📱 Online {onlinePct}%</span>
              <button
                onClick={() => {
                  setWaLoading(true);
                  window.location.href = `whatsapp://send?text=${waSummaryText}`;
                  setTimeout(() => setWaLoading(false), 1800);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold px-4 py-2 rounded-xl shadow"
              >
                📲 आजचा हिशोब WhatsApp वर पाठवा
              </button>
            </div>
            <div className="w-full h-3 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex">
              <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${cashPct}%` }} />
              <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${onlinePct}%` }} />
            </div>
          </div>

          {/* #7 Daily Expense & Net Profit (All Plans; Itemized in Diamond) */}
          <div className={`rounded-2xl p-4 border space-y-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base">💸 आजचा खर्च व निव्वळ नफा (डायरी)</h2>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-sm font-black px-3 py-1.5 rounded-xl ${netProfit >= 0 ? "bg-emerald-500/20 text-emerald-600" : "bg-red-500/20 text-red-600"}`}>
                  नफा: ₹{netProfit} (कमाई ₹{totalRev} − खर्च ₹{todayExpenseTotal})
                </span>
                <button
                  onClick={() => setShowDiaryReport((v) => !v)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-3 py-1.5 rounded-xl shadow"
                >
                  {showDiaryReport ? "▲ रिपोर्ट बंद" : "📊 टॉप डिश व Z-Report"}
                </button>
              </div>
            </div>

            {showDiaryReport && (() => {
              const dishCounts: Record<string, number> = {};
              orders.forEach((o) => {
                (o.items || []).forEach((it: any) => {
                  const base = String(it.name || "").replace(/\s*\((Full|Half)\)/g, "").replace(/\s*\[Parcel\]/g, "").replace(/\s*🌶️.*$/g, "").trim();
                  if (!base) return;
                  dishCounts[base] = (dishCounts[base] || 0) + Number(it.qty || 1);
                });
              });
              const topDishes = Object.entries(dishCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
              const maxCnt = topDishes[0]?.[1] || 1;
              const slowDishes = menu.filter((m) => (dishCounts[m.name_mr] || 0) === 0).slice(0, 5);
              const cashRev = todayOrders.filter((o) => o.pay_status === "paid" && o.pay_mode === "cash").reduce((s, o) => s + Number(o.total || 0), 0);
              const onlineRev = todayOrders.filter((o) => o.pay_status === "paid" && o.pay_mode !== "cash").reduce((s, o) => s + Number(o.total || 0), 0);
              const zText = [
                `📊 *${hotel.name} — डेली क्लोजिंग Z-Report*`,
                `📅 तारीख: ${todayStr}`,
                `🧾 आजच्या ऑर्डर्स: ${todayOrders.length}`,
                `💵 रोख (Cash): ₹${cashRev}`,
                `📱 ऑनलाइन (UPI): ₹${onlineRev}`,
                `💰 एकूण कमाई: ₹${totalRev}`,
                `💸 आजचा खर्च: ₹${todayExpenseTotal}`,
                `✅ *निव्वळ नफा: ₹${netProfit}*`,
                topDishes.length > 0 ? `🔥 टॉप डिश: ${topDishes.slice(0, 3).map(([n, c]) => `${n} (${c})`).join(", ")}` : "",
              ].filter(Boolean).join("\n");
              return (
                <div className={`rounded-2xl p-3.5 border space-y-3 ${subCardCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-extrabold text-sm">🔥 टॉप ५ व 🐢 कमी चाललेल्या डिशेस (डायरी)</h3>
                    <div className="flex gap-1.5">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(zText)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="bg-emerald-600 text-white font-extrabold px-3 py-1.5 rounded-xl text-xs shadow"
                      >
                        📲 WhatsApp Z-Report
                      </a>
                      <button
                        onClick={() => { navigator.clipboard.writeText(zText); showToast("Z-Report कॉपी झाला ✅"); }}
                        className="bg-slate-800 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs"
                      >
                        📋 कॉपी
                      </button>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <p className="text-xs font-extrabold text-emerald-700">🔥 सर्वाधिक विक्री (Top 5)</p>
                      {topDishes.length === 0 ? (
                        <p className="text-xs opacity-60">अजून डेटा नाही.</p>
                      ) : (
                        topDishes.map(([dName, cnt]) => (
                          <div key={dName} className="space-y-0.5">
                            <div className="flex justify-between text-xs font-bold">
                              <span className="truncate">{dName}</span>
                              <span>{cnt} प्लेट</span>
                            </div>
                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" style={{ width: `${Math.round((cnt / maxCnt) * 100)}%` }} />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-extrabold text-rose-600">🐢 कमी / अजिबात न विकलेल्या डिशेस</p>
                      {slowDishes.length === 0 ? (
                        <p className="text-xs opacity-60">सर्व डिशेस विकल्या गेल्या आहेत! 🎉</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {slowDishes.map((m) => (
                            <span key={m.id} className="bg-rose-500/15 text-rose-700 border border-rose-300/50 px-2.5 py-1 rounded-lg text-xs font-bold">
                              {m.name_mr}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {!isDiamond ? (
              <div className="flex gap-2">
                <input
                  type="number"
                  value={simpleExp}
                  onChange={(e) => setSimpleExp(e.target.value)}
                  placeholder={`आजचा एकूण खर्च टाका (सध्या: ₹${todayExpenseTotal})`}
                  className={`flex-1 border rounded-xl px-3 py-2 text-sm ${inputCls}`}
                />
                <button
                  onClick={async () => {
                    if (!simpleExp) return;
                    const allExp = { ...(hotel.settings?.dailyExpenses || {}), [todayStr]: { total: Number(simpleExp), items: [] } };
                    await updateHotelSettings({ dailyExpenses: allExp }, "आजचा खर्च सेव्ह झाला ✅");
                    setSimpleExp("");
                  }}
                  className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs"
                >
                  सेव्ह करा
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input value={expName} onChange={(e) => setExpName(e.target.value)} placeholder="वस्तूचे नाव (उदा. साखर)" className={`border rounded-xl px-3 py-2 text-sm ${inputCls}`} />
                  <input value={expQty} onChange={(e) => setExpQty(e.target.value)} placeholder="प्रमाण (उदा. 2 kg)" className={`border rounded-xl px-3 py-2 text-sm ${inputCls}`} />
                  <input type="number" value={expPrice} onChange={(e) => setExpPrice(e.target.value)} placeholder="रक्कम (₹)" className={`border rounded-xl px-3 py-2 text-sm ${inputCls}`} />
                  <button
                    onClick={async () => {
                      if (!expName.trim() || !expPrice) return;
                      const nextItems = [...todayExpItems, { id: Date.now().toString(), name: expName.trim(), qty: expQty.trim() || "-", price: Number(expPrice) }];
                      const nextTotal = nextItems.reduce((s, x) => s + Number(x.price || 0), 0);
                      const allExp = { ...(hotel.settings?.dailyExpenses || {}), [todayStr]: { total: nextTotal, items: nextItems } };
                      await updateHotelSettings({ dailyExpenses: allExp }, "खर्च नोंदवला ✅");
                      setExpName(""); setExpQty(""); setExpPrice("");
                    }}
                    className="bg-purple-700 text-white font-bold px-4 py-2 rounded-xl text-xs"
                  >
                    + खर्च जोडा
                  </button>
                </div>
                {todayExpItems.length > 0 && (
                  <div className="space-y-1.5">
                    {todayExpItems.map((ex: any) => (
                      <div key={ex.id} className={`border rounded-xl px-3 py-2 text-xs flex items-center justify-between ${subCardCls}`}>
                        <span className="font-bold">{ex.name} ({ex.qty}) — ₹{ex.price}</span>
                        <button
                          onClick={async () => {
                            const nextItems = todayExpItems.filter((x: any) => x.id !== ex.id);
                            const nextTotal = nextItems.reduce((s, x) => s + Number(x.price || 0), 0);
                            const allExp = { ...(hotel.settings?.dailyExpenses || {}), [todayStr]: { total: nextTotal, items: nextItems } };
                            await updateHotelSettings({ dailyExpenses: allExp }, "खर्च काढला ❌");
                          }}
                          className="text-red-600 font-black"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* #12 Quick Unpaid Bills Strip */}
          {unpaidOrders.length > 0 && (
            <div className={`rounded-2xl p-3.5 border-2 border-rose-400 space-y-2 ${darkMode ? "bg-rose-950/40 text-rose-100" : "bg-rose-50 text-rose-950"}`}>
              <h2 className="font-extrabold text-xs">⏳ बाकी असलेली बिले ({unpaidOrders.length})</h2>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {unpaidOrders.map((uo) => (
                  <div key={uo.id} className={`shrink-0 rounded-xl px-3 py-2 border flex items-center gap-2.5 text-sm font-bold ${cardCls}`}>
                    <span>{uo.table_name} • ₹{uo.total}</span>
                    <button onClick={() => freeTable(uo.table_name)} className="bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-xs font-extrabold">
                      ✅ Paid
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {requests.length > 0 && (
            <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 space-y-2">
              <h2 className="font-extrabold text-base text-amber-900">🔔 ग्राहकांच्या सर्व्हिस विनंत्या व रेटिंग अलर्ट ({requests.length})</h2>
              <div className="grid sm:grid-cols-2 gap-2">
                {requests.map((r) => {
                  const isLowRating = String(r.request_type || "").includes("तक्रार") || String(r.request_type || "").includes("1/5") || String(r.request_type || "").includes("2/5") || String(r.request_type || "").includes("3/5");
                  const ageMin = Math.floor((Date.now() - new Date(r.created_at).getTime()) / 60000);
                  const isTimerOver = isPremReady("waiterTimer") && ageMin >= 3;
                  return (
                    <div key={r.id} className={`rounded-xl p-3 border flex items-center justify-between gap-2 ${isLowRating || isTimerOver ? "bg-red-100 border-red-500 animate-pulse" : "bg-white"}`}>
                      <span className={`text-sm font-bold ${isLowRating || isTimerOver ? "text-red-900" : "text-gray-900"}`}>
                        {r.table_name}: {r.request_type} {isTimerOver && <span className="ml-1 bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full">⏱️ {ageMin}m उशीर!</span>}
                      </span>
                      <button onClick={async () => { setRequests((prev) => prev.filter((x) => x.id !== r.id)); await supabase.from("service_requests").update({ resolved: true }).eq("id", r.id); showToast("विनंती पूर्ण केली ✅"); }} className="bg-emerald-700 text-white text-xs font-bold px-2.5 py-1 rounded-lg shrink-0">पूर्ण ✅</button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* #4 Visual Color-Coded Live Table Map */}
          <div className={`rounded-2xl p-4 border space-y-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base">🪑 लाइव्ह टेबल नकाशा ({activeTablesCount}/{tables.length} Active)</h2>
              <div className="flex gap-2 text-[10px] font-bold">
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700">🟢 मोकळा</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700">🟡 बसलेले</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-700">🔴 ऑर्डर चालू</span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {tables.map((t) => {
                const tStyle =
                  t.status === "free"
                    ? darkMode ? "bg-emerald-950/60 border-emerald-700 text-emerald-200" : "bg-emerald-50 border-emerald-300 text-emerald-950"
                    : t.status === "ordered"
                    ? darkMode ? "bg-rose-950/60 border-rose-700 text-rose-200" : "bg-rose-50 border-rose-400 text-rose-950"
                    : darkMode ? "bg-amber-950/60 border-amber-700 text-amber-200" : "bg-amber-50 border-amber-400 text-amber-950";
                const tBadge = t.status === "free" ? "🟢 मोकळा" : t.status === "ordered" ? "🔴 ऑर्डर" : "🟡 बसले";
                return (
                  <div key={t.id} className={`p-3 rounded-2xl border-2 text-sm font-bold flex flex-col gap-2 shadow-sm ${tStyle}`}>
                    <div className="flex justify-between items-center">
                      <span className="text-base font-black">🪑 {t.table_name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/10">{tBadge}</span>
                    </div>
                    {hotel.settings?.activeTableLocks?.[t.table_name] && (
                      <div className="flex items-center justify-between text-[10px] bg-black/10 px-2 py-1 rounded-lg">
                        <span className="truncate font-bold">📱 {hotel.settings.activeTableLocks[t.table_name].name || "लॉक"}</span>
                        <button
                          onClick={async () => {
                            const nl = { ...(hotel.settings.activeTableLocks || {}) };
                            delete nl[t.table_name];
                            await updateHotelSettings({ activeTableLocks: nl }, `🔓 ${t.table_name} अनलॉक केले`);
                          }}
                          className="font-black underline ml-1 shrink-0"
                        >
                          अनलॉक
                        </button>
                      </div>
                    )}
                    {t.status !== "free" && (
                      <div className="flex gap-1.5">
                        <button onClick={() => freeTable(t.table_name)} className="flex-1 bg-slate-900 text-white py-1.5 rounded-xl text-xs font-extrabold shadow">Free करा</button>
                        {hotel.settings?.tableTransfer !== false && <button onClick={() => { setShiftFrom(t.table_name); setShiftTo(""); }} className="bg-indigo-600 text-white px-2.5 py-1.5 rounded-xl text-xs font-extrabold shadow">🔄 शिफ्ट</button>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {shiftFrom && (
              <div className={`border-2 border-indigo-400 rounded-xl p-3 flex flex-wrap items-center gap-2 ${subCardCls}`}>
                <span className="text-sm font-extrabold">🔄 {shiftFrom} मधून कोणत्या टेबलवर शिफ्ट / मर्ज करायचे?</span>
                <select value={shiftTo} onChange={(e) => setShiftTo(e.target.value)} className={`border rounded-xl px-2.5 py-1.5 text-sm ${inputCls}`}>
                  <option value="">टेबल निवडा</option>
                  {tables.filter((x) => x.table_name !== shiftFrom).map((x) => (
                    <option key={x.id} value={x.table_name}>{x.table_name} {x.status === "free" ? "(मोकळा - शिफ्ट)" : "(चालू - बिल मर्ज)"}</option>
                  ))}
                </select>
                <button onClick={executeShiftTable} className="bg-indigo-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs">शिफ्ट / मर्ज करा ✅</button>
                <button onClick={() => setShiftFrom(null)} className="bg-gray-300 text-gray-900 font-bold px-3 py-1.5 rounded-xl text-xs">रद्द</button>
              </div>
            )}
          </div>

          {(() => {
            const parcelOrders = todayOrders.filter((o) => Boolean(o.is_parcel) || (o.items || []).some((it: any) => String(it.name || "").includes("[Parcel]")));
            const menuOrders = todayOrders.filter((o) => !o.is_parcel && (o.items || []).some((it: any) => !String(it.name || "").includes("[Parcel]")));
            const activeOrders = orderSubTab === "parcel" ? parcelOrders : menuOrders;
            const visibleOrders = showAllOrders ? activeOrders : activeOrders.slice(0, 5);
            return (
              <div className={`rounded-2xl p-4 border space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="font-extrabold text-base">आजच्या ऑर्डर्स ({todayOrders.length})</h2>
                  <div className="flex bg-slate-100 rounded-xl p-1 gap-1 border">
                    <button
                      onClick={() => setOrderViewMode("list")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                        orderViewMode === "list" ? "bg-slate-900 text-white shadow" : "text-gray-700 hover:bg-white"
                      }`}
                    >
                      📋 लिस्ट
                    </button>
                    <button
                      onClick={() => setOrderViewMode("kitchen")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                        orderViewMode === "kitchen" ? "bg-orange-500 text-white shadow" : "text-gray-700 hover:bg-white"
                      }`}
                    >
                      🍳 किचन बोर्ड (Live)
                    </button>
                  </div>
                </div>
                {orderViewMode === "kitchen" && (() => {
                  const roundMap: Record<string, number> = {};
                  const tableCounters: Record<string, number> = {};
                  [...todayOrders].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()).forEach((ord) => {
                    const tn = ord.table_name || "Table";
                    tableCounters[tn] = (tableCounters[tn] || 0) + 1;
                    roundMap[ord.id] = tableCounters[tn];
                  });
                  const liveActive = activeOrders.filter((o) => o.status !== "cancelled" && o.status !== "completed");
                  const cols = [
                    { key: "pending", title: "1️⃣ नवीन (New)", bg: "bg-amber-50 border-amber-300", badge: "bg-amber-500 text-slate-950", next: "preparing", nextLabel: "बनवायला सुरू करा →" },
                    { key: "preparing", title: "2️⃣ बनत आहे (Cooking)", bg: "bg-sky-50 border-sky-300", badge: "bg-sky-600 text-white", next: "ready", nextLabel: "तयार आहे ✅" },
                    { key: "ready", title: "3️⃣ तयार (Ready)", bg: "bg-emerald-50 border-emerald-300", badge: "bg-emerald-600 text-white", next: "completed", nextLabel: "Serve / पूर्ण ✓" },
                  ];
                  return (
                    <div className="grid md:grid-cols-3 gap-3 pt-1">
                      {cols.map((col) => {
                        const colOrders = liveActive.filter((o) => (o.status || "pending") === col.key);
                        return (
                          <div key={col.key} className={`rounded-2xl p-3 border-2 space-y-2.5 ${col.bg}`}>
                            <div className="flex items-center justify-between">
                              <span className="font-black text-xs text-gray-900">{col.title}</span>
                              <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${col.badge}`}>{colOrders.length}</span>
                            </div>
                            {colOrders.length === 0 && (
                              <p className="text-[11px] text-gray-500 italic py-4 text-center">कोणतीही ऑर्डर नाही</p>
                            )}
                            {colOrders.map((ko) => {
                              const mins = Math.max(0, Math.floor((Date.now() - new Date(ko.created_at).getTime()) / 60000));
                              return (
                                <div key={ko.id} className="bg-white rounded-xl p-3 border shadow-sm space-y-2 text-gray-900">
                                  <div className="flex items-center justify-between gap-1">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="font-black text-sm truncate">{ko.table_name}</span>
                                      <span className="text-[10px] font-black bg-slate-900 text-amber-300 px-1.5 py-0.5 rounded-md shrink-0">
                                        Round {roundMap[ko.id] || 1}
                                      </span>
                                    </div>
                                    <span className="text-[10px] font-bold text-gray-500 shrink-0">{mins}m</span>
                                  </div>
                                  <div className="space-y-0.5 text-xs">
                                    {(ko.items || []).map((it: any, ii: number) => (
                                      <div key={ii} className="flex items-start justify-between gap-1">
                                        <span className="font-bold">{it.qty}× {it.name}</span>
                                      </div>
                                    ))}
                                  </div>
                                  {ko.cooking_note && (
                                    <p className="text-[10px] bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 text-amber-900 font-semibold truncate">
                                      {ko.cooking_note}
                                    </p>
                                  )}
                                  <button
                                    onClick={async () => {
                                      await supabase.from("orders").update({ status: col.next }).eq("id", ko.id);
                                      refreshAll(hotel.id);
                                      showToast(`${ko.table_name} → ${col.next.toUpperCase()} ✅`);
                                    }}
                                    className="w-full bg-slate-900 hover:bg-emerald-700 text-white font-black text-xs py-2 rounded-xl transition-colors"
                                  >
                                    {col.nextLabel}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => { setOrderSubTab("menu"); setShowAllOrders(false); }}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all ${
                      orderSubTab === "menu"
                        ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg"
                        : darkMode ? "bg-slate-800 text-slate-300 border border-slate-700" : "bg-emerald-50 text-emerald-900 border border-emerald-200"
                    }`}
                  >
                    🍽️ मेनू ऑर्डर ({menuOrders.length})
                  </button>
                  <button
                    onClick={() => { setOrderSubTab("parcel"); setShowAllOrders(false); }}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all ${
                      orderSubTab === "parcel"
                        ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg"
                        : darkMode ? "bg-slate-800 text-slate-300 border border-slate-700" : "bg-amber-50 text-amber-900 border border-amber-200"
                    }`}
                  >
                    📦 पार्सल ऑर्डर ({parcelOrders.length})
                  </button>
                </div>

                {orderViewMode === "list" && (
                <>
                {activeOrders.length === 0 && (
                  <p className={`text-sm ${mutedCls}`}>
                    {orderSubTab === "parcel" ? "आज अजून पार्सल ऑर्डर आलेली नाही." : "आज अजून टेबल मेनू ऑर्डर आलेली नाही."}
                  </p>
                )}

                <div className="space-y-2.5">
                  {visibleOrders.map((o) => {
                    const rawItems = o.items || [];
                    const filteredItems = orderSubTab === "parcel"
                      ? (o.is_parcel ? rawItems : rawItems.filter((it: any) => String(it.name || "").includes("[Parcel]")))
                      : rawItems.filter((it: any) => !String(it.name || "").includes("[Parcel]"));
                    const itemsToShow = filteredItems.length > 0 ? filteredItems : rawItems;
                    const isExp = Boolean(expandedOrderIds[o.id]);
                    const shownItems = isExp ? itemsToShow : itemsToShow.slice(0, 3);
                    return (
                      <div key={o.id} className={`tp-order-in border rounded-xl p-3.5 text-sm space-y-2 ${subCardCls}`}>
                        {(() => {
                          const meta = hotel.settings?.orderMeta?.[o.id] || {};
                          const parsedNameMatch = String(o.cooking_note || "").match(/\[नाव:\s*([^\]]+)\]/);
                          const displayCust = meta.custName || (parsedNameMatch ? parsedNameMatch[1] : "");
                          const isLargeUnverified = Boolean(meta.needsVerify && !meta.verified);
                          return (
                            <>
                              <div className="flex justify-between font-extrabold gap-2">
                                <span>{o.table_name} • ₹{o.total} ({o.pay_status === "paid" ? `Paid - ${o.pay_mode}` : "Pending"})</span>
                                <span className={`text-xs shrink-0 ${mutedCls}`}>{new Date(o.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                              </div>
                              {(displayCust || meta.deviceId || isLargeUnverified) && (
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                  {displayCust && <span className="bg-emerald-500/15 text-emerald-700 font-bold px-2 py-0.5 rounded-full">👤 {displayCust}</span>}
                                  {meta.deviceId && <span className="bg-slate-500/15 text-slate-600 font-mono px-2 py-0.5 rounded-full">{String(meta.deviceId).slice(0, 9)}</span>}
                                  {isLargeUnverified && (
                                    <span className="bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full animate-pulse">
                                      ⚠️ मोठी ऑर्डर — आधी कन्फर्म करा
                                    </span>
                                  )}
                                </div>
                              )}
                            </>
                          );
                        })()}
                        <div className="space-y-1 text-xs opacity-90">
                          {shownItems.map((i: any, idx: number) => (
                            <div key={idx} className="flex justify-between">
                              <span>• {i.name} × {i.qty}</span>
                              <span className="font-bold">₹{Number(i.price || 0) * Number(i.qty || 1)}</span>
                            </div>
                          ))}
                        </div>
                        {itemsToShow.length > 3 && (
                          <button
                            onClick={() => setExpandedOrderIds((prev) => ({ ...prev, [o.id]: !isExp }))}
                            className="text-xs font-extrabold text-amber-400 hover:underline flex items-center gap-1"
                          >
                            {isExp ? "▲ कमी पहा (Show Less)" : `▼ +${itemsToShow.length - 3} अजून आयटम पहा (See More)`}
                          </button>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {o.whatsapp_number && (
                            <a
                              href={`https://wa.me/91${o.whatsapp_number.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`${hotel.name} बिल: ₹${o.total}. धन्यवाद!`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block bg-emerald-600 text-white font-bold px-3 py-1 rounded-lg text-xs"
                            >
                              📲 WhatsApp बिल पाठवा ({o.whatsapp_number})
                            </a>
                          )}
                          {isDiamond && hotel.settings?.thermalPrint && (
                            <button onClick={() => printThermalReceipt(o)} className="bg-slate-900 text-white font-bold px-3 py-1 rounded-lg text-xs">
                              🖨️ Thermal Print (58mm)
                            </button>
                          )}
                          {hotel.settings?.orderMeta?.[o.id]?.needsVerify && !hotel.settings?.orderMeta?.[o.id]?.verified && (
                            <button onClick={() => verifyLargeOrder(o.id)} className="bg-amber-400 text-slate-950 font-black px-3 py-1 rounded-lg text-xs">
                              ✅ मोठी ऑर्डर मंजूर करा
                            </button>
                          )}
                          {hotel.settings?.orderMeta?.[o.id]?.deviceId && (
                            <button
                              onClick={() =>
                                setBlockTarget({
                                  orderId: o.id,
                                  deviceId: hotel.settings.orderMeta[o.id].deviceId,
                                  custName: hotel.settings.orderMeta[o.id].custName || "अज्ञात ग्राहक",
                                  tableName: o.table_name,
                                })
                              }
                              className="bg-red-600/15 hover:bg-red-600 hover:text-white text-red-700 border border-red-300 font-bold px-3 py-1 rounded-lg text-xs transition"
                            >
                              🚫 ब्लॉक करा
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                </>
                )}
                {orderViewMode === "list" && activeOrders.length > 5 && (
                  <button
                    onClick={() => setShowAllOrders((v) => !v)}
                    className={`w-full py-2 rounded-xl text-xs font-black border ${darkMode ? "bg-slate-800 text-amber-300 border-slate-700" : "bg-gray-100 text-gray-800 border-gray-300"}`}
                  >
                    {showAllOrders ? "▲ कमी ऑर्डर्स पहा" : `▼ सर्व ${activeOrders.length} ऑर्डर्स पहा (See More)`}
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {tab === "history" && (
        <div className={`rounded-2xl p-4 sm:p-5 border space-y-4 ${cardCls}`}>
          {!isDiamond ? (
            <div className="text-center py-8 space-y-2">
              <div className="text-4xl">💎</div>
              <h2 className="font-extrabold text-base text-gray-900">१ महिन्याचा तारीख व वेळेनुसार इतिहास (Diamond Plan)</h2>
              <p className="text-sm text-gray-600 max-w-md mx-auto">
                सध्या तुमचा <b>{planMeta.label}</b> प्लॅन आहे (रोज २४ तासांनंतर ऑर्डर रीसेट होतात). मागील ३० दिवसांचा तारीखनुसार डेटा, कोणत्या वेळी कोणती डिश गेली आणि Google Sheet सेव्हसाठी Diamond प्लॅन निवडा.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-extrabold text-base text-gray-900">📅 १ महिन्याचा तारीख व वेळेनुसार डेटा (Diamond)</h2>
                  <p className="text-sm text-gray-500">कोणत्याही तारखेवर क्लिक करून त्या दिवसाची एकूण कमाई व वेळेनुसार डिश पहा.</p>
                </div>
                <button onClick={() => exportCsv(false)} className="bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs">
                  📊 30-Days Google Sheet CSV
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {sortedDates.length === 0 && <p className="text-sm text-gray-500 col-span-full">मागील ३० दिवसांत अजून ऑर्डर नाहीत.</p>}
                {sortedDates.map((dStr) => {
                  const info = monthHistory[dStr];
                  const active = selectedDate === dStr;
                  return (
                    <button
                      key={dStr}
                      onClick={() => setSelectedDate(dStr)}
                      className={`p-3 rounded-xl border text-left space-y-1 ${active ? "bg-purple-700 text-white border-purple-700" : "bg-gray-50 text-gray-900"}`}
                    >
                      <div className="text-sm font-extrabold">{dStr}</div>
                      <div className="text-base font-black">₹{info.total}</div>
                      <div className={`text-[10px] ${active ? "text-purple-100" : "text-gray-500"}`}>{info.orders.length} ऑर्डर्स</div>
                    </button>
                  );
                })}
              </div>

              {monthHistory[selectedDate] && (
                <div className="border-t pt-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-purple-50 border border-purple-200 rounded-xl p-3">
                    <span className="text-sm font-extrabold text-purple-950">तारीख: {selectedDate}</span>
                    <span className="text-sm font-extrabold text-emerald-800">
                      💵 Cash: ₹{monthHistory[selectedDate].cash} | 📱 Online: ₹{monthHistory[selectedDate].online} | एकूण: ₹{monthHistory[selectedDate].total}
                    </span>
                  </div>
                  {monthHistory[selectedDate].orders.map((o) => (
                    <div key={o.id} className="border rounded-xl p-3 text-xs bg-gray-50 space-y-1">
                      <div className="flex justify-between font-extrabold text-gray-900">
                        <span>⏰ {new Date(o.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })} • {o.table_name}</span>
                        <span className="text-emerald-700">₹{o.total} ({o.pay_mode || "Pending"})</span>
                      </div>
                      <p className="text-gray-700">{(o.items || []).map((i: any) => `${i.name} × ${i.qty}`).join(", ")}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === "menu" && (
        <div className="space-y-4">
          <div className={`rounded-3xl p-4 sm:p-5 border-2 shadow-lg space-y-4 ${darkMode ? "bg-slate-900 border-emerald-500/35 text-white" : "bg-white border-emerald-200 text-gray-900"}`}>
            <div className="flex items-center justify-between gap-2 border-b pb-3 border-emerald-500/20">
              <div>
                <h2 className="font-black text-base sm:text-lg">{editId ? "✏️ पदार्थ एडिट करा" : "🍽️ नवीन पदार्थ जोडा"}</h2>
                <p className={`text-xs ${mutedCls}`}>हॉटेलच्या डिजिटल मेनूवर आकर्षक फोटो आणि किमतीसह पदार्थ जोडा</p>
              </div>
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">Menu Studio</span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold opacity-85">पदार्थाचे नाव (मराठी)*</label>
                <input value={dNameMr} onChange={(e) => setDNameMr(e.target.value)} placeholder="उदा. पनीर बटर मसाला" className={`w-full border rounded-xl px-3 py-2.5 text-xs ${inputCls}`} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold opacity-85">English Name (ऐच्छिक)</label>
                <input value={dNameEn} onChange={(e) => setDNameEn(e.target.value)} placeholder="e.g. Paneer Butter Masala" className={`w-full border rounded-xl px-3 py-2.5 text-xs ${inputCls}`} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold opacity-85">Full किंमत (₹)*</label>
                <input type="number" value={dFull} onChange={(e) => setDFull(e.target.value)} placeholder="उदा. 220" className={`w-full border rounded-xl px-3 py-2.5 text-xs ${inputCls}`} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold opacity-85">Half किंमत (₹ - ऐच्छिक)</label>
                <input type="number" value={dHalf} onChange={(e) => setDHalf(e.target.value)} placeholder="उदा. 130" className={`w-full border rounded-xl px-3 py-2.5 text-xs ${inputCls}`} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold opacity-85">कॅटेगरी</label>
                <select value={dCat} onChange={(e) => setDCat(e.target.value as any)} className={`w-full border rounded-xl px-3 py-2.5 text-xs ${inputCls}`}>
                  <option value="veg">🟢 Veg</option>
                  <option value="nonveg">🔴 Non-Veg</option>
                  <option value="cold">🥤 थंडा (Cold Drinks)</option>
                </select>
              </div>
              {isTimeMenuOn && (
                <div className="space-y-1">
                  <label className="text-xs font-bold opacity-85">वेळेनुसार स्लॉट</label>
                  <select value={dSlot} onChange={(e) => setDSlot(e.target.value as any)} className={`w-full border rounded-xl px-3 py-2.5 text-xs ${inputCls}`}>
                    <option value="all">⏰ पूर्ण दिवस (All Day)</option>
                    <option value="morning">🌅 सकाळ (Breakfast)</option>
                    <option value="afternoon">☀️ दुपार (Lunch)</option>
                    <option value="night">🌙 रात्र (Dinner)</option>
                  </select>
                </div>
              )}
              {isPrepTimeOn && (
                <div className="space-y-1">
                  <label className="text-xs font-bold opacity-85">⏱️ तयार होण्याची वेळ (मिनिटे)</label>
                  <input type="number" value={dPrep} onChange={(e) => setDPrep(e.target.value)} placeholder="उदा. 15" className={`w-full border rounded-xl px-3 py-2.5 text-xs ${inputCls}`} />
                </div>
              )}
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-bold opacity-85">📸 पदार्थाचा फोटो (गॅलरीतून निवडा)</label>
                <div className="flex items-center gap-3">
                  <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])} className={`flex-1 border rounded-xl px-3 py-2 text-xs ${inputCls}`} />
                  {dImg && <img src={dImg} alt="Preview" className="w-11 h-11 rounded-xl object-cover border border-emerald-400 shrink-0" />}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className={`flex items-center gap-2 text-sm font-extrabold cursor-pointer ${darkMode ? "text-amber-300" : "text-amber-800"}`}>
                <input type="checkbox" checked={dSpecial} onChange={(e) => setDSpecial(e.target.checked)} className="w-4 h-4 accent-amber-400" /> ⭐ Chef&apos;s Special म्हणून दाखवा
              </label>
              <div className="flex gap-2">
                <button onClick={saveDish} className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black px-5 py-2.5 rounded-xl text-xs shadow-lg">
                  {editId ? "✅ पदार्थ अपडेट करा" : "+ पदार्थ जोडा"}
                </button>
                {editId && <button onClick={() => { setEditId(null); setDNameMr(""); setDFull(""); setDHalf(""); }} className="bg-gray-200 text-gray-800 font-bold px-4 py-2.5 rounded-xl text-xs">रद्द करा</button>}
              </div>
            </div>
          </div>

          {/* Combo / Thali Pack Builder */}
          {isComboOn && (
          <div className={`rounded-3xl p-4 sm:p-5 border-2 shadow-lg space-y-3.5 ${darkMode ? "bg-slate-900 border-amber-500/35 text-white" : "bg-white border-amber-200 text-gray-900"}`}>
            <div className="flex items-center justify-between gap-2 border-b pb-3 border-amber-500/20">
              <div>
                <h2 className="font-black text-base sm:text-lg">🍱 कॉम्बो / स्पेशल थाळी ऑफर जोडा</h2>
                <p className={`text-xs ${mutedCls}`}>हॉटेलची स्पेशल थाळी आणि कॉम्बो पॅक ग्राहकांना पहिल्या स्क्रीनवर दाखवा</p>
              </div>
              <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">Thali / Combo</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5">
              <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="उदा. स्पेशल चिकन थाळी" className={`border rounded-xl px-3 py-2.5 text-xs ${inputCls}`} />
              <input value={cItems} onChange={(e) => setCItems(e.target.value)} placeholder="पदार्थ (उदा. २ रोटी, रस्सा, भात)" className={`border rounded-xl px-3 py-2.5 text-xs ${inputCls}`} />
              <input type="number" value={cPrice} onChange={(e) => setCPrice(e.target.value)} placeholder="किंमत (₹)" className={`border rounded-xl px-3 py-2.5 text-xs ${inputCls}`} />
            </div>
            <button
              onClick={async () => {
                if (!cName.trim() || !cPrice) return;
                const nextCombos = [...combos, { id: Date.now().toString(), name: cName.trim(), items: cItems.trim(), price: Number(cPrice) }];
                await updateHotelSettings({ combos: nextCombos }, "कॉम्बो पॅक जोडला ✅");
                setCName(""); setCItems(""); setCPrice("");
              }}
              className="bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs shadow-lg"
            >
              + कॉम्बो / थाळी जोडा
            </button>
            {combos.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-2 pt-1">
                {combos.map((c: any) => (
                  <div key={c.id} className={`border rounded-xl p-2.5 flex items-center justify-between text-xs ${darkMode ? "bg-amber-950/40 border-amber-500/30 text-amber-100" : "bg-amber-50 border-amber-200 text-gray-900"}`}>
                    <div>
                      <div className="font-extrabold">{c.name} — ₹{c.price}</div>
                      <div className="opacity-75">{c.items}</div>
                    </div>
                    <button onClick={() => updateHotelSettings({ combos: combos.filter((x: any) => x.id !== c.id) }, "कॉम्बो काढला ❌")} className="bg-red-500/20 text-red-400 font-bold px-2.5 py-1 rounded-lg">Delete</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* #11 Photo-First Rich Menu Cards */}
          <div className="grid sm:grid-cols-2 gap-3">
            {menu.map((m) => (
              <div key={m.id} className={`rounded-2xl p-3.5 border shadow-sm flex items-center gap-3.5 ${cardCls}`}>
                <img src={m.image_url || "/logo.jpg"} alt={m.name_mr} className="w-20 h-20 rounded-2xl object-cover border shrink-0 shadow-sm" />
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs">{m.category === "veg" ? "🟢" : m.category === "nonveg" ? "🔴" : "🥤"}</span>
                    <h4 className="font-extrabold text-base truncate">{m.name_mr}</h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="bg-emerald-500/15 text-emerald-600 font-black text-xs px-2 py-0.5 rounded-lg">
                      Full ₹{m.full_price} {m.half_price ? `• Half ₹${m.half_price}` : ""}
                    </span>
                    {m.is_special && <span className="bg-amber-400/25 text-amber-600 text-[10px] font-extrabold px-2 py-0.5 rounded-full">⭐ Special</span>}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button onClick={() => { setEditId(m.id); setDNameMr(m.name_mr); setDNameEn(m.name_en || ""); setDFull(String(m.full_price)); setDHalf(m.half_price ? String(m.half_price) : ""); setDCat(m.category); setDSpecial(m.is_special); setDSlot(hotel.settings?.dishSlots?.[m.id] || "all"); setDImg(m.image_url || ""); setDPrep(hotel.settings?.prepTimes?.[m.id] || ""); }} className="bg-amber-100 text-amber-900 px-2.5 py-1 rounded-lg text-xs font-bold">✏️ Edit</button>
                    <button
                      onClick={() => supabase.from("menu_items").update({ out_of_stock: !m.out_of_stock }).eq("id", m.id).then(() => refreshAll(hotel.id))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${m.out_of_stock ? "bg-red-600 text-white" : "bg-emerald-100 text-emerald-800"}`}
                    >
                      {m.out_of_stock ? "❌ Out of Stock" : "✅ In Stock"}
                    </button>
                    <button onClick={() => supabase.from("menu_items").delete().eq("id", m.id).then(() => refreshAll(hotel.id))} className="bg-red-100 text-red-700 px-2.5 py-1 rounded-lg text-xs font-bold">🗑️</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "tables" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border flex gap-2">
            <input value={newTable} onChange={(e) => setNewTable(e.target.value)} placeholder="उदा. Table 5 किंवा Garden 1" className="flex-1 border rounded-xl px-3 py-2 text-xs text-gray-900 bg-white" />
            <button onClick={addTable} className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs">+ टेबल जोडा</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {tables.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl p-4 border text-center space-y-2">
                <h4 className="font-extrabold text-base text-gray-900">{t.table_name}</h4>
                {tableQrs[t.id] && <img src={tableQrs[t.id]} alt={t.table_name} className="w-36 h-36 mx-auto border rounded-xl p-1" />}
                {tableQrs[t.id] && (
                  <a href={tableQrs[t.id]} download={`${hotel.name}_${t.table_name}_QR.png`} className="inline-block bg-slate-900 text-white font-bold px-4 py-2 rounded-xl text-xs">
                    ⬇️ Download QR
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Block Customer Duration Modal */}
      {blockTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setBlockTarget(null)}>
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-3 text-gray-900 shadow-2xl border-2 border-red-200" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-black text-base text-red-700">🚫 ग्राहक ब्लॉक करा</h3>
            <p className="text-xs text-gray-600">
              <b>{blockTarget.custName}</b> ({blockTarget.tableName}) • ID: <code className="bg-gray-100 px-1 rounded">{blockTarget.deviceId.slice(0, 9)}</code>
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
              {[
                ["1h", "१ तास"],
                ["24h", "आजचा दिवस (24h)"],
                ["7d", "७ दिवस"],
                ["perm", "कायमस्वरूपी"],
                ["custom", "कस्टम दिवस"],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  onClick={() => setBlockDuration(k as any)}
                  className={`py-2 px-2.5 rounded-xl border ${blockDuration === k ? "bg-red-600 text-white border-red-600" : "bg-gray-50 text-gray-800 border-gray-200"}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {blockDuration === "custom" && (
              <input
                type="number"
                min={1}
                value={blockCustomDays}
                onChange={(e) => setBlockCustomDays(e.target.value)}
                placeholder="किती दिवस ब्लॉक करायचे?"
                className="w-full border rounded-xl px-3 py-2 text-xs text-gray-900 bg-gray-50"
              />
            )}
            <input
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="कारण (उदा. फेक ऑर्डर / त्रास)"
              className="w-full border rounded-xl px-3 py-2 text-xs text-gray-900 bg-gray-50"
            />
            <div className="flex gap-2">
              <button onClick={() => setBlockTarget(null)} className="flex-1 py-2.5 rounded-xl bg-gray-200 text-gray-800 font-bold text-xs">रद्द</button>
              <button onClick={confirmBlockDevice} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-black text-xs">🚫 ब्लॉक पक्के करा</button>
            </div>
          </div>
        </div>
      )}

      {tab === "blocked" && (
        <div key="tab-blocked" className="tp-tab-enter space-y-3">
          <div className={`rounded-2xl p-4 border space-y-2 ${cardCls}`}>
            <h2 className="font-extrabold text-base">🚫 ब्लॉक केलेल्या ग्राहकांची यादी</h2>
            <p className={`text-xs ${mutedCls}`}>
              जेव्हा ग्राहक QR स्कॅन करून ऑर्डर करतो, तेव्हा त्याच्या ब्राउझरला एक युनिक ID मिळतो. ब्लॉक केल्यावर तो मोबाईल निवडलेल्या वेळेसाठी (किंवा कायमस्वरूपी) ऑर्डर करू शकत नाही.
            </p>
            {(hotel.settings?.blockedDevices || []).length === 0 ? (
              <p className={`text-xs py-4 text-center ${mutedCls}`}>सध्या कोणीही ग्राहक ब्लॉक नाही ✅</p>
            ) : (
              <div className="space-y-2 pt-1">
                {(hotel.settings.blockedDevices as any[]).map((b) => {
                  const expired = b.expiresAt && Number(b.expiresAt) < Date.now();
                  return (
                    <div key={b.id || b.deviceId} className={`border rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${subCardCls}`}>
                      <div className="space-y-0.5">
                        <div className="font-black text-sm flex items-center gap-1.5">
                          <span>👤 {b.custName || "अज्ञात ग्राहक"}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${expired ? "bg-emerald-500/20 text-emerald-700" : "bg-red-500/20 text-red-700"}`}>
                            {expired ? "वेळ संपली" : b.expiresAt ? `पर्यंत: ${new Date(Number(b.expiresAt)).toLocaleString()}` : "कायमस्वरूपी"}
                          </span>
                        </div>
                        <div className={`text-[11px] ${mutedCls}`}>
                          🪑 {b.tableName || "-"} • ID: <code>{String(b.deviceId || "").slice(0, 9)}</code> • कारण: {b.reason || "फेक ऑर्डर"}
                        </div>
                      </div>
                      <button onClick={() => unblockDevice(b.deviceId)} className="bg-emerald-600 text-white font-black px-3 py-1.5 rounded-xl text-xs">
                        ✅ अनब्लॉक करा
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "settings" && (() => {
        const sCard = darkMode
          ? "bg-slate-900/95 border border-slate-800 text-slate-100"
          : "bg-white border border-slate-200 text-slate-900 shadow-sm";
        const sRow = darkMode
          ? "bg-slate-900/90 hover:bg-slate-800/60"
          : "bg-white hover:bg-slate-50/80";
        const sDivider = darkMode ? "divide-slate-800" : "divide-slate-100";
        const sTitle = darkMode ? "text-white" : "text-slate-900";
        const sMuted = darkMode ? "text-slate-400" : "text-slate-500";
        const sInput = darkMode
          ? "bg-slate-950 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-500"
          : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-600";
        const sInlineBox = darkMode
          ? "bg-slate-950/70 border border-slate-800"
          : "bg-slate-50 border border-slate-200/80";
        const sIconBg = darkMode
          ? "bg-slate-800 border border-slate-700/80"
          : "bg-slate-100 border border-slate-200/70";
        const sSegWrap = darkMode
          ? "bg-slate-900 border border-slate-800"
          : "bg-slate-100 border border-slate-200";

        const Toggle = ({ on, onClick }: { on: boolean; onClick: () => void }) => (
          <button
            type="button"
            role="switch"
            aria-checked={on}
            onClick={onClick}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none ${
              on ? "bg-emerald-500" : darkMode ? "bg-slate-700" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform duration-200 ${
                on ? "translate-x-[22px]" : "translate-x-[3px]"
              }`}
            />
          </button>
        );

        return (
          <div key="tab-settings" className="tp-tab-enter space-y-3.5 pb-6">
            {/* Sleek Segmented Sub-Tab Bar */}
            <div className={`rounded-2xl p-1.5 ${sSegWrap}`}>
              <div className="flex gap-1 overflow-x-auto no-scrollbar">
                {[
                  { key: "security", label: "🛡️ सुरक्षा" },
                  { key: "payment", label: "💳 पेमेंट" },
                  { key: "features", label: "⚙️ फीचर्स" },
                  { key: "offers", label: "🎁 ऑफर्स" },
                  { key: "staff", label: "👨‍🍳 स्टाफ" },
                ].map((st) => {
                  const active = settingsSubTab === st.key;
                  return (
                    <button
                      key={st.key}
                      onClick={() => setSettingsSubTab(st.key as any)}
                      className={`shrink-0 flex-1 min-w-[76px] py-2 px-2.5 rounded-xl text-xs font-bold transition-all ${
                        active
                          ? darkMode
                            ? "bg-emerald-500 text-slate-950 shadow-sm font-extrabold"
                            : "bg-slate-900 text-white shadow-sm font-extrabold"
                          : darkMode
                          ? "text-slate-400 hover:text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1. सुरक्षा */}
            {settingsSubTab === "security" && (
              <div className="space-y-3">
                <div className={`rounded-2xl overflow-hidden ${sCard}`}>
                  <div className={`p-4 flex items-center justify-between gap-3 ${sRow}`}>
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${sIconBg}`}>🤝</div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`text-sm font-extrabold ${sTitle}`}>Shared Table Cart & 4-Digit Code</h3>
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400">NEW</span>
                        </div>
                        <p className={`text-xs mt-0.5 leading-relaxed ${sMuted}`}>
                          उशिरा आलेला मित्र 4-अंकी कोड टाकून त्याच टेबलच्या कार्टमध्ये जॉइन होतो व फेक ऑर्डर बंद होतात.
                        </p>
                      </div>
                    </div>
                    <Toggle
                      on={hotel.settings?.sharedCartEnabled !== false}
                      onClick={() => {
                        const nextVal = hotel.settings?.sharedCartEnabled === false;
                        updateHotelSettings({ sharedCartEnabled: nextVal }, nextVal ? "Shared Table Cart चालू ✅" : "Shared Table Cart बंद");
                      }}
                    />
                  </div>
                  <div className={`px-4 py-2.5 border-t text-[11px] font-semibold flex items-center justify-between ${darkMode ? "border-slate-800 bg-slate-950/50 text-slate-400" : "border-slate-100 bg-slate-50 text-slate-600"}`}>
                    <span>सक्रिय शेअर्ड टेबल्स</span>
                    <span className="font-extrabold text-emerald-500">{Object.keys(hotel.settings?.sharedCarts || {}).length} Active</span>
                  </div>
                </div>

                <div className={`rounded-2xl p-4 space-y-3.5 ${sCard}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0 ${sIconBg}`}>🛡️</div>
                      <div className="min-w-0">
                        <h3 className={`text-sm font-extrabold ${sTitle}`}>GPS Guard (Anti-Fake)</h3>
                        <p className={`text-xs mt-0.5 ${sMuted}`}>घरी बसून फेक Dine-in ऑर्डर थांबवा. पार्सलसाठी सूट राहील.</p>
                      </div>
                    </div>
                    <Toggle
                      on={Boolean(hotel.settings?.gpsGuardEnabled)}
                      onClick={() => updateHotelSettings({ gpsGuardEnabled: !hotel.settings?.gpsGuardEnabled }, !hotel.settings?.gpsGuardEnabled ? "GPS Guard चालू ✅" : "GPS Guard बंद")}
                    />
                  </div>

                  <div className={`rounded-xl p-3 space-y-3 ${sInlineBox}`}>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={`text-[11px] font-bold block mb-1 ${sMuted}`}>रेडियस (अंतर मर्यादा)</label>
                        <select value={gpsRadiusInput} onChange={(e) => setGpsRadiusInput(e.target.value)} className={`w-full border rounded-xl px-3 py-2 text-xs font-bold outline-none ${sInput}`}>
                          <option value="100">100 मीटर (लहान हॉटेल)</option>
                          <option value="250">250 मीटर (मध्यम)</option>
                          <option value="500">500 मीटर (शिफारस)</option>
                          <option value="1000">1000 मीटर (मोठे कॅम्पस)</option>
                        </select>
                      </div>
                      <div>
                        <label className={`text-[11px] font-bold block mb-1 ${sMuted}`}>मोठी ऑर्डर अलर्ट मर्यादा (₹)</label>
                        <input type="number" value={largeLimitInput} onChange={(e) => setLargeLimitInput(e.target.value)} placeholder="2000" className={`w-full border rounded-xl px-3 py-2 text-xs font-bold outline-none ${sInput}`} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button disabled={gpsDetecting} onClick={detectHotelGps} className={`flex-1 text-xs font-bold py-2.5 rounded-xl border transition ${darkMode ? "bg-slate-800 border-slate-700 text-emerald-400 hover:bg-slate-700" : "bg-slate-900 border-slate-900 text-white hover:bg-slate-800"}`}>
                        {gpsDetecting ? "लोकेशन शोधत आहे..." : "📍 Auto-Detect GPS"}
                      </button>
                      <button
                        onClick={() => updateHotelSettings({ gpsRadius: Number(gpsRadiusInput || 500), largeOrderLimit: Number(largeLimitInput || 2000) }, "सुरक्षा सेटिंग सेव्ह झाली ✅")}
                        className="px-5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold py-2.5 rounded-xl transition"
                      >
                        सेव्ह
                      </button>
                    </div>
                    {hotel.settings?.gpsLat && hotel.settings?.gpsLng && (
                      <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t ${darkMode ? "border-slate-800 text-slate-300" : "border-slate-200 text-slate-700"}`}>
                        <span className="font-mono">📍 {hotel.settings.gpsLat}, {hotel.settings.gpsLng}</span>
                        {hotel.settings?.gpsAccuracy !== undefined && (
                          <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${Number(hotel.settings.gpsAccuracy) <= 50 ? "bg-emerald-500/20 text-emerald-400" : Number(hotel.settings.gpsAccuracy) <= 150 ? "bg-amber-500/20 text-amber-400" : "bg-red-500/20 text-red-400"}`}>
                            ±{hotel.settings.gpsAccuracy}m
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 2. पेमेंट */}
            {settingsSubTab === "payment" && (
              <div className={`rounded-2xl p-4 space-y-4 ${sCard}`}>
                <div>
                  <h3 className={`text-sm font-extrabold ${sTitle}`}>💳 पेमेंट, UPI QR व Google Sheet</h3>
                  <p className={`text-xs mt-0.5 ${sMuted}`}>ऑनलाइन पेमेंट आणि रिपोर्ट सिंकची सेटिंग.</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className={`text-[11px] font-bold block mb-1 ${sMuted}`}>UPI ID</label>
                    <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="उदा. 9876543210@ybl" className={`w-full border rounded-xl px-3 py-2.5 text-xs font-semibold outline-none ${sInput}`} />
                  </div>
                  <div>
                    <label className={`text-[11px] font-bold block mb-1 ${sMuted}`}>Google Sheet Auto-Sync URL</label>
                    <input value={sheetUrl} onChange={(e) => setSheetUrl(e.target.value)} placeholder="https://script.google.com/macros/s/..." className={`w-full border rounded-xl px-3 py-2.5 text-xs font-semibold outline-none ${sInput}`} />
                  </div>
                  <div className={`rounded-xl p-3 space-y-2 ${sInlineBox}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${sTitle}`}>📸 हॉटेलचा UPI Scanner QR</span>
                      {upiScannerImg && (
                        <button type="button" onClick={() => setUpiScannerImg("")} className="text-[11px] font-bold text-red-400 hover:text-red-300">
                          काढा
                        </button>
                      )}
                    </div>
                    <p className={`text-[11px] ${sMuted}`}>PhonePe / GPay / Paytm बिझनेस QR फोटो अपलोड करा.</p>
                    <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && handleUpiScannerUpload(e.target.files[0])} className={`w-full border rounded-xl px-3 py-2 text-xs ${sInput}`} />
                    {upiScannerImg && (
                      <img src={upiScannerImg} alt="Hotel UPI Scanner" className="w-32 h-32 object-contain rounded-xl border border-slate-200 bg-white p-1.5" />
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button onClick={saveSettings} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-2.5 rounded-xl text-xs transition">सेव्ह करा</button>
                  <button onClick={() => exportCsv(true)} className={`px-4 font-bold py-2.5 rounded-xl text-xs border transition ${darkMode ? "bg-slate-800 border-slate-700 text-white hover:bg-slate-700" : "bg-slate-100 border-slate-200 text-slate-900 hover:bg-slate-200"}`}>
                    📥 CSV रिपोर्ट
                  </button>
                </div>
              </div>
            )}

            {/* 3. फीचर्स (Clean Grouped List — Apple / Linear Style) */}
            {settingsSubTab === "features" && (
              <div className="space-y-3">
                <div className={`rounded-2xl overflow-hidden ${sCard}`}>
                  <div className={`px-4 py-3 border-b ${darkMode ? "border-slate-800" : "border-slate-100"}`}>
                    <h3 className={`text-sm font-extrabold ${sTitle}`}>मेनू व ऑर्डरिंग फीचर्स</h3>
                    <p className={`text-[11px] mt-0.5 ${sMuted}`}>हवं ते फीचर चालू किंवा बंद करा — सेटिंग खाली लगेच उघडेल.</p>
                  </div>

                  <div className={`divide-y ${sDivider}`}>
                    {OPTIONAL_FEATURES.filter((f) => f.plans.includes(hotel.plan || "silver") && f.key !== "couponsEnabled" && f.key !== "waiterLog").map((f) => {
                      const defaultOn = ["waterService", "serviceBtns", "cookingNote", "upiLink", "wifi"].includes(f.key);
                      const isOn = hotel.settings?.[f.key] !== undefined ? Boolean(hotel.settings[f.key]) : defaultOn;
                      return (
                        <div key={f.key} className={`px-4 py-3.5 transition-colors ${sRow}`}>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 mt-0.5 ${sIconBg}`}>
                                {f.icon}
                              </div>
                              <div className="min-w-0">
                                <h4 className={`text-[13px] font-bold leading-snug ${sTitle}`}>{f.title}</h4>
                                <p className={`text-[11px] mt-0.5 leading-snug ${sMuted}`}>{f.desc}</p>
                              </div>
                            </div>
                            <Toggle on={isOn} onClick={() => toggleOptionalFeature(f.key)} />
                          </div>

                          {isOn && f.key === "wifi" && (
                            <div className={`mt-3 ml-12 rounded-xl p-2.5 flex gap-2 items-center ${sInlineBox}`}>
                              <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="WiFi पासवर्ड" className={`flex-1 min-w-0 border rounded-lg px-3 py-1.5 text-xs font-semibold outline-none ${sInput}`} />
                              <button onClick={saveSettings} className="shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs">सेव्ह</button>
                            </div>
                          )}

                          {isOn && f.key === "review" && (
                            <div className={`mt-3 ml-12 rounded-xl p-2.5 flex gap-2 items-center ${sInlineBox}`}>
                              <input value={reviewUrl} onChange={(e) => setReviewUrl(e.target.value)} placeholder="Google Review लिंक" className={`flex-1 min-w-0 border rounded-lg px-3 py-1.5 text-xs font-semibold outline-none ${sInput}`} />
                              <button onClick={saveSettings} className="shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs">सेव्ह</button>
                            </div>
                          )}

                          {isOn && f.key === "timeMenu" && (
                            <div className={`mt-3 ml-12 rounded-xl p-2.5 space-y-2 ${sInlineBox}`}>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                                <div className="flex items-center justify-between gap-1">
                                  <span className={`font-bold ${sTitle}`}>🌅 सकाळ</span>
                                  <div className="flex gap-1 items-center">
                                    <input type="time" value={slotMorningStart} onChange={(e) => setSlotMorningStart(e.target.value)} className={`border rounded px-1 py-0.5 text-[10px] ${sInput}`} />
                                    <input type="time" value={slotMorningEnd} onChange={(e) => setSlotMorningEnd(e.target.value)} className={`border rounded px-1 py-0.5 text-[10px] ${sInput}`} />
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-1">
                                  <span className={`font-bold ${sTitle}`}>☀️ दुपार</span>
                                  <div className="flex gap-1 items-center">
                                    <input type="time" value={slotNoonStart} onChange={(e) => setSlotNoonStart(e.target.value)} className={`border rounded px-1 py-0.5 text-[10px] ${sInput}`} />
                                    <input type="time" value={slotNoonEnd} onChange={(e) => setSlotNoonEnd(e.target.value)} className={`border rounded px-1 py-0.5 text-[10px] ${sInput}`} />
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-1">
                                  <span className={`font-bold ${sTitle}`}>🌙 रात्र</span>
                                  <div className="flex gap-1 items-center">
                                    <input type="time" value={slotNightStart} onChange={(e) => setSlotNightStart(e.target.value)} className={`border rounded px-1 py-0.5 text-[10px] ${sInput}`} />
                                    <input type="time" value={slotNightEnd} onChange={(e) => setSlotNightEnd(e.target.value)} className={`border rounded px-1 py-0.5 text-[10px] ${sInput}`} />
                                  </div>
                                </div>
                              </div>
                              <button onClick={saveSettings} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 rounded-lg text-xs">टायमिंग सेव्ह करा</button>
                            </div>
                          )}

                          {isOn && f.key === "tableTransfer" && (
                            <div className={`mt-3 ml-12 rounded-xl px-3 py-2 flex items-center justify-between gap-2 ${sInlineBox}`}>
                              <span className={`text-[11px] font-semibold ${sTitle}`}>ग्राहकांना मेनूवर टेबल बदलण्याची परवानगी</span>
                              <Toggle
                                on={Boolean(hotel.settings?.tableTransferPublic)}
                                onClick={() => updateHotelSettings({ tableTransferPublic: !hotel.settings?.tableTransferPublic }, !hotel.settings?.tableTransferPublic ? "पब्लिक टेबल शिफ्ट चालू ✅" : "पब्लिक टेबल शिफ्ट बंद")}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Festival Theme Selector */}
                <div className={`rounded-2xl p-4 space-y-3 ${sCard}`}>
                  <div>
                    <h3 className={`text-sm font-extrabold ${sTitle}`}>🎊 सण थीम (Festival Ambience)</h3>
                    <p className={`text-[11px] mt-0.5 ${sMuted}`}>मेनूवर सणाचे अ‍ॅनिमेटेड इफेक्ट्स निवडा.</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: "none", label: "बंद" },
                      { key: "diwali", label: "🪔 दिवाळी" },
                      { key: "winter", label: "❄️ थंडी" },
                      { key: "ganesh", label: "🌺 गणेशोत्सव" },
                      { key: "christmas", label: "🎄 ख्रिसमस" },
                      { key: "newyear", label: "✨ न्यू इयर" },
                    ].map((ft) => {
                      const active = (hotel.settings?.festivalTheme || "none") === ft.key;
                      return (
                        <button
                          key={ft.key}
                          onClick={() => updateHotelSettings({ festivalTheme: ft.key }, ft.key === "none" ? "सण थीम बंद केली" : `${ft.label} थीम चालू ✅`)}
                          className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                            active
                              ? "bg-emerald-600 text-white border-emerald-500 shadow-sm"
                              : darkMode
                              ? "bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-800"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {ft.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 4. ऑफर्स */}
            {settingsSubTab === "offers" && (
              <div className="space-y-3">
                <div className={`rounded-2xl p-4 space-y-3 ${sCard}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 ${sIconBg}`}>✨</div>
                      <div>
                        <h3 className={`text-sm font-extrabold ${sTitle}`}>आजची खास ऑफर (Promo)</h3>
                        <p className={`text-[11px] mt-0.5 ${sMuted}`}>मेनूवर ऑफर बॅनर दाखवा.</p>
                      </div>
                    </div>
                    <Toggle on={Boolean(hotel.promo_ad?.enabled)} onClick={togglePromoFeature} />
                  </div>
                  {Boolean(hotel.promo_ad?.enabled) && (
                    <div className={`rounded-xl p-2.5 flex gap-2 items-center ${sInlineBox}`}>
                      <input value={promoText} onChange={(e) => setPromoText(e.target.value)} placeholder="उदा. आजच्या थाळीवर 10% सूट!" className={`flex-1 min-w-0 border rounded-lg px-3 py-1.5 text-xs font-semibold outline-none ${sInput}`} />
                      <button onClick={saveSettings} className="shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs">सेव्ह</button>
                    </div>
                  )}
                </div>

                {OPTIONAL_FEATURES.filter((f) => f.key === "couponsEnabled" && f.plans.includes(hotel.plan || "silver")).map((f) => {
                  const isOn = Boolean(hotel.settings?.couponsEnabled);
                  return (
                    <div key={f.key} className={`rounded-2xl p-4 space-y-3 ${sCard}`}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 ${sIconBg}`}>{f.icon}</div>
                          <div>
                            <h3 className={`text-sm font-extrabold ${sTitle}`}>{f.title}</h3>
                            <p className={`text-[11px] mt-0.5 ${sMuted}`}>{f.desc}</p>
                          </div>
                        </div>
                        <Toggle on={isOn} onClick={() => toggleOptionalFeature("couponsEnabled")} />
                      </div>
                      {isOn && (
                        <div className={`rounded-xl p-3 space-y-2.5 ${sInlineBox}`}>
                          <div className="flex gap-2">
                            <input value={cpCode} onChange={(e) => setCpCode(e.target.value.toUpperCase())} placeholder="कोड (SAVE10)" className={`flex-1 min-w-0 border rounded-lg px-3 py-1.5 text-xs font-bold outline-none ${sInput}`} />
                            <input type="number" value={cpPct} onChange={(e) => setCpPct(e.target.value)} placeholder="%" className={`w-16 border rounded-lg px-2 py-1.5 text-xs font-bold outline-none ${sInput}`} />
                            <button
                              onClick={async () => {
                                if (!cpCode.trim() || !cpPct) return;
                                const nextCoupons = [...coupons, { code: cpCode.trim().toUpperCase(), percent: Number(cpPct) }];
                                await updateHotelSettings({ coupons: nextCoupons }, "कूपन कोड जोडला ✅");
                                setCpCode(""); setCpPct("");
                              }}
                              className="shrink-0 bg-purple-600 hover:bg-purple-500 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs"
                            >
                              + जोडा
                            </button>
                          </div>
                          {coupons.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {coupons.map((cp: any) => (
                                <span key={cp.code} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${darkMode ? "bg-purple-950/50 border-purple-700 text-purple-200" : "bg-purple-50 border-purple-200 text-purple-900"}`}>
                                  {cp.code} ({cp.percent}%)
                                  <button onClick={() => updateHotelSettings({ coupons: coupons.filter((x: any) => x.code !== cp.code) }, "कूपन काढला")} className="text-red-400 font-black">✕</button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {isGoldOrDiamond && (
                  <div className={`rounded-2xl p-4 space-y-3 ${sCard}`}>
                    <div>
                      <h3 className={`text-sm font-extrabold ${sTitle}`}>📲 WhatsApp ग्राहक यादी ({crmCustomers.length})</h3>
                      <p className={`text-[11px] mt-0.5 ${sMuted}`}>थेट ग्राहकांना ऑफर मेसेज पाठवा.</p>
                    </div>
                    {crmCustomers.length === 0 ? (
                      <p className={`text-xs ${sMuted}`}>अजून कोणताही WhatsApp नंबर सेव्ह नाही.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto">
                        {crmCustomers.map((c) => (
                          <div key={c.phone} className={`rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2 ${sInlineBox}`}>
                            <div className="min-w-0">
                              <span className={`font-bold ${sTitle}`}>📞 {c.phone}</span>
                              <span className={`ml-2 text-[11px] ${sMuted}`}>{c.visits}× • ₹{c.spent}</span>
                            </div>
                            <a
                              href={`https://wa.me/91${c.phone}?text=${encodeURIComponent(`नमस्कार! ${hotel.name} कडून खास ऑफर — पुन्हा नक्की भेट द्या!`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 bg-emerald-600 text-white font-bold px-2.5 py-1 rounded-lg text-[11px]"
                            >
                              पाठवा
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 5. स्टाफ */}
            {settingsSubTab === "staff" && (
              <div className="space-y-3">
                {OPTIONAL_FEATURES.filter((f) => f.key === "waiterLog" && f.plans.includes(hotel.plan || "silver")).map((f) => {
                  const isOn = Boolean(hotel.settings?.waiterLog);
                  return (
                    <div key={f.key} className={`rounded-2xl p-4 space-y-3 ${sCard}`}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 ${sIconBg}`}>{f.icon}</div>
                          <div>
                            <h3 className={`text-sm font-extrabold ${sTitle}`}>{f.title}</h3>
                            <p className={`text-[11px] mt-0.5 ${sMuted}`}>{f.desc}</p>
                          </div>
                        </div>
                        <Toggle on={isOn} onClick={() => toggleOptionalFeature("waiterLog")} />
                      </div>
                      {isOn && (
                        <div className={`rounded-xl p-3 space-y-2.5 ${sInlineBox}`}>
                          <div className="flex flex-wrap gap-2">
                            <input value={wName} onChange={(e) => setWName(e.target.value)} placeholder="वेटरचे नाव" className={`flex-1 min-w-[120px] border rounded-lg px-3 py-1.5 text-xs font-semibold outline-none ${sInput}`} />
                            <input value={wTables} onChange={(e) => setWTables(e.target.value)} placeholder="टेबल (उदा. 1 ते 4)" className={`flex-1 min-w-[120px] border rounded-lg px-3 py-1.5 text-xs font-semibold outline-none ${sInput}`} />
                            <button
                              onClick={async () => {
                                if (!wName.trim()) return;
                                const nextW = [...waiters, { id: Date.now().toString(), name: wName.trim(), tables: wTables.trim() || "सर्व टेबल्स" }];
                                await updateHotelSettings({ waiters: nextW }, "वेटर जोडला ✅");
                                setWName(""); setWTables("");
                              }}
                              className="shrink-0 bg-emerald-600 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs"
                            >
                              + जोडा
                            </button>
                          </div>
                          {waiters.length > 0 && (
                            <div className="space-y-1.5">
                              {waiters.map((w: any) => (
                                <div key={w.id} className={`rounded-lg px-3 py-1.5 text-xs flex items-center justify-between border ${darkMode ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}>
                                  <span className={`font-semibold ${sTitle}`}>👨‍🍳 {w.name} <span className={sMuted}>• {w.tables}</span></span>
                                  <button onClick={() => updateHotelSettings({ waiters: waiters.filter((x: any) => x.id !== w.id) }, "वेटर काढला")} className="text-red-400 font-black">✕</button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className={`rounded-2xl p-4 space-y-2.5 ${sCard}`}>
                  <div>
                    <h3 className={`text-sm font-extrabold ${sTitle}`}>📱 कनेक्टेड किचन डिव्हाइस ({devices.length})</h3>
                    <p className={`text-[11px] mt-0.5 ${sMuted}`}>नवीन ऑर्डर थेट किचन बोर्डवर लाईव्ह जातात.</p>
                  </div>
                  {devices.length === 0 ? (
                    <p className={`text-xs ${sMuted}`}>अजून कोणतेही डिव्हाइस जोडलेले नाही.</p>
                  ) : (
                    devices.map((d) => (
                      <div key={d.id} className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${sInlineBox}`}>
                        <span className={`font-semibold ${sTitle}`}>{d.device_name} <span className={sMuted}>({d.device_type})</span></span>
                        <button onClick={() => supabase.from("kitchen_devices").delete().eq("id", d.id).then(() => refreshAll(hotel.id))} className="text-red-400 font-bold text-[11px] hover:text-red-300">Disconnect</button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {tab === "premium" && !isManagerMode && (
        <>
        {premSplashKey > 0 && <RiftSplash key={`prem-${premSplashKey}`} variant="premium" title="Premium" />}
        <TablePePlansModal variant="hotel" isPremium={hotel?.plan === "diamond"} storageKeyPrefix="hotel_dash" />
        <div className="space-y-4 pb-6">
          <div className="rounded-3xl p-5 bg-gradient-to-br from-[#1b1408] via-[#120e07] to-[#0a0804] border border-amber-400/25 shadow-2xl">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 text-slate-950 flex items-center justify-center text-xl font-black shadow-lg">
                  👑
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-amber-100 tracking-tight">TablePe Premium</h2>
                  <p className="text-[11px] text-amber-200/65">हवं ते फीचर चालू करा — सेटिंग्ज खाली स्वच्छपणे उघडतात.</p>
                </div>
              </div>
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-amber-400/12 text-amber-300 border border-amber-400/30">
                {PREMIUM_CATALOG.filter((pf) => isPremUnlocked(pf.key) && Boolean(hotel.settings?.premiumActive?.[pf.key])).length}/{PREMIUM_CATALOG.length} Active
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 items-start">
            {PREMIUM_CATALOG.map((pf) => {
              const unlocked = isPremUnlocked(pf.key);
              const active = Boolean(hotel.settings?.premiumActive?.[pf.key]);
              const isOpenNow = unlocked && active;
              return (
                <div
                  key={pf.key}
                  className={`rounded-2xl p-4 border space-y-3 transition-all duration-200 ${
                    isOpenNow
                      ? "bg-[#141008]/95 border-amber-400/40 shadow-[0_8px_28px_-12px_rgba(251,191,36,0.28)]"
                      : unlocked
                      ? "bg-slate-950/75 border-slate-800 hover:border-amber-400/25"
                      : "bg-black/40 border-slate-800/80 opacity-75"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 mt-0.5 border ${isOpenNow ? "bg-amber-400/15 border-amber-400/35 text-amber-200" : "bg-white/5 border-white/10 text-slate-300"}`}>
                        {pf.icon}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[13px] text-amber-50 leading-snug">{pf.title}</h3>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{pf.desc}</p>
                        {!unlocked && (
                          <span className="inline-block mt-1.5 text-[10px] font-bold bg-amber-500/10 text-amber-300/90 border border-amber-400/20 px-2 py-0.5 rounded-full">
                            🔒 Premium पॅकसाठी सपोर्टशी संपर्क साधा
                          </span>
                        )}
                      </div>
                    </div>
                    {unlocked ? (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={active}
                        onClick={() => togglePremiumFeature(pf.key, pf.title)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 mt-0.5 ${
                          active ? "bg-amber-400" : "bg-slate-700"
                        }`}
                      >
                        <span
                          className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform duration-200 ${
                            active ? "translate-x-[22px]" : "translate-x-[3px]"
                          }`}
                        />
                      </button>
                    ) : (
                      <span className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-xs bg-white/5 text-amber-300/50 border border-white/10">🔒</span>
                    )}
                  </div>

                  {/* Inline Settings right inside each card when ON */}
                  {isOpenNow && pf.key === "photoGallery" && (
                    <div className="pt-2.5 border-t border-amber-400/30 space-y-2.5">
                      <select
                        value={galDishId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setGalDishId(id);
                          const existing = hotel.settings?.dishGalleries?.[id] || [];
                          setGalUrl1(existing[0] || "");
                          setGalUrl2(existing[1] || "");
                        }}
                        className="w-full rounded-xl px-3 py-2 text-xs bg-black/45 border border-amber-400/40 text-white"
                      >
                        <option value="">डिश निवडा (फक्त २ फोटोसाठी)...</option>
                        {menu.map((m) => <option key={m.id} value={m.id}>{m.name_mr}</option>)}
                      </select>
                      {galDishId && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <input value={galUrl1} onChange={(e) => setGalUrl1(e.target.value)} placeholder="फोटो १ लिंक किंवा निवडा" className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-black/45 border border-amber-400/40 text-white" />
                              <label className="block text-center bg-white/10 hover:bg-white/20 text-amber-200 text-[11px] font-bold py-1.5 rounded-lg cursor-pointer">
                                📷 फोनमधून फोटो १
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleGalleryUpload(e.target.files[0], 1)} />
                              </label>
                            </div>
                            <div className="space-y-1">
                              <input value={galUrl2} onChange={(e) => setGalUrl2(e.target.value)} placeholder="फोटो २ लिंक किंवा निवडा" className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-black/45 border border-amber-400/40 text-white" />
                              <label className="block text-center bg-white/10 hover:bg-white/20 text-amber-200 text-[11px] font-bold py-1.5 rounded-lg cursor-pointer">
                                📷 फोनमधून फोटो २
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleGalleryUpload(e.target.files[0], 2)} />
                              </label>
                            </div>
                          </div>
                          {(galUrl1 || galUrl2) && (
                            <div className="flex gap-2">
                              {galUrl1 && <img src={galUrl1} alt="Photo 1" className="w-14 h-14 rounded-lg object-cover border border-amber-300/50" />}
                              {galUrl2 && <img src={galUrl2} alt="Photo 2" className="w-14 h-14 rounded-lg object-cover border border-amber-300/50" />}
                            </div>
                          )}
                          <button
                            onClick={() => {
                              const imgs = [galUrl1.trim(), galUrl2.trim()].filter(Boolean).slice(0, 2);
                              const nextGal = { ...(hotel.settings?.dishGalleries || {}), [galDishId]: imgs };
                              updateHotelSettings({ dishGalleries: nextGal }, "डिशचे २ फोटो सेव्ह झाले 📸");
                            }}
                            className="w-full bg-amber-300 text-slate-950 font-black py-2 rounded-xl text-xs"
                          >
                            २ फोटो सेव्ह करा ✅
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {isOpenNow && pf.key === "managerPin" && (
                    <div className="pt-2.5 border-t border-amber-400/30 flex gap-2">
                      <input value={mgrPinInput} onChange={(e) => setMgrPinInput(e.target.value)} maxLength={6} placeholder="मॅनेजर PIN (उदा. 4455)" className="flex-1 rounded-xl px-3 py-2 text-xs bg-black/45 border border-amber-400/40 text-white" />
                      <button onClick={() => updateHotelSettings({ managerPin: mgrPinInput.trim() }, "मॅनेजर PIN सेव्ह झाला ✅")} className="bg-amber-300 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs">सेव्ह</button>
                    </div>
                  )}

                  {isOpenNow && pf.key === "tablePasscode" && (
                    <div className="pt-2.5 border-t border-amber-400/30 flex gap-2">
                      <input value={tblPassInput} onChange={(e) => setTblPassInput(e.target.value)} maxLength={6} placeholder="टेबल कोड (उदा. 1122)" className="flex-1 rounded-xl px-3 py-2 text-xs bg-black/45 border border-amber-400/40 text-white" />
                      <button onClick={() => updateHotelSettings({ tablePasscode: tblPassInput.trim() }, "टेबल पासकोड सेव्ह झाला ✅")} className="bg-amber-300 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs">सेव्ह</button>
                    </div>
                  )}

                  {isOpenNow && pf.key === "customBranding" && (
                    <div className="pt-2.5 border-t border-amber-400/30 space-y-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-amber-200">📸 गॅलरीतून हॉटेलचा लोगो / फोटो निवडा</label>
                        <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && handleBrandLogoUpload(e.target.files[0])} className="w-full rounded-xl px-3 py-1.5 text-xs bg-black/55 border border-amber-400/40 text-amber-100" />
                      </div>
                      <input value={brandLogoInput} onChange={(e) => setBrandLogoInput(e.target.value)} placeholder="किंवा फोटो Image URL पेस्ट करा" className="w-full rounded-xl px-3 py-2 text-xs bg-black/45 border border-amber-400/40 text-white" />
                      {brandLogoInput && (
                        <div className="flex items-center gap-2.5">
                          <img src={brandLogoInput} alt="Hotel Brand" className="w-12 h-12 rounded-xl object-cover border border-amber-300" />
                          <button type="button" onClick={() => setBrandLogoInput("")} className="text-[11px] bg-red-500/25 text-red-200 px-2.5 py-1 rounded-lg font-bold">🗑️ काढा</button>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input type="color" value={brandColorInput} onChange={(e) => setBrandColorInput(e.target.value)} className="w-9 h-9 rounded-lg border-0 bg-transparent cursor-pointer" />
                          <span className="text-xs text-amber-100">{brandColorInput}</span>
                        </div>
                        <button
                          onClick={async () => {
                            await supabase.from("hotels").update({ logo_url: brandLogoInput.trim() || "/logo.jpg" }).eq("id", hotel.id);
                            await updateHotelSettings({ brandColor: brandColorInput }, "कस्टम ब्रँडिंग सेव्ह झाले ✅");
                          }}
                          className="bg-amber-300 text-slate-950 font-black px-3.5 py-2 rounded-xl text-xs"
                        >
                          सेव्ह करा
                        </button>
                      </div>
                    </div>
                  )}

                  {isOpenNow && pf.key === "waitingList" && (
                    <div className="pt-2.5 border-t border-amber-400/30 space-y-2">
                      <div className="grid grid-cols-3 gap-1.5">
                        <input value={waitName} onChange={(e) => setWaitName(e.target.value)} placeholder="नाव" className="rounded-lg px-2.5 py-1.5 text-xs bg-black/45 border border-amber-400/40 text-white" />
                        <input value={waitGuests} onChange={(e) => setWaitGuests(e.target.value)} type="number" placeholder="लोक" className="rounded-lg px-2.5 py-1.5 text-xs bg-black/45 border border-amber-400/40 text-white" />
                        <input value={waitPhone} onChange={(e) => setWaitPhone(e.target.value)} placeholder="WhatsApp" className="rounded-lg px-2.5 py-1.5 text-xs bg-black/45 border border-amber-400/40 text-white" />
                      </div>
                      <button
                        onClick={() => {
                          if (!waitName.trim()) return;
                          const list = hotel.settings?.waitingList || [];
                          const tokenNo = (list.reduce((mx: number, x: any) => Math.max(mx, Number(x.token || 0)), 0)) + 1;
                          const nextList = [...list, { id: String(Date.now()), token: tokenNo, name: waitName.trim(), guests: waitGuests || "2", phone: waitPhone.trim() }];
                          updateHotelSettings({ waitingList: nextList }, `टोकन #${tokenNo} जोडले ✅`);
                          setWaitName(""); setWaitPhone("");
                        }}
                        className="w-full bg-amber-300 text-slate-950 font-black py-1.5 rounded-xl text-xs"
                      >
                        + टोकन द्या
                      </button>
                      <div className="space-y-1 max-h-36 overflow-y-auto">
                        {(hotel.settings?.waitingList || []).map((w: any) => (
                          <div key={w.id} className="flex items-center justify-between gap-1.5 bg-black/35 border border-amber-400/25 rounded-lg px-2.5 py-1.5 text-[11px]">
                            <span className="font-bold text-amber-100 truncate">#{w.token} {w.name} ({w.guests})</span>
                            <div className="flex gap-1 shrink-0">
                              {w.phone && (
                                <a href={`https://wa.me/91${w.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`नमस्कार ${w.name}, तुमचे टोकन #${w.token} तयार आहे! ${hotel.name} मध्ये तुमचे टेबल रिकामे झाले आहे.`)}`} target="_blank" rel="noreferrer" className="bg-emerald-500 text-slate-950 font-extrabold px-2 py-0.5 rounded">
                                  📲
                                </a>
                              )}
                              <button
                                onClick={() => {
                                  const nextList = (hotel.settings?.waitingList || []).filter((x: any) => x.id !== w.id);
                                  updateHotelSettings({ waitingList: nextList }, "ग्राहक बसले ✅");
                                }}
                                className="bg-amber-300 text-slate-950 font-extrabold px-2 py-0.5 rounded"
                              >
                                ✅
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {isOpenNow && pf.key === "auditLog" && (
                    <div className="pt-2.5 border-t border-amber-400/30 space-y-1 max-h-40 overflow-y-auto">
                      {(hotel.settings?.auditLogs || []).length === 0 ? (
                        <p className="text-[11px] text-amber-100/70">अजून कोणतीही नोंद नाही.</p>
                      ) : (
                        (hotel.settings?.auditLogs || []).map((l: any, idx: number) => (
                          <div key={idx} className="bg-black/35 border border-amber-400/20 rounded-lg px-2.5 py-1 text-[11px] flex justify-between text-amber-100">
                            <span><b>[{l.actor}]</b> {l.action}</span>
                            <span className="opacity-75">{l.time}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {isOpenNow && pf.key === "waiterTimer" && (
                    <p className="pt-2 border-t border-amber-400/30 text-[11px] text-emerald-200 font-bold">
                      ✅ सक्रिय — ३ मिनिटांपेक्षा जास्त उशीर झाल्यास लाईव्ह ऑर्डर्सवर लाल टायमर अलर्ट दिसेल.
                    </p>
                  )}

                  {isOpenNow && pf.key === "vipCabin" && (
                    <div className="pt-2.5 border-t border-amber-400/30 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <input value={vipCabinName} onChange={(e) => setVipCabinName(e.target.value)} placeholder="केबिन नाव (उदा. AC Cabin 1)" className="rounded-lg px-2.5 py-1.5 text-xs bg-black/60 border border-amber-400/40 text-white" />
                        <input value={vipExtraPct} onChange={(e) => setVipExtraPct(e.target.value)} type="number" placeholder="जादा % दर (उदा. 15)" className="rounded-lg px-2.5 py-1.5 text-xs bg-black/60 border border-amber-400/40 text-white" />
                      </div>
                      <button
                        onClick={() => updateHotelSettings({ vipCabinName: vipCabinName.trim() || "VIP Cabin 1", vipExtraPct: Number(vipExtraPct || 0) }, "VIP केबिन दर सेव्ह झाला ✅")}
                        className="w-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300 text-slate-950 font-black py-1.5 rounded-xl text-xs"
                      >
                        केबिन व दर (+{vipExtraPct || 0}%) सेव्ह करा
                      </button>
                      {vipQrUrl && (
                        <div className="flex items-center gap-3 bg-black/50 p-2.5 rounded-xl border border-amber-400/40">
                          <img src={vipQrUrl} alt="VIP QR" className="w-20 h-24 rounded-lg object-cover border border-amber-300" />
                          <div className="flex-1 space-y-1.5">
                            <p className="text-[11px] font-bold text-amber-200">👑 गोल्डन VIP QR कार्ड तयार आहे</p>
                            <a href={vipQrUrl} download={`${hotel.name}_VIP_${vipCabinName}_QR.png`} className="inline-block bg-amber-300 text-slate-950 font-black px-3 py-1.5 rounded-lg text-[11px]">
                              ⬇️ गोल्डन QR डाऊनलोड
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {isOpenNow && pf.key === "socialLinks" && (
                    <div className="pt-2.5 border-t border-amber-400/30 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-amber-100">🎨 कार्ड थीम कलर:</span>
                        <input type="color" value={socialThemeColor} onChange={(e) => setSocialThemeColor(e.target.value)} className="w-8 h-8 rounded-lg border-0 bg-transparent cursor-pointer" />
                        {["#ec4899", "#7c3aed", "#0ea5e9", "#f59e0b", "#10b981"].map((c) => (
                          <button key={c} onClick={() => setSocialThemeColor(c)} className="w-6 h-6 rounded-full border-2 border-white/70" style={{ background: c }} />
                        ))}
                      </div>
                      <p className="text-[11px] text-amber-200/90">
                        मेनूच्या शेवटी प्रत्येक चालू अकाउंटचा थीम्ड इंट्रो एकामागोमाग एक चालेल आणि नंतर सर्व लिंक्स + Reset Menu बटण दिसेल.
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <input value={socialIg} onChange={(e) => setSocialIg(e.target.value)} placeholder="📸 Instagram लिंक (https://instagram.com/...)" className="rounded-lg px-2.5 py-2 text-xs bg-black/50 border border-pink-400/50 text-white" />
                        <input value={socialWa} onChange={(e) => setSocialWa(e.target.value)} placeholder="💬 WhatsApp नंबर किंवा wa.me लिंक" className="rounded-lg px-2.5 py-2 text-xs bg-black/50 border border-emerald-400/50 text-white" />
                        <input value={socialFb} onChange={(e) => setSocialFb(e.target.value)} placeholder="📘 Facebook लिंक (https://facebook.com/...)" className="rounded-lg px-2.5 py-2 text-xs bg-black/50 border border-blue-400/50 text-white" />
                        <input value={socialX} onChange={(e) => setSocialX(e.target.value)} placeholder="𝕏 X (Twitter) लिंक (https://x.com/...)" className="rounded-lg px-2.5 py-2 text-xs bg-black/50 border border-slate-400/50 text-white" />
                        <input value={socialYt} onChange={(e) => setSocialYt(e.target.value)} placeholder="▶️ YouTube लिंक (https://youtube.com/...)" className="rounded-lg px-2.5 py-2 text-xs bg-black/50 border border-red-400/50 text-white" />
                        <input value={socialReview} onChange={(e) => setSocialReview(e.target.value)} placeholder="⭐ Google Review लिंक (https://g.page/...)" className="rounded-lg px-2.5 py-2 text-xs bg-black/50 border border-amber-400/50 text-white" />
                      </div>
                      <button
                        onClick={() => updateHotelSettings({ socialIg: socialIg.trim(), socialWa: socialWa.trim(), socialFb: socialFb.trim(), socialX: socialX.trim(), socialYt: socialYt.trim(), socialReview: socialReview.trim(), socialThemeColor }, "सर्व सोशल मीडिया लिंक्स सेव्ह झाल्या ✅")}
                        className="w-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300 text-slate-950 font-black py-2 rounded-xl text-xs shadow"
                      >
                        सर्व लिंक्स व इंट्रो थीम सेव्ह करा ✅
                      </button>
                    </div>
                  )}

                  {isOpenNow && pf.key === "preOrder" && (
                    <div className="pt-2.5 border-t border-amber-400/30 space-y-2.5">
                      {preOrderQrUrl && (
                        <div className="flex items-center gap-3 bg-black/50 p-2.5 rounded-xl border border-amber-400/40">
                          <img src={preOrderQrUrl} alt="PreOrder QR" className="w-20 h-24 rounded-lg object-cover border border-amber-300" />
                          <div className="flex-1 space-y-1.5">
                            <p className="text-[11px] font-bold text-amber-200">📦 प्री-बुकिंग व पार्सल QR (टेबल नंबरशिवाय)</p>
                            <div className="flex flex-wrap gap-1.5">
                              <a href={preOrderQrUrl} download={`${hotel.name}_PreOrder_QR.png`} className="bg-amber-300 text-slate-950 font-black px-2.5 py-1 rounded-lg text-[11px]">
                                ⬇️ QR डाऊनलोड
                              </a>
                              <button
                                onClick={() => {
                                  const link = `${window.location.origin}/menu/${encodeURIComponent(hotel.id)}/TakeAway-PreOrder?preorder=1`;
                                  navigator.clipboard.writeText(link);
                                  showToast("प्री-बुकिंग लिंक कॉपी झाली ✅");
                                }}
                                className="bg-white/15 text-amber-100 font-bold px-2.5 py-1 rounded-lg text-[11px] border border-amber-300/40"
                              >
                                🔗 लिंक कॉपी
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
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
