"use client";

import RiftSplash from "@/components/RiftSplash";
import SocialIntroSequence, { SocialPlatformItem } from "@/components/SocialIntroSequence";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { supabase, THEME_GRADIENTS } from "@/lib/supabase";
import { I18N, Lang } from "@/lib/i18n";

export default function OrderMenuPage({ params }: { params: { hotelId: string; tableName: string } }) {
  const hotelId = decodeURIComponent(params.hotelId);
  const tableName = decodeURIComponent(params.tableName);
  const storageKey = `tablepe_state_${hotelId}_${tableName}`;
  const [isVipMode, setIsVipMode] = useState(false);
  const [isPreOrderMode, setIsPreOrderMode] = useState(false);
  const [preBookType, setPreBookType] = useState<"parcel" | "table">("parcel");
  const [preBookTime, setPreBookTime] = useState("");

  const [hotel, setHotel] = useState<any>(null);
  const [menu, setMenu] = useState<any[]>([]);
  const [order, setOrder] = useState<any>(null);
  const [lang, setLang] = useState<Lang>("mr");
  const [langChosen, setLangChosen] = useState(false);
  const [orderMode, setOrderMode] = useState<"dinein" | "parcel" | null>(null);
  const [custName, setCustName] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyErr, setVerifyErr] = useState("");
  const [gpsStatusMsg, setGpsStatusMsg] = useState("");
  const [cat, setCat] = useState("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [parcelItems, setParcelItems] = useState<Record<string, boolean>>({});
  const [spiceItems, setSpiceItems] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [splitCount, setSplitCount] = useState(1);
  const [greenMsg, setGreenMsg] = useState<string | null>(null);
  const [greenClosing, setGreenClosing] = useState(false);

  function closeGreenOverlay() {
    if (greenClosing) return;
    setGreenClosing(true);
    setTimeout(() => {
      setGreenMsg(null);
      setGreenClosing(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (pendingSocialAfterGreenRef.current) {
        pendingSocialAfterGreenRef.current = false;
        setTimeout(() => setShowSocialIntro(true), 180);
      }
    }, 360);
  }

  function startVoiceSearch() {
    if (typeof window === "undefined") return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setServiceMsg("या ब्राउझरमध्ये व्हॉईस सर्च उपलब्ध नाही");
      setTimeout(() => setServiceMsg(""), 2500);
      return;
    }
    try {
      const rec = new SR();
      rec.lang = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListeningVoice(true);
      rec.onresult = (e: any) => {
        const spoken = e.results?.[0]?.[0]?.transcript || "";
        if (spoken) setSearch(spoken);
        setListeningVoice(false);
      };
      rec.onerror = () => setListeningVoice(false);
      rec.onend = () => setListeningVoice(false);
      rec.start();
    } catch {
      setListeningVoice(false);
    }
  }

  async function executePublicTableShift() {
    if (!order || !publicShiftTarget || publicShiftTarget === tableName) return;
    await supabase.from("orders").update({ table_name: publicShiftTarget }).eq("id", order.id);
    await supabase.from("hotel_tables").update({ status: "free" }).eq("hotel_id", hotelId).eq("table_name", tableName);
    await supabase.from("hotel_tables").update({ status: "ordered" }).eq("hotel_id", hotelId).eq("table_name", publicShiftTarget);
    window.location.href = `/menu/${encodeURIComponent(hotelId)}/${encodeURIComponent(publicShiftTarget)}`;
  }

  useEffect(() => {
    if (!greenMsg) return;
    const id = setTimeout(() => {
      closeGreenOverlay();
    }, 3500);
    return () => clearTimeout(id);
  }, [greenMsg]);
  const [onlineTimer, setOnlineTimer] = useState<number | null>(null);
  const [cashTimer, setCashTimer] = useState<number | null>(null);
  const [upiQr, setUpiQr] = useState<string>("");
  const [waNumber, setWaNumber] = useState("");
  const [serviceMsg, setServiceMsg] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [hotelNotFound, setHotelNotFound] = useState(false);
  const [galleryImgs, setGalleryImgs] = useState<string[] | null>(null);
  const [tableCodeInput, setTableCodeInput] = useState("");
  const [showCodeModal, setShowCodeModal] = useState(false);

  // Coupon & Rating states
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; percent: number } | null>(null);
  const [ratingStars, setRatingStars] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const [ratingSent, setRatingSent] = useState(false);
  const [cartSheetOpen, setCartSheetOpen] = useState(false);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [activeStory, setActiveStory] = useState<any | null>(null);
  const [customReqText, setCustomReqText] = useState("");
  const [freeTables, setFreeTables] = useState<string[]>([]);
  const [showPublicShift, setShowPublicShift] = useState(false);
  const [publicShiftTarget, setPublicShiftTarget] = useState("");
  const [tableFreedNotice, setTableFreedNotice] = useState(false);
  const [showMenuInfo, setShowMenuInfo] = useState(false);
  const [openMenuInfoIdx, setOpenMenuInfoIdx] = useState<number | null>(0);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joinErr, setJoinErr] = useState("");
  const [showSocialIntro, setShowSocialIntro] = useState(false);
  const socialAutoPlayedForRef = useRef<string | null>(null);
  const pendingSocialAfterGreenRef = useRef<boolean>(false);
  const [joinedTableCode, setJoinedTableCode] = useState<string | null>(null);
  const [syncingShared, setSyncingShared] = useState(false);
  const initialResetSeenRef = useRef<number | null>(null);
  const lastHandledResetRef = useRef<number>(0);

  function resetMenuSession() {
    setCart({});
    setParcelItems({});
    setSpiceItems({});
    setNote("");
    setOrder(null);
    setCartSheetOpen(false);
    setJoinedTableCode(null);
    setJoinCodeInput("");
    setJoinErr("");
    setShowVerifyModal(false);
    setOnlineTimer(null);
    setCashTimer(null);
    setOrderMode(null);
    setLangChosen(false);
    setAppliedCoupon(null);
    setCouponInput("");
    setSplitCount(1);
    setRatingStars(0);
    setRatingComment("");
    setRatingSent(false);
    setTableFreedNotice(true);
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.lang) setLang(saved.lang);
        if (saved.langChosen) setLangChosen(true);
        if (saved.orderMode === "dinein" || saved.orderMode === "parcel") setOrderMode(saved.orderMode);
        if (saved.cart) setCart(saved.cart);
        if (saved.parcelItems) setParcelItems(saved.parcelItems);
        if (saved.note) setNote(saved.note);
        if (saved.splitCount) setSplitCount(saved.splitCount);
        if (saved.onlineEndTime && saved.onlineEndTime > Date.now()) {
          setOnlineTimer(Math.ceil((saved.onlineEndTime - Date.now()) / 1000));
        }
      }
    } catch {}
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const onlineEndTime = onlineTimer !== null ? Date.now() + onlineTimer * 1000 : null;
      localStorage.setItem(
        storageKey,
        JSON.stringify({ lang, langChosen, orderMode, cart, parcelItems, note, splitCount, onlineEndTime })
      );
    } catch {}
  }, [hydrated, storageKey, lang, langChosen, orderMode, cart, parcelItems, note, splitCount, onlineTimer]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.history.pushState({ tpGuard: true }, "", window.location.href);
    let lastBack = 0;
    const onPop = () => {
      const now = Date.now();
      if (now - lastBack < 2000) return;
      lastBack = now;
      window.history.pushState({ tpGuard: true }, "", window.location.href);
      setServiceMsg("बाहेर पडण्यासाठी पुन्हा Back दाबा");
      setTimeout(() => setServiceMsg(""), 2000);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  async function fetchMenuData() {
    const { data: h, error: hErr } = await supabase.from("hotels").select("*").eq("id", hotelId).maybeSingle();
    if (h) {
      setHotel(h);
      setHotelNotFound(false);
    } else if (!hErr) {
      setHotelNotFound(true);
    }
    const { data: m } = await supabase.from("menu_items").select("*").eq("hotel_id", hotelId);
    if (m) setMenu(m);
    const { data: ft } = await supabase.from("hotel_tables").select("table_name").eq("hotel_id", hotelId).eq("status", "free");
    if (ft) setFreeTables(ft.map((x: any) => x.table_name));
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("vip") === "1") setIsVipMode(true);
      if (sp.get("preorder") === "1") setIsPreOrderMode(true);
    }
  }, []);

  useEffect(() => {
    async function load() {
      await fetchMenuData();

      const { data: tbl } = await supabase
        .from("hotel_tables")
        .select("*")
        .eq("hotel_id", hotelId)
        .eq("table_name", tableName)
        .maybeSingle();

      if (!tbl || tbl.status === "free") {
        await supabase.from("hotel_tables").upsert({ hotel_id: hotelId, table_name: tableName, status: "occupied" }, { onConflict: "hotel_id,table_name" });
      }

      if (tbl?.status === "ordered") {
        const { data: ord } = await supabase
          .from("orders")
          .select("*")
          .eq("hotel_id", hotelId)
          .eq("table_name", tableName)
          .neq("pay_status", "paid")
          .neq("status", "cancelled")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (ord) setOrder(ord);
      }
    }
    load();

    const ch = supabase
      .channel(`menu_${hotelId}_${tableName}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "hotels", filter: `id=eq.${hotelId}` }, (p) => { if (p.new && (p.new as any).id) setHotel(p.new); })
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items", filter: `hotel_id=eq.${hotelId}` }, () => {
        supabase.from("menu_items").select("*").eq("hotel_id", hotelId).then(({ data }) => data && setMenu(data));
      })
      .subscribe();

    const onVisible = () => {
      if (document.visibilityState === "visible") fetchMenuData();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(ch);
    };
  }, [hotelId, tableName]);

  useEffect(() => {
    if (onlineTimer === null) return;
    if (onlineTimer <= 0) {
      completePay("online");
      return;
    }
    const id = setTimeout(() => setOnlineTimer((t) => (t !== null ? t - 1 : null)), 1000);
    return () => clearTimeout(id);
  }, [onlineTimer]);

  useEffect(() => {
    if (cashTimer === null) return;
    if (cashTimer <= 0) {
      setCashTimer(null);
      completePay("cash");
      return;
    }
    const id = setTimeout(() => setCashTimer((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(id);
  }, [cashTimer]);

  const rawTotal = Number(order?.total || 0);
  const discountAmt = appliedCoupon ? Math.round((rawTotal * appliedCoupon.percent) / 100) : 0;
  const orderTotal = Math.max(0, rawTotal - discountAmt);
  const perPerson = Math.ceil(orderTotal / splitCount);

  useEffect(() => {
    if (onlineTimer === null || !hotel || !order) return;
    const upi = hotel.upi_id || "tablepe@upi";
    const upiUri = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(hotel.name)}&am=${perPerson}&cu=INR`;
    QRCode.toDataURL(upiUri, { width: 260, margin: 1 }).then(setUpiQr);
  }, [onlineTimer, perPerson, hotel, order]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      let did = localStorage.getItem("tp_device_id");
      if (!did) {
        did = "TP-" + Math.random().toString(36).slice(2, 8).toUpperCase() + "-" + Date.now().toString(36).slice(-4).toUpperCase();
        localStorage.setItem("tp_device_id", did);
      }
      setDeviceId(did);
      const savedName = localStorage.getItem("tp_cust_name");
      if (savedName) setCustName(savedName);
    } catch {}
  }, []);

  useEffect(() => {
    if (!hotel) return;
    const ts = Number(hotel.settings?.tableResetAt?.[tableName] || 0);
    if (initialResetSeenRef.current === null) {
      initialResetSeenRef.current = ts;
      lastHandledResetRef.current = ts;
      return;
    }
    if (ts > lastHandledResetRef.current) {
      lastHandledResetRef.current = ts;
      if (order?.pay_status !== "paid") {
        resetMenuSession();
      }
    }
  }, [hotel?.settings?.tableResetAt?.[tableName], hotel, tableName]);

  useEffect(() => {
    // Only handle reload on already-paid screen; fresh payments ALWAYS wait for closeGreenOverlay()!
    if (!hotel || !order || order.pay_status !== "paid") return;
    if (pendingSocialAfterGreenRef.current || greenMsg || greenClosing) return;
    if (socialAutoPlayedForRef.current === order.id) return;
    const s = hotel.settings || {};
    const socialOn = Boolean((s.premiumEnabled || s.premiumUnlocked?.socialLinks) && s.premiumActive?.socialLinks);
    const hasAnyLink = Boolean(s.socialIg || s.socialWa || s.socialFb || s.socialX || s.socialYt || s.socialReview || hotel.google_review_url);
    if (socialOn && hasAnyLink) {
      socialAutoPlayedForRef.current = order.id;
      const t = setTimeout(() => setShowSocialIntro(true), 400);
      return () => clearTimeout(t);
    }
  }, [hotel, order, greenMsg, greenClosing]);

  useEffect(() => {
    if (!hydrated || !hotel || !deviceId) return;
    if (hotel?.settings?.sharedCartEnabled === false || isPreOrderMode) return;
    const tmr = setTimeout(() => {
      const hasAny = Object.values(cart).some((q) => q > 0);
      const cur = hotel?.settings?.sharedCarts?.[tableName];
      if (hasAny || (cur && cur.guests?.[deviceId])) {
        syncMyCartToShared(cart);
      }
    }, 650);
    return () => clearTimeout(tmr);
  }, [cart, hydrated, deviceId]);

  if (hotelNotFound) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 text-center shadow border max-w-sm w-full text-gray-900 space-y-3">
          <div className="text-4xl">🏨</div>
          <h2 className="font-bold text-lg">हॉटेल सापडले नाही</h2>
          <p className="text-xs text-gray-500">कृपया योग्य QR कोड स्कॅन करा किंवा नवीन लिंक वापरा.</p>
        </div>
      </div>
    );
  }
  if (!hotel) return <div className="p-8 text-center text-sm text-gray-500">Loading Order Menu...</div>;
  if (hotel.active_by_admin === false || hotel.is_open === false) {
    const reason = hotel.active_by_admin === false
      ? "हे हॉटेल खाते तात्पुरते TablePe अ‍ॅडमिनकडून बंद केले आहे."
      : "हॉटेल मालकाने सध्या ऑर्डर्स बंद ठेवल्या आहेत.";
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 text-center shadow border max-w-sm w-full text-gray-900 space-y-3">
          <div className="text-4xl">🔒</div>
          <h2 className="font-bold text-lg">सेवा तात्पुरती बंद आहे</h2>
          <p className="text-xs text-gray-600">{reason}</p>
          <button
            onClick={() => fetchMenuData()}
            className="w-full bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm shadow"
          >
            🔄 पुन्हा तपासा
          </button>
        </div>
      </div>
    );
  }

  const t = I18N[lang] || I18N.mr;
  const isDark = hotel.theme === "slate";
  const isGoldOrDiamond = hotel.plan === "gold" || hotel.plan === "diamond";
  const showWaterService = hotel.settings?.waterService !== false;
  const showServiceBtns = hotel.settings?.serviceBtns !== false;
  const isDiamond = hotel.plan === "diamond";
  const showSpice = isDiamond && Boolean(hotel.settings?.spiceLevel);
  const showPrepTime = Boolean(hotel.settings?.prepTime);
  const showQuickExtras = isGoldOrDiamond && Boolean(hotel.settings?.quickExtras);
  const quickExtraList = menu.filter((x) => !x.out_of_stock && Number(x.full_price) <= 80).slice(0, 6);
  const combos: any[] = hotel.settings?.comboOffer ? hotel.settings?.combos || [] : [];
  const coupons: any[] = isGoldOrDiamond && hotel.settings?.couponsEnabled ? hotel.settings?.coupons || [] : [];
  const dishTitle = (item: any) => (lang === "hi" && item.name_hi ? item.name_hi : lang === "en" && item.name_en ? item.name_en : item.name_mr || "");
  const vipActive = isVipMode && Boolean((hotel.settings?.premiumEnabled || hotel.settings?.premiumUnlocked?.vipCabin) && hotel.settings?.premiumActive?.vipCabin);
  const vipPct = vipActive ? Number(hotel.settings?.vipExtraPct || 0) : 0;
  const getPrice = (base: number) => (vipPct > 0 ? Math.round(base + (base * vipPct) / 100) : base);

  // Time-based slot check (Gold / Diamond)
  const nowHHMM = new Date().toTimeString().slice(0, 5);
  function isDishVisibleNow(itemId: string) {
    if (!isGoldOrDiamond || !hotel.settings?.timeMenu) return true;
    const slot = hotel.settings?.dishSlots?.[itemId] || "all";
    if (slot === "all") return true;
    const ts = hotel.settings?.timeSlots?.[slot];
    if (!ts?.start || !ts?.end) return true;
    return nowHHMM >= ts.start && nowHHMM <= ts.end;
  }

  const cartEntries = Object.entries(cart).filter(([, q]) => q > 0);
  const cartCount = cartEntries.reduce((s, [, q]) => s + q, 0);
  const cartTotal = cartEntries.reduce((s, [key, q]) => {
    if (key.startsWith("combo_")) {
      const cid = key.replace("combo_", "");
      const c = combos.find((x) => x.id === cid);
      return c ? s + Number(c.price) * q : s;
    }
    const [id, size] = key.split("_");
    const m = menu.find((x) => x.id === id);
    if (!m) return s;
    const price = size === "half" && m.half_price ? m.half_price : m.full_price;
    return s + Number(price) * q;
  }, 0);

  function decCart(key: string) {
    const next = Math.max(0, (cart[key] || 0) - 1);
    const updated = { ...cart, [key]: next };
    if (next === 0) delete updated[key];
    setCart(updated);
  }


  function calcDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function getActiveBlock() {
    const list: any[] = Array.isArray(hotel?.settings?.blockedDevices) ? hotel.settings.blockedDevices : [];
    const hit = list.find((b) => b?.deviceId && b.deviceId === deviceId);
    if (!hit) return null;
    if (hit.expiresAt && Number(hit.expiresAt) < Date.now()) return null;
    return hit;
  }

  async function recordOrderMetaAndLock(orderId: string, totalAmt: number, finalName: string, mode: "dinein" | "parcel") {
    try {
      const limit = Number(hotel?.settings?.largeOrderLimit ?? 2000);
      const needsVerify = limit > 0 && totalAmt >= limit;
      const prevSettings = hotel?.settings || {};
      const prevMeta = prevSettings.orderMeta && typeof prevSettings.orderMeta === "object" ? prevSettings.orderMeta : {};
      const nextMeta: Record<string, any> = {
        ...prevMeta,
        [orderId]: {
          deviceId,
          custName: finalName,
          mode,
          needsVerify,
          verified: false,
          tableName,
          createdAt: Date.now(),
        },
      };
      // Keep orderMeta compact (latest 120)
      const metaKeys = Object.keys(nextMeta);
      if (metaKeys.length > 120) {
        metaKeys
          .sort((a, b) => Number(nextMeta[a]?.createdAt || 0) - Number(nextMeta[b]?.createdAt || 0))
          .slice(0, metaKeys.length - 120)
          .forEach((k) => delete nextMeta[k]);
      }
      const nextLocks = { ...(prevSettings.activeTableLocks || {}) };
      if (mode === "dinein" && !isPreOrderMode && deviceId) {
        nextLocks[tableName] = { deviceId, name: finalName, startedAt: Date.now() };
      }
      await supabase.from("hotels").update({ settings: { ...prevSettings, orderMeta: nextMeta, activeTableLocks: nextLocks } }).eq("id", hotelId);
    } catch {}
  }

  async function confirmAndPlaceOrder() {
    setVerifyErr("");
    setGpsStatusMsg("");
    const cleanName = custName.trim();
    if (!cleanName) {
      setVerifyErr("कृपया तुमचे नाव लिहा (मराठी / हिंदी / English चालेल).");
      return;
    }
    try { localStorage.setItem("tp_cust_name", cleanName); } catch {}

    const activeBlk = getActiveBlock();
    if (activeBlk) {
      setVerifyErr("हा मोबाईल सध्या ब्लॉक आहे. कृपया हॉटेल मालकाशी संपर्क साधा.");
      return;
    }

    const mode: "dinein" | "parcel" = isPreOrderMode && preBookType === "parcel" ? "parcel" : orderMode || "dinein";

    // Single-device table lock check for Dine-in
    if (mode === "dinein" && !isPreOrderMode) {
      const existingLock = hotel?.settings?.activeTableLocks?.[tableName];
      if (existingLock && existingLock.deviceId && existingLock.deviceId !== deviceId) {
        setVerifyErr("हा टेबल सध्या दुसऱ्या मोबाईलवरून वापरात आहे. बिल झाल्यावर किंवा वेटरला सांगून अनलॉक करून घ्या.");
        return;
      }
    }

    // Gentle GPS Guard check (Dine-in ONLY; Parcel/Takeaway bypassed)
    const gpsEnabled = Boolean(hotel?.settings?.gpsGuardEnabled && hotel?.settings?.gpsLat && hotel?.settings?.gpsLng);
    if (gpsEnabled && mode === "dinein" && !isPreOrderMode) {
      setVerifyBusy(true);
      setGpsStatusMsg("📍 तुमची जागा शांतपणे तपासली जात आहे...");
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          if (!navigator.geolocation) return reject(new Error("GPS उपलब्ध नाही"));
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 9000,
            maximumAge: 15000,
          });
        });
        const dist = calcDistanceMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          Number(hotel.settings.gpsLat),
          Number(hotel.settings.gpsLng)
        );
        const radius = Number(hotel.settings.gpsRadius || 500);
        if (dist > radius) {
          setVerifyBusy(false);
          setGpsStatusMsg("");
          setVerifyErr(
            `तुम्ही सध्या हॉटेलपासून सुमारे ${Math.round(dist)} मीटर दूर आहात. Dine-in ऑर्डरसाठी कृपया हॉटेलच्या आत (${radius}m च्या आत) या, किंवा '📦 पार्सल / Takeaway' निवडा.`
          );
          return;
        }
        setGpsStatusMsg(`✅ लोकेशन खात्री झाली (${Math.round(dist)}m)`);
      } catch {
        setVerifyBusy(false);
        setGpsStatusMsg("");
        setVerifyErr(
          "लोकेशन परवानगी मिळाली नाही. काळजी करू नका — तुमच्या ब्राउझरमध्ये Location Allow करा, किंवा घरी बसून ऑर्डरसाठी '📦 पार्सल' निवडा."
        );
        return;
      }
      setVerifyBusy(false);
    }

    setShowVerifyModal(false);
    await executePlaceOrder(true, cleanName, mode);
  }

  const sharedCartEnabled = hotel?.settings?.sharedCartEnabled !== false && !isPreOrderMode;
  const activeSharedCart = sharedCartEnabled ? hotel?.settings?.sharedCarts?.[tableName] || null : null;
  const myGuestLabel: string =
    activeSharedCart && deviceId && activeSharedCart.guests?.[deviceId]
      ? activeSharedCart.guests[deviceId]
      : "Guest 1";
  const isHostOrJoined =
    Boolean(activeSharedCart && deviceId && activeSharedCart.guests?.[deviceId]) ||
    Boolean(joinedTableCode && activeSharedCart?.code === joinedTableCode);
  const otherSharedItems: any[] =
    activeSharedCart && isHostOrJoined
      ? (activeSharedCart.items || []).filter((it: any) => it.addedBy !== deviceId && Number(it.qty || 0) > 0)
      : [];
  const otherSharedTotal = otherSharedItems.reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 1), 0);

  async function syncMyCartToShared(nextCart: Record<string, number>) {
    if (!sharedCartEnabled || !hotel || !deviceId) return;
    // Do not overwrite an existing shared cart started by someone else until joined
    const cur = hotel.settings?.sharedCarts?.[tableName];
    if (cur && cur.code && !cur.guests?.[deviceId] && joinedTableCode !== cur.code) return;

    const entries = Object.entries(nextCart).filter(([, q]) => q > 0);
    const prevGuests = { ...(cur?.guests || {}) };
    if (!prevGuests[deviceId]) {
      const nextNum = Object.keys(prevGuests).length + 1;
      prevGuests[deviceId] = `Guest ${nextNum}`;
    }
    const myLabel = prevGuests[deviceId];
    const code = cur?.code || String(Math.floor(1000 + Math.random() * 9000));

    const myItems: any[] = [];
    entries.forEach(([key, qty]) => {
      if (key.startsWith("combo_")) {
        const cid = key.replace("combo_", "");
        const c = combos.find((x) => x.id === cid);
        if (c) myItems.push({ key, id: key, name: `🍱 ${c.name}`, price: Number(c.price || 0), qty, addedBy: deviceId, addedByLabel: myLabel });
        return;
      }
      const [id, size] = key.split("_");
      const m = menu.find((x) => x.id === id);
      if (!m) return;
      const isHalf = size === "half" && m.half_price;
      const price = getPrice(Number(isHalf ? m.half_price : m.full_price));
      myItems.push({ key, id, name: `${dishTitle(m)} (${isHalf ? "Half" : "Full"})`, price, qty, addedBy: deviceId, addedByLabel: myLabel });
    });

    const otherItems = (cur?.items || []).filter((it: any) => it.addedBy !== deviceId);
    const nextShared = {
      code,
      updatedAt: Date.now(),
      guests: prevGuests,
      items: [...otherItems, ...myItems],
    };
    setSyncingShared(true);
    try {
      const nextAll = { ...(hotel.settings?.sharedCarts || {}), [tableName]: nextShared };
      await supabase.from("hotels").update({ settings: { ...(hotel.settings || {}), sharedCarts: nextAll } }).eq("id", hotelId);
    } finally {
      setSyncingShared(false);
    }
  }

  async function handleJoinTableCart() {
    setJoinErr("");
    const code = joinCodeInput.trim();
    if (!code || code.length !== 4) {
      setJoinErr("कृपया 4-अंकी कोड टाका.");
      return;
    }
    const cur = hotel?.settings?.sharedCarts?.[tableName];
    if (!cur || !cur.code) {
      setJoinErr("या टेबलवर अजून कोणताही शेअर्ड कार्ट सुरू नाही.");
      return;
    }
    if (String(cur.code) !== code) {
      setJoinErr("❌ चुकीचा 4-अंकी कोड! टेबलवरील मित्राचा कोड तपासा.");
      return;
    }
    const prevGuests = { ...(cur.guests || {}) };
    if (!prevGuests[deviceId]) {
      prevGuests[deviceId] = `Guest ${Object.keys(prevGuests).length + 1}`;
    }
    const nextShared = { ...cur, guests: prevGuests, updatedAt: Date.now() };
    const nextAll = { ...(hotel.settings?.sharedCarts || {}), [tableName]: nextShared };
    await supabase.from("hotels").update({ settings: { ...(hotel.settings || {}), sharedCarts: nextAll } }).eq("id", hotelId);
    setJoinedTableCode(code);
    setJoinCodeInput("");
    setGreenMsg(`🤝 टेबलमध्ये जॉइन झालात (${prevGuests[deviceId]})!`);
  }

  async function placeOrder(bypassCode = false) {
    const needCode = Boolean((hotel?.settings?.premiumEnabled || hotel?.settings?.premiumUnlocked?.tablePasscode) && hotel?.settings?.premiumActive?.tablePasscode && hotel?.settings?.tablePasscode);
    if (needCode && !bypassCode && tableCodeInput.trim() !== String(hotel.settings.tablePasscode)) {
      setShowCodeModal(true);
      return;
    }
    setVerifyErr("");
    setGpsStatusMsg("");
    setShowVerifyModal(true);
  }

  async function executePlaceOrder(verifiedOk: boolean, finalName: string, mode: "dinein" | "parcel") {
    if (!verifiedOk) return;
    const items: any[] = order?.items ? [...order.items] : [];
    const forceParcelTag = mode === "parcel" && !isPreOrderMode;
    Object.entries(cart).forEach(([key, qty]) => {
      if (qty <= 0) return;
      if (key.startsWith("combo_")) {
        const cid = key.replace("combo_", "");
        const c = combos.find((x) => x.id === cid);
        if (c) items.push({ id: key, name: `🍱 ${c.name}${forceParcelTag ? " [Parcel]" : ""}`, price: c.price, qty });
        return;
      }
      const [id, size] = key.split("_");
      const m = menu.find((x) => x.id === id);
      if (!m) return;
      const isHalf = size === "half" && m.half_price;
      const price = getPrice(Number(isHalf ? m.half_price : m.full_price));
      const sp = showSpice && spiceItems[id] ? ` [${spiceItems[id]}]` : "";
      const name = `${dishTitle(m)} (${isHalf ? "Half" : "Full"})${sp}${(parcelItems[id] || forceParcelTag) ? " [Parcel]" : ""}`;
      items.push({ id: key, name, price, qty });
    });
    if (sharedCartEnabled && otherSharedItems.length > 0) {
      otherSharedItems.forEach((oi: any) => {
        items.push({
          id: oi.key || oi.id,
          name: `${oi.name} [${oi.addedByLabel || "Guest"}]`,
          price: Number(oi.price || 0),
          qty: Number(oi.qty || 1),
        });
      });
    }
    const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.qty), 0);
    const gst = hotel.settings?.gst ? Math.round(subtotal * 0.05) : 0;
    const total = subtotal + gst;
    const limit = Number(hotel?.settings?.largeOrderLimit ?? 2000);
    const isLarge = limit > 0 && total >= limit;
    const tagPrefix = [
      `[नाव: ${finalName}]`,
      mode === "parcel" ? "[📦 पार्सल]" : "[🍽️ Dine-in]",
      isLarge ? "[⚠️ मोठी ऑर्डर - कन्फर्म करा]" : "",
    ].filter(Boolean).join(" ");

    let savedOrderId = order?.id || "";
    if (order) {
      const { data } = await supabase.from("orders").update({ items, subtotal, gst, total, cooking_note: `${tagPrefix} ${note}`.trim() }).eq("id", order.id).select().single();
      if (data) {
        setOrder(data);
        savedOrderId = data.id;
      }
    } else {
      const finalNote = isPreOrderMode
        ? `${tagPrefix} [${preBookType === "parcel" ? "📦 पार्सल टेक-अवे" : "🪑 टेबल प्री-बुकिंग"} ${preBookTime ? `वेळ: ${preBookTime}` : ""}] ${note}`.trim()
        : `${tagPrefix} ${note}`.trim();
      const { data } = await supabase
        .from("orders")
        .insert({
          hotel_id: hotelId,
          table_name: isPreOrderMode ? (preBookType === "parcel" ? "Pre-Order Parcel" : "Table Pre-Book") : mode === "parcel" ? `${tableName} (Parcel)` : tableName,
          items,
          subtotal,
          gst,
          total,
          cooking_note: finalNote,
          is_parcel: mode === "parcel",
        })
        .select()
        .single();
      if (data) {
        setOrder(data);
        savedOrderId = data.id;
      }
    }
    if (savedOrderId) await recordOrderMetaAndLock(savedOrderId, total, finalName, mode);
    if (mode === "dinein" && !isPreOrderMode) {
      await supabase.from("hotel_tables").update({ status: "ordered" }).eq("hotel_id", hotelId).eq("table_name", tableName);
    }
    setCart({});
    if (sharedCartEnabled && activeSharedCart?.code) {
      const clearedShared = { ...activeSharedCart, items: [], updatedAt: Date.now() };
      const nextAll = { ...(hotel.settings?.sharedCarts || {}), [tableName]: clearedShared };
      await supabase.from("hotels").update({ settings: { ...(hotel.settings || {}), sharedCarts: nextAll } }).eq("id", hotelId);
    }
    setGreenMsg(isLarge ? "ऑर्डर मिळाली! मोठी रक्कम असल्याने मालक आधी कन्फर्म करतील." : t.orderOk);
  }

  async function removeOrderItem(idx: number) {
    if (!order) return;
    const nextItems = (order.items || []).filter((_: any, i: number) => i !== idx);
    if (nextItems.length === 0) {
      await cancelEntireOrder();
      return;
    }
    const subtotal = nextItems.reduce((s: number, i: any) => s + Number(i.price) * Number(i.qty), 0);
    const gst = hotel.settings?.gst ? Math.round(subtotal * 0.05) : 0;
    const total = subtotal + gst;
    const { data } = await supabase.from("orders").update({ items: nextItems, subtotal, gst, total }).eq("id", order.id).select().single();
    if (data) setOrder(data);
    setServiceMsg("आयटम काढून टाकला ✅");
    setTimeout(() => setServiceMsg(""), 2000);
  }

  async function changeOrderItemQty(idx: number, delta: number) {
    if (!order) return;
    const nextItems = (order.items || [])
      .map((it: any, i: number) => (i === idx ? { ...it, qty: Number(it.qty || 1) + delta } : it))
      .filter((it: any) => Number(it.qty) > 0);
    if (nextItems.length === 0) {
      await cancelEntireOrder();
      return;
    }
    const subtotal = nextItems.reduce((s: number, i: any) => s + Number(i.price) * Number(i.qty), 0);
    const gst = hotel.settings?.gst ? Math.round(subtotal * 0.05) : 0;
    const total = subtotal + gst;
    const { data } = await supabase.from("orders").update({ items: nextItems, subtotal, gst, total }).eq("id", order.id).select().single();
    if (data) setOrder(data);
  }

  async function cancelEntireOrder() {
    if (!order) return;
    setOnlineTimer(null);
    await supabase.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    await supabase.from("hotel_tables").update({ status: "free" }).eq("hotel_id", hotelId).eq("table_name", tableName);
    setOrder(null);
    setAppliedCoupon(null);
    setServiceMsg("ऑर्डर कॅन्सल केली ❌");
    setTimeout(() => setServiceMsg(""), 2500);
  }

  async function addWater(w: any) {
    const existing = order?.items ? [...order.items] : [];
    const items = [...existing, { id: w.id, name: `💧 ${w.name}`, price: w.price, qty: 1 }];
    const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.qty), 0);
    const gst = hotel.settings?.gst ? Math.round(subtotal * 0.05) : 0;
    const total = subtotal + gst;

    if (order) {
      const { data } = await supabase.from("orders").update({ items, subtotal, gst, total }).eq("id", order.id).select().single();
      if (data) setOrder(data);
    } else {
      const { data } = await supabase.from("orders").insert({ hotel_id: hotelId, table_name: tableName, items, subtotal, gst, total }).select().single();
      if (data) setOrder(data);
      await supabase.from("hotel_tables").update({ status: "ordered" }).eq("hotel_id", hotelId).eq("table_name", tableName);
    }
    setServiceMsg(`${w.name} जोडले ✅`);
    setTimeout(() => setServiceMsg(""), 2000);
  }

  async function sendServiceReq(reqType: string) {
    await supabase.from("service_requests").insert({ hotel_id: hotelId, table_name: tableName, request_type: reqType });
    setServiceMsg(`${reqType} विनंती पाठवली ✅`);
    setTimeout(() => setServiceMsg(""), 2000);
  }

  function applyCoupon() {
    const match = coupons.find((c: any) => c.code.toUpperCase() === couponInput.trim().toUpperCase());
    if (!match) {
      setServiceMsg("चुकीचा कूपन कोड ❌");
      setTimeout(() => setServiceMsg(""), 2000);
      return;
    }
    setAppliedCoupon(match);
    setCouponInput("");
  }

  async function submitRating() {
    if (ratingStars <= 0) return;
    const label = ratingStars <= 3 ? `🚨 तक्रार (${ratingStars}/5 स्टार) — ${ratingComment || "काही सूचना नाही"}` : `⭐ रेटिंग: ${ratingStars}/5 स्टार ${ratingComment ? `— ${ratingComment}` : ""}`;
    await supabase.from("service_requests").insert({ hotel_id: hotelId, table_name: tableName, request_type: label });
    setRatingSent(true);
  }

  async function completePay(mode: "cash" | "online") {
    if (!order) return;
    setOnlineTimer(null);
    const finalTotal = orderTotal;
    const { data } = await supabase.from("orders").update({ total: finalTotal, pay_mode: mode, pay_status: "paid", split_count: splitCount, status: "completed" }).eq("id", order.id).select().single();
    await supabase.from("hotel_tables").update({ status: "free" }).eq("hotel_id", hotelId).eq("table_name", tableName);
    if (data) {
      setOrder(data);
      if (hotel.settings?.sheetWebhookUrl) {
        try {
          const now = new Date();
          fetch(hotel.settings.sheetWebhookUrl, {
            method: "POST",
            mode: "no-cors",
            body: JSON.stringify({
              date: now.toLocaleDateString("en-CA"),
              time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              table: tableName,
              items: (data.items || []).map((i: any) => `${i.name} x${i.qty}`).join(", "),
              total: data.total,
              pay_mode: mode,
            }),
          });
        } catch {}
      }
    }
    const _ps = hotel?.settings || {};
    const _socOn = Boolean((_ps.premiumEnabled || _ps.premiumUnlocked?.socialLinks) && _ps.premiumActive?.socialLinks);
    const _hasSoc = Boolean(_ps.socialIg || _ps.socialWa || _ps.socialFb || _ps.socialX || _ps.socialYt || _ps.socialReview || hotel?.google_review_url);
    if (_socOn && _hasSoc) {
      pendingSocialAfterGreenRef.current = true;
      socialAutoPlayedForRef.current = data?.id || order?.id || "paid";
    }
    setGreenMsg(t.payOk);
  }

  const filtered = menu.filter((m) => isDishVisibleNow(m.id) && (cat === "all" || m.category === cat) && (dishTitle(m) || "").toLowerCase().includes(search.toLowerCase()));
  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(hotel.upi_id || "tablepe@upi")}&pn=${encodeURIComponent(hotel.name)}&am=${perPerson}&cu=INR`;

  return (
    <div className={`min-h-screen relative ${isDark ? "text-white" : "bg-stone-50"}`}>
      {isDark && (
        <>
          <style>{`
            @keyframes tpAurora {
              0% { background-position: 0% 50%; }
              50% { background-position: 100% 50%; }
              100% { background-position: 0% 50%; }
            }
            @keyframes tpOrb1 {
              0% { transform: translate(-15%, -10%) scale(1); }
              50% { transform: translate(35%, 25%) scale(1.25); }
              100% { transform: translate(10%, 55%) scale(0.95); }
            }
            @keyframes tpOrb2 {
              0% { transform: translate(35%, 45%) scale(1.1); }
              50% { transform: translate(-20%, 15%) scale(0.9); }
              100% { transform: translate(20%, -15%) scale(1.25); }
            }
            @keyframes tpOrb3 {
              0% { transform: translate(10%, 60%) scale(0.95); }
              50% { transform: translate(45%, -10%) scale(1.2); }
              100% { transform: translate(-15%, 30%) scale(1.05); }
            }
            .tp-aurora-bg {
              background: linear-gradient(-45deg, #140b3d, #3b0764, #6d28d9, #db2777, #f97316, #1e1b4b);
              background-size: 350% 350%;
              animation: tpAurora 14s ease infinite;
            }
            .tp-orb-1 { animation: tpOrb1 11s ease-in-out infinite alternate; }
            .tp-orb-2 { animation: tpOrb2 14s ease-in-out infinite alternate; }
            .tp-orb-3 { animation: tpOrb3 17s ease-in-out infinite alternate; }
          `}</style>
          <div className="fixed inset-0 -z-10 overflow-hidden tp-aurora-bg pointer-events-none">
            <div className="tp-orb-1 tp-gpu absolute -top-20 -left-20 w-80 h-80 rounded-full bg-purple-500/60 blur-3xl" />
            <div className="tp-orb-2 tp-gpu absolute bottom-10 -right-20 w-80 h-80 rounded-full bg-orange-500/55 blur-3xl" />
            <div className="tp-orb-3 tp-gpu absolute top-1/3 left-1/4 w-72 h-72 rounded-full bg-fuchsia-500/45 blur-3xl" />
          </div>
        </>
      )}

      {!order && onlineTimer === null && cashTimer === null && !cartSheetOpen && (() => {
        const particles = [
          { left: "5%", dur: "11s", delay: "0s", size: "text-sm" },
          { left: "16%", dur: "14s", delay: "1.6s", size: "text-xs" },
          { left: "28%", dur: "12.5s", delay: "0.8s", size: "text-base" },
          { left: "41%", dur: "15s", delay: "2.4s", size: "text-xs" },
          { left: "54%", dur: "11.8s", delay: "0.5s", size: "text-sm" },
          { left: "67%", dur: "13.5s", delay: "2.1s", size: "text-xs" },
          { left: "79%", dur: "12.2s", delay: "1.0s", size: "text-base" },
          { left: "90%", dur: "14.5s", delay: "2.9s", size: "text-sm" },
        ];
        const icons = ["❄️", "❅", "❄️", "·"];
        return (
          <div className="fixed inset-0 z-[5] pointer-events-none overflow-hidden bg-gradient-to-b from-sky-300/10 via-cyan-200/5 to-blue-400/10">
            {particles.map((p, idx) => (
              <span
                key={idx}
                className={`absolute select-none opacity-45 text-sky-100 ${p.size} tp-fest-fall`}
                style={{ left: p.left, top: "-6vh", animationDuration: p.dur, animationDelay: p.delay }}
              >
                {icons[idx % icons.length]}
              </span>
            ))}
          </div>
        );
      })()}

      <RiftSplash variant="hotel" />
      {showMenuInfo && (() => {
        const items: [string, string, string, string, string][] = [
          ["🍽️", "ऑर्डर कशी करावी?", "आवडत्या डिशवर + Full किंवा + Half दाबून कार्टमध्ये जोडा. खालील कार्ट बारवर टॅप करून 'ऑर्डर बुक करा' दाबा.", "from-emerald-500/35 via-teal-900/60 to-slate-900 border-emerald-400/70", "bg-emerald-500/30 border-emerald-300/50"],
          ["💧", "पाणी व वेटर सर्व्हिस", "वरच्या बॉक्समधून आवाज न देता एका टॅपवर पाणी, नॅपकिन, चमचा किंवा बिल मागवता येते.", "from-sky-500/35 via-blue-900/60 to-slate-900 border-sky-400/70", "bg-sky-500/30 border-sky-300/50"],
          ["🌶️", "तिखट व पार्सल", "प्रत्येक डिशवर कमी/मध्यम/झणझणीत तिखट आणि वेगळे पार्सल (📦) पर्याय निवडता येतो.", "from-orange-500/35 via-red-900/60 to-slate-900 border-orange-400/70", "bg-orange-500/30 border-orange-300/50"],
          ["🎟️", "कूपन व बिल स्प्लिट", "ऑर्डर कन्फर्म झाल्यावर डिस्काउंट कूपन लावा किंवा १ ते ८ जणांमध्ये बिल समान वाटून पहा.", "from-purple-500/35 via-fuchsia-900/60 to-slate-900 border-purple-400/70", "bg-purple-500/30 border-purple-300/50"],
          ["💳", "Cash / Online पेमेंट", "तुम्ही रोख (Cash) किंवा UPI (PhonePe / GPay / QR) ने थेट मोबाईलवरून पेमेंट करू शकता.", "from-cyan-500/35 via-indigo-900/60 to-slate-900 border-cyan-400/70", "bg-cyan-500/30 border-cyan-300/50"],
          ["⭐", "WhatsApp बिल व रेटिंग", "पेमेंटनंतर WhatsApp नंबर टाकून Bill PDF घ्या आणि स्टार रेटिंग द्या.", "from-amber-500/35 via-yellow-900/60 to-slate-900 border-amber-400/70", "bg-amber-500/30 border-amber-300/50"],
        ];
        const sel = openMenuInfoIdx !== null ? items[openMenuInfoIdx] : null;
        return (
          <div className="fixed inset-0 z-[72] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3.5" onClick={() => { if (sel) setOpenMenuInfoIdx(null); else setShowMenuInfo(false); }}>
            <div className="rounded-3xl max-w-sm w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-purple-400/40 bg-slate-950 text-white" onClick={(e) => e.stopPropagation()}>
              <div className={`bg-gradient-to-r ${THEME_GRADIENTS[hotel.theme] || THEME_GRADIENTS.emerald} text-white p-4 flex items-center justify-between`}>
                <div>
                  <h2 className="font-black text-base">{sel ? `${sel[0]} ${sel[1]}` : "ℹ️ मेनू कसा वापरायचा?"}</h2>
                  <p className="text-[11px] text-white/85">{sel ? "मागे जाण्यासाठी ← दाबा" : "कोणत्याही चौकोनी बॉक्सवर टॅप करा"}</p>
                </div>
                <button onClick={() => { if (sel) setOpenMenuInfoIdx(null); else setShowMenuInfo(false); }} className="bg-white/20 text-white font-black px-2.5 py-1 rounded-xl text-xs">{sel ? "←" : "✕"}</button>
              </div>
              <div className="p-3.5 overflow-y-auto">
                {sel ? (
                  <div className={`rounded-3xl p-5 border-2 bg-gradient-to-br ${sel[3]} text-white space-y-3 shadow-xl`}>
                    <div className="flex items-center justify-between">
                      <span className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-3xl ${sel[4]}`}>{sel[0]}</span>
                      <button type="button" onClick={() => setOpenMenuInfoIdx(null)} className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-white/15 text-white border border-white/25">
                        ← मागे
                      </button>
                    </div>
                    <h3 className="font-black text-base">{sel[1]}</h3>
                    <p className="text-xs leading-relaxed text-white/95">{sel[2]}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {items.map(([ico, ttl, , grad, iconBg], idx) => (
                      <button
                        key={ttl}
                        type="button"
                        onClick={() => setOpenMenuInfoIdx(idx)}
                        className={`rounded-2xl p-4 border-2 bg-gradient-to-br ${grad} text-white flex flex-col items-center justify-center text-center gap-2 min-h-[114px] shadow-lg active:scale-95 transition-transform`}
                      >
                        <span className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-2xl ${iconBg}`}>{ico}</span>
                        <span className="font-extrabold text-xs leading-snug text-white">{ttl}</span>
                        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/20">पहा →</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
            {tableFreedNotice && (
        <div className="fixed inset-0 z-[75] bg-slate-950/90 backdrop-blur-md text-white flex items-center justify-center p-6 text-center">
          <div className="bg-slate-900 border border-sky-400/40 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="text-4xl">🔄</div>
            <h2 className="text-lg font-black text-sky-200">हे टेबल मोकळे झाले आहे</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              अ‍ॅडमिनने हे टेबल फ्री केल्यामुळे जुना मेनू व कार्ट रीसेट झाले आहे.
            </p>
            <button
              onClick={() => setTableFreedNotice(false)}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black py-3 rounded-2xl text-sm shadow-lg"
            >
              नवीन ऑर्डर सुरू करा
            </button>
          </div>
        </div>
      )}
      <div className="relative z-10 max-w-md mx-auto p-3 space-y-4 pb-44">
        {getActiveBlock() && (
          <div className="fixed inset-0 z-[70] bg-slate-950/95 text-white flex items-center justify-center p-6 text-center">
            <div className="bg-slate-900 border-2 border-red-500/60 rounded-3xl p-6 max-w-sm w-full space-y-3 shadow-2xl">
              <div className="text-5xl">🚫</div>
              <h2 className="text-xl font-black text-red-400">ऑर्डर सेवा तात्पुरती बंद आहे</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                या मोबाईलवरून सध्या ऑर्डर स्वीकारली जात नाही.
                {getActiveBlock()?.expiresAt
                  ? ` कृपया ${new Date(Number(getActiveBlock().expiresAt)).toLocaleString()} नंतर पुन्हा प्रयत्न करा.`
                  : " अधिक माहितीसाठी कृपया हॉटेल व्यवस्थापनाशी संपर्क साधा."}
              </p>
            </div>
          </div>
        )}

        {!langChosen && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center space-y-3 text-gray-900">
              <h2 className="font-bold text-lg">{hotel.name}</h2>
              <p className="text-xs text-gray-500">भाषा निवडा / भाषा चुनें / Language</p>
              {(["mr", "hi", "en"] as Lang[]).map((l) => (
                <button key={l} onClick={() => { setLang(l); setLangChosen(true); }} className="w-full py-3.5 rounded-xl bg-emerald-700 text-white font-extrabold text-base">
                  {l === "mr" ? "मराठी" : l === "hi" ? "हिंदी" : "English"}
                </button>
              ))}
            </div>
          </div>
        )}

        {langChosen && !orderMode && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-3.5 text-gray-900 shadow-2xl">
              <h2 className="font-black text-lg">{hotel.name}</h2>
              <p className="text-xs text-gray-500 font-bold">
                {lang === "hi" ? "आप कैसे ऑर्डर करना चाहते हैं?" : lang === "en" ? "How would you like to order?" : "तुम्हाला कशी ऑर्डर करायची आहे?"}
              </p>
              <button
                onClick={() => setOrderMode("dinein")}
                className="w-full py-4 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-base shadow-lg flex items-center justify-center gap-2"
              >
                🍽️ {lang === "hi" ? "यहाँ बैठकर खाना (Dine-in)" : lang === "en" ? "Eat Here (Dine-in)" : "इथे बसून खायचंय (Dine-in)"}
              </button>
              <button
                onClick={() => setOrderMode("parcel")}
                className="w-full py-4 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-base shadow-lg flex items-center justify-center gap-2"
              >
                📦 {lang === "hi" ? "पार्सल / Takeaway" : lang === "en" ? "Parcel / Takeaway" : "पार्सल / Takeaway"}
              </button>
              <button onClick={() => setLangChosen(false)} className="text-xs font-bold text-gray-400 pt-1">
                ← भाषा बदला
              </button>
            </div>
          </div>
        )}

        {showVerifyModal && (
          <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => !verifyBusy && setShowVerifyModal(false)}>
            <div className="bg-white rounded-3xl p-5 max-w-sm w-full space-y-3.5 text-gray-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="text-center space-y-1">
                <div className="text-3xl">{orderMode === "parcel" ? "📦" : "🪑"}</div>
                <h3 className="font-black text-base">
                  {orderMode === "parcel" ? "पार्सल ऑर्डर कन्फर्म करा" : "मी टेबलवरच बसलोय ✅"}
                </h3>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  {hotel?.settings?.gpsGuardEnabled && orderMode === "dinein"
                    ? "📍 तुमची ऑर्डर योग्य टेबलवर पोहोचवण्यासाठी आम्ही फक्त खात्री करून घेतो की तुम्ही हॉटेलमध्ये आहात (तुमचे लोकेशन सेव्ह होत नाही)."
                    : "कृपया फक्त तुमचे नाव लिहा — लगेच ऑर्डर किचनला जाईल."}
                </p>
              </div>
              <input
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="तुमचे नाव (मराठी / हिंदी / English)"
                className="w-full border-2 border-gray-200 focus:border-emerald-500 rounded-2xl px-4 py-3 text-sm font-bold text-gray-900 bg-gray-50 outline-none"
              />
              {gpsStatusMsg && <p className="text-xs font-bold text-emerald-700 bg-emerald-50 p-2 rounded-xl text-center">{gpsStatusMsg}</p>}
              {verifyErr && (
                <div className="text-xs font-bold text-amber-900 bg-amber-50 border border-amber-300 p-2.5 rounded-xl space-y-2">
                  <p>{verifyErr}</p>
                  {orderMode === "dinein" && (
                    <button
                      onClick={() => { setOrderMode("parcel"); setVerifyErr(""); }}
                      className="w-full py-2 rounded-xl bg-amber-500 text-white font-black text-xs"
                    >
                      📦 पार्सल / Takeaway निवडा
                    </button>
                  )}
                </div>
              )}
              <div className="flex gap-2">
                <button disabled={verifyBusy} onClick={() => setShowVerifyModal(false)} className="flex-1 py-3 rounded-2xl font-bold text-xs bg-gray-200 text-gray-800">
                  रद्द करा
                </button>
                <button disabled={verifyBusy} onClick={confirmAndPlaceOrder} className="flex-[1.6] py-3 rounded-2xl font-black text-xs bg-emerald-600 text-white shadow">
                  {verifyBusy ? "तपासत आहे..." : "✅ ऑर्डर पक्की करा"}
                </button>
              </div>
            </div>
          </div>
        )}

        {greenMsg && (
          <div className={`fixed inset-0 z-50 bg-gradient-to-br from-emerald-500 via-emerald-700 to-teal-900 text-white flex flex-col items-center justify-center p-6 text-center overflow-hidden ${greenClosing ? "tp-green-backdrop-out" : "tp-green-backdrop-in"}`}>
            <div className="absolute w-80 h-80 rounded-full bg-emerald-300/20 blur-3xl pointer-events-none" />
            <div className={`relative flex flex-col items-center max-w-xs w-full ${greenClosing ? "tp-green-card-out" : "tp-green-card-in"}`}>
              <div className="relative w-32 h-32 flex items-center justify-center mb-6">
                <div className="absolute inset-0 rounded-full border-2 border-white/45 tp-tick-ring-1" />
                <div className="absolute inset-0 rounded-full border-2 border-emerald-200/35 tp-tick-ring-2" />
                <div className="w-28 h-28 rounded-full bg-white/15 backdrop-blur-md border border-white/30 shadow-2xl flex items-center justify-center">
                  <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none">
                    <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.22)" strokeWidth="6" />
                    <circle cx="50" cy="50" r="44" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" transform="rotate(-90 50 50)" className="tp-tick-circle" />
                    <path d="M30 52 L44 66 L72 36" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" className="tp-tick-check" />
                  </svg>
                </div>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight drop-shadow-md tp-tick-text-1">{greenMsg}</h2>
              <p className="mt-2 text-xs font-semibold text-emerald-100/90 tracking-wide tp-tick-text-2">TablePe • Verified</p>
            </div>
          </div>
        )}

        {galleryImgs && (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" onClick={() => setGalleryImgs(null)}>
            <div className="bg-white rounded-2xl p-4 max-w-sm w-full space-y-3 text-gray-900" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-sm">📸 डिश फोटो गॅलरी</h3>
                <button onClick={() => setGalleryImgs(null)} className="bg-gray-200 px-2.5 py-1 rounded-lg text-xs font-bold">✕</button>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {galleryImgs.map((u, idx) => (
                  <img key={idx} src={u} alt="Dish" className="w-full h-48 object-cover rounded-xl border" />
                ))}
              </div>
            </div>
          </div>
        )}

        {activeStory && (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setActiveStory(null)}>
            <div className="bg-slate-950 text-white rounded-3xl overflow-hidden max-w-sm w-full border border-white/20 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="relative h-72 w-full">
                <img src={activeStory.image_url || "/logo.jpg"} alt={dishTitle(activeStory)} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/40" />
                <button onClick={() => setActiveStory(null)} className="absolute top-3 right-3 bg-black/60 text-white w-8 h-8 rounded-full font-black text-xs">✕</button>
                <span className="absolute top-3 left-3 bg-gradient-to-r from-amber-400 to-pink-500 text-slate-950 text-[10px] font-black px-3 py-1 rounded-full shadow">
                  ⭐ आजचे खास
                </span>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-black text-lg truncate">{dishTitle(activeStory)}</h3>
                  <span className="text-emerald-400 font-black text-base shrink-0">₹{getPrice(Number(activeStory.full_price))}</span>
                </div>
                {!activeStory.out_of_stock ? (
                  <button
                    onClick={() => {
                      const fKey = `${activeStory.id}_full`;
                      setCart({ ...cart, [fKey]: (cart[fKey] || 0) + 1 });
                      setActiveStory(null);
                    }}
                    className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black py-3 rounded-2xl text-sm shadow-lg"
                  >
                    + कार्टमध्ये जोडा (₹{getPrice(Number(activeStory.full_price))})
                  </button>
                ) : (
                  <p className="text-center text-xs font-bold text-red-400">सध्या उपलब्ध नाही</p>
                )}
              </div>
            </div>
          </div>
        )}

        {showCodeModal && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-5 max-w-xs w-full space-y-3 text-center text-gray-900">
              <h3 className="font-extrabold text-base">🔐 टेबल पासकोड टाका</h3>
              <p className="text-xs text-gray-500">ऑर्डर कन्फर्म करण्यासाठी टेबलावरील ४-अंकी कोड टाका.</p>
              <input value={tableCodeInput} onChange={(e) => setTableCodeInput(e.target.value)} maxLength={6} placeholder="••••" className="w-full text-center tracking-widest text-xl font-bold border-2 rounded-xl py-2" />
              <div className="flex gap-2">
                <button onClick={() => setShowCodeModal(false)} className="flex-1 bg-gray-200 py-2.5 rounded-xl font-bold text-xs">रद्द करा</button>
                <button
                  onClick={() => {
                    if (tableCodeInput.trim() === String(hotel.settings?.tablePasscode)) {
                      setShowCodeModal(false);
                      placeOrder(true);
                    } else {
                      setServiceMsg("चुकीचा टेबल कोड ❌");
                      setTimeout(() => setServiceMsg(""), 2000);
                    }
                  }}
                  className="flex-1 bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-xs"
                >
                  कन्फर्म करा ✅
                </button>
              </div>
            </div>
          </div>
        )}

        <div style={(hotel.settings?.premiumEnabled || hotel.settings?.premiumUnlocked?.customBranding) && hotel.settings?.premiumActive?.customBranding && hotel.settings?.brandColor ? { background: hotel.settings.brandColor } : undefined} className={`bg-gradient-to-br ${THEME_GRADIENTS[hotel.theme] || THEME_GRADIENTS.emerald} text-white rounded-3xl p-4 shadow-2xl border border-white/25 backdrop-blur-md`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img src={hotel.logo_url || "/logo.jpg"} alt={hotel.name} className="w-12 h-12 rounded-2xl object-cover ring-2 ring-amber-300/70 shadow-md shrink-0" />
              <div className="min-w-0">
                <h1 className="font-black text-lg tracking-tight truncate">{hotel.name}</h1>
                <p className="text-[11px] text-white/85">{t.scanSub}</p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <span className="bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 font-black px-3.5 py-1 rounded-2xl text-xs shadow-md">🪑 {tableName}</span>
              <button
                type="button"
                onClick={() => { setOpenMenuInfoIdx(null); setShowMenuInfo(true); }}
                className="bg-white/20 hover:bg-white/30 text-white border border-white/30 font-extrabold px-2.5 py-0.5 rounded-xl text-[10px] backdrop-blur-sm"
              >
                ℹ️ माहिती
              </button>
            </div>
          </div>
          {vipActive && <p className="text-xs font-extrabold text-amber-200 mt-1">🥂 VIP / AC केबिन मेनू {vipPct > 0 ? `(+${vipPct}% AC दर)` : ""}</p>}
          {isPreOrderMode && (
            <div className="mt-2 bg-black/30 rounded-xl p-2.5 space-y-2 text-xs">
              <div className="flex gap-2">
                <button onClick={() => setPreBookType("parcel")} className={`flex-1 py-1.5 rounded-lg font-extrabold ${preBookType === "parcel" ? "bg-amber-400 text-slate-950" : "bg-white/15 text-white"}`}>📦 पार्सल टेक-अवे</button>
                <button onClick={() => setPreBookType("table")} className={`flex-1 py-1.5 rounded-lg font-extrabold ${preBookType === "table" ? "bg-amber-400 text-slate-950" : "bg-white/15 text-white"}`}>🪑 टेबल प्री-बुकिंग</button>
              </div>
              <input value={preBookTime} onChange={(e) => setPreBookTime(e.target.value)} placeholder="येण्याची वेळ (उदा. 8:30 PM)" className="w-full rounded-lg px-2.5 py-1.5 text-xs text-gray-900 bg-white" />
            </div>
          )}
          {hotel.settings?.wifi !== false && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {hotel.wifi_pass ? (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(String(hotel.wifi_pass));
                    setServiceMsg("WiFi पासवर्ड कॉपी झाला ✅");
                    setTimeout(() => setServiceMsg(""), 2000);
                  }}
                  className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur-sm rounded-2xl px-3.5 py-1.5 text-xs text-white shadow-sm active:scale-95 transition"
                >
                  <span>📶 {t.wifi}</span>
                  <span className="font-black text-amber-300 tracking-wide">{hotel.wifi_pass}</span>
                  <span className="bg-white/20 px-2 py-0.5 rounded-lg text-[10px] font-extrabold">📋 कॉपी</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-2xl px-3 py-1 text-[11px] text-white/90 font-bold">
                  📶 मोफत WiFi उपलब्ध (पासवर्ड: सेटिंग्जमध्ये टाका)
                </span>
              )}
            </div>
          )}
        </div>

        {(() => {
          const stories = [...menu.filter((m) => m.is_special), ...menu.filter((m) => !m.is_special && m.image_url)].slice(0, 8);
          if (stories.length === 0) return null;
          return (
            <div className="bg-white/95 backdrop-blur-md rounded-3xl p-3 border border-white/60 shadow-xl text-gray-900">
              <p className="text-[11px] font-black text-gray-700 mb-2 px-1">✨ आजचे खास (Stories)</p>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {stories.map((st) => (
                  <button key={st.id} onClick={() => setActiveStory(st)} className="shrink-0 flex flex-col items-center gap-1 w-16">
                    <div className="p-[2.5px] rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 shadow">
                      <img src={st.image_url || "/logo.jpg"} alt={dishTitle(st)} className="w-14 h-14 rounded-full object-cover border-2 border-white" />
                    </div>
                    <span className="text-[10px] font-bold text-gray-800 truncate w-full text-center">{dishTitle(st)}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {order && order.pay_status !== "paid" && (
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-4 sm:p-5 border border-white/60 space-y-4 text-gray-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-black text-base text-gray-900">🧾 तुमची चालू ऑर्डर</h3>
                <p className="text-[11px] text-gray-500">आयटम कमी-जास्त करा किंवा बिल भरा</p>
              </div>
              <div className="flex items-center gap-1.5">
                {hotel.settings?.tableTransfer && hotel.settings?.tableTransferPublic && freeTables.length > 0 && (
                  <button onClick={() => setShowPublicShift((v) => !v)} className="bg-indigo-100 text-indigo-800 font-extrabold text-[11px] px-2.5 py-1.5 rounded-xl">
                    🔄 टेबल बदला
                  </button>
                )}
                <span className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-sm px-3.5 py-1.5 rounded-2xl shadow-sm">एकूण: ₹{orderTotal}</span>
              </div>
            </div>

            {showPublicShift && freeTables.length > 0 && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-2.5 flex flex-wrap items-center gap-2 text-xs">
                <select value={publicShiftTarget} onChange={(e) => setPublicShiftTarget(e.target.value)} className="flex-1 border rounded-xl px-2.5 py-1.5 bg-white text-gray-900 font-bold">
                  <option value="">नवीन रिकामा टेबल निवडा...</option>
                  {freeTables.filter((ft) => ft !== tableName).map((ft) => (
                    <option key={ft} value={ft}>{ft}</option>
                  ))}
                </select>
                <button onClick={executePublicTableShift} className="bg-indigo-600 text-white font-extrabold px-3 py-1.5 rounded-xl">शिफ्ट करा ✅</button>
              </div>
            )}

            {(order.items || []).length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="text-[11px] font-black text-emerald-800 shrink-0">🔁 पुन्हा मागवा:</span>
                {(order.items || []).slice(0, 4).map((it: any, rIdx: number) => {
                  const baseName = String(it.name || "").replace(/\s*\((Full|Half)\)/g, "").replace(/\s*\[Parcel\]/g, "").replace(/\s*🌶️.*$/g, "").trim();
                  const matched = menu.find((m) => m.name_mr === baseName || m.name_en === baseName);
                  if (!matched) return null;
                  const isHalf = String(it.name || "").includes("(Half)");
                  const rKey = `${matched.id}_${isHalf ? "half" : "full"}`;
                  return (
                    <button
                      key={rIdx}
                      onClick={() => setCart({ ...cart, [rKey]: (cart[rKey] || 0) + 1 })}
                      className="shrink-0 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-950 font-extrabold text-[11px] px-2.5 py-1 rounded-full"
                    >
                      +1 {baseName}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="bg-gray-50 border rounded-xl p-3 space-y-2 text-xs">
              {(order.items || []).map((it: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between gap-2 font-bold text-gray-800">
                  <span className="flex-1">{it.name} × {it.qty}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => changeOrderItemQty(idx, -1)} className="bg-red-500 text-white px-2.5 py-1 rounded-lg font-black text-xs">−</button>
                    <button onClick={() => changeOrderItemQty(idx, 1)} className="bg-emerald-600 text-white px-2.5 py-1 rounded-lg font-black text-xs">+</button>
                  </div>
                  <span className="w-12 text-right">₹{Number(it.price) * Number(it.qty)}</span>
                  <button onClick={() => removeOrderItem(idx)} className="bg-red-100 text-red-700 px-2 py-1 rounded-lg font-extrabold text-[11px]">✕</button>
                </div>
              ))}
              {order.gst > 0 && (
                <div className="flex justify-between text-gray-600 border-t pt-1">
                  <span>GST (5%)</span>
                  <span>₹{order.gst}</span>
                </div>
              )}
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-700 font-extrabold border-t pt-1">
                  <span>🎟️ कूपन ({appliedCoupon.code} - {appliedCoupon.percent}%)</span>
                  <span>− ₹{discountAmt}</span>
                </div>
              )}
            </div>

            {coupons.length > 0 && !appliedCoupon && (
              <div className="flex gap-2">
                <input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="🎟️ कूपन कोड टाका (उदा. SAVE10)" className="flex-1 border rounded-xl px-3 py-2 text-xs bg-white text-gray-900" />
                <button onClick={applyCoupon} className="bg-purple-700 text-white font-bold px-4 py-2 rounded-xl text-xs">लागू करा</button>
              </div>
            )}

            <div className="bg-gray-50 border rounded-xl p-3">
              <p className="text-xs font-extrabold mb-2 text-gray-900">{t.splitQ}</p>
              <div className="grid grid-cols-8 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    onClick={() => setSplitCount(n)}
                    className={`py-2.5 rounded-xl text-sm font-extrabold ${splitCount === n ? "bg-emerald-700 text-white" : "bg-white border text-gray-900"}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="mt-2.5 bg-emerald-100 border-2 border-emerald-400 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900">
                  ₹{orderTotal} ÷ {splitCount} जण
                </span>
                <span className="text-base font-black text-emerald-950">
                  प्रत्येकी वाटा: ₹{perPerson}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-gray-800">{t.payModeQ}</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => { setOnlineTimer(null); setCashTimer(20); }} className="bg-amber-500 text-white font-extrabold py-3.5 rounded-2xl text-sm">{t.cashBtn}</button>
                <button onClick={() => { setCashTimer(null); setOnlineTimer(60); }} className="bg-emerald-700 text-white font-extrabold py-3.5 rounded-2xl text-sm">{t.onlineBtn}</button>
              </div>
            </div>

            {cashTimer !== null && (
              <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-4 text-center space-y-3">
                <p className="text-sm font-extrabold text-emerald-950">{t.cashCounterMsg}</p>
                <p className="text-xs font-bold text-emerald-700">{t.cashTimerSub}</p>
                <div className="w-full h-2.5 bg-emerald-200/80 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-1000 ease-linear"
                    style={{ width: `${Math.min(100, Math.max(5, ((20 - cashTimer) / 20) * 100))}%` }}
                  />
                </div>
              </div>
            )}

            <button onClick={cancelEntireOrder} className="w-full bg-red-50 border-2 border-red-300 text-red-700 font-extrabold py-2.5 rounded-xl text-xs">
              ❌ संपूर्ण ऑर्डर कॅन्सल करा
            </button>

            {onlineTimer !== null && (
              <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 text-center space-y-3">
                <p className="text-xs font-bold text-amber-950">{t.oneMin}</p>
                <p className="text-3xl font-black text-red-600 font-mono">00:{String(onlineTimer).padStart(2, "0")}</p>
                <div className="bg-white rounded-xl p-2.5 border border-amber-200 text-xs font-extrabold text-gray-900">
                  <div>एकूण बिल: ₹{orderTotal}</div>
                  <div className="text-base text-emerald-800 mt-0.5">
                    प्रत्येकी वाटा ({splitCount} जण): ₹{perPerson}
                  </div>
                </div>
                {hotel.settings?.upiScannerImg ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-extrabold text-emerald-800">📸 हॉटेलचा अधिकृत UPI Scanner स्कॅन करा</p>
                    <img src={hotel.settings.upiScannerImg} alt="Hotel UPI Scanner" className="w-60 max-h-72 object-contain mx-auto rounded-2xl border-2 border-emerald-300 bg-white p-2 shadow" />
                  </div>
                ) : (
                  upiQr && <img src={upiQr} alt="UPI QR" className="w-56 h-56 mx-auto rounded-2xl border-2 bg-white p-2 shadow" />
                )}
                <div className="space-y-2.5">
                  {hotel.settings?.upiLink !== false && hotel.upi_id && (
                    <a href={upiDeepLink} className="block w-full bg-emerald-700 text-white font-extrabold py-3.5 rounded-2xl text-base shadow">
                      📱 UPI App ने भरा (₹{perPerson})
                    </a>
                  )}
                  {(hotel.settings?.upiScannerImg || upiQr) && (
                    <a href={hotel.settings?.upiScannerImg || upiQr} download={`TablePe_QR_${perPerson}.png`} className="block w-full bg-slate-900 text-white font-extrabold py-3.5 rounded-2xl text-base shadow">
                      ⬇️ QR डाउनलोड करा
                    </a>
                  )}
                  <button onClick={() => completePay("online")} className="w-full bg-emerald-600 text-white font-extrabold py-3.5 rounded-2xl text-base shadow">
                    ✅ पेमेंट पूर्ण झाले
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {order && order.pay_status === "paid" && (
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-5 border border-white/60 text-center space-y-3.5 text-gray-900 shadow-2xl">
            <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-900 px-4 py-1.5 rounded-full font-black text-sm">
              ✅ पेमेंट पूर्ण! • ₹{orderTotal}
            </div>
            {Number(order.split_count) > 1 && (
              <p className="text-sm font-bold text-emerald-800">
                {order.split_count} जणांमध्ये प्रत्येकी वाटा: ₹{Math.ceil(orderTotal / Number(order.split_count))}
              </p>
            )}
            <p className="text-xs font-bold text-gray-700 text-left">📲 बिलासाठी तुमचा WhatsApp नंबर द्या:</p>
            <div className="flex gap-2">
              <input value={waNumber} onChange={(e) => setWaNumber(e.target.value)} placeholder="WhatsApp नंबर टाका" className="flex-1 border rounded-xl px-3.5 py-2.5 text-sm text-gray-900 bg-white" />
              <button onClick={() => supabase.from("orders").update({ whatsapp_number: waNumber }).eq("id", order.id)} className="bg-emerald-700 text-white font-extrabold px-5 py-2.5 rounded-xl text-sm">पाठवा</button>
            </div>
            <button onClick={() => window.print()} className="w-full bg-slate-900 text-white font-extrabold py-3.5 rounded-2xl text-sm">📄 Bill PDF</button>

            {/* Customer Rating & Complaint Box (Silver, Gold, Diamond) */}
            {!ratingSent ? (
              <div className="bg-gray-50 border rounded-xl p-3 space-y-2 text-left">
                <p className="text-xs font-extrabold text-gray-900">⭐ जेवण व सेवा कशी वाटली?</p>
                <div className="flex gap-2 justify-center">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button key={s} onClick={() => setRatingStars(s)} className={`text-2xl ${ratingStars >= s ? "opacity-100" : "opacity-30"}`}>⭐</button>
                  ))}
                </div>
                {ratingStars > 0 && (
                  <>
                    <input value={ratingComment} onChange={(e) => setRatingComment(e.target.value)} placeholder="काही सूचना किंवा तक्रार असल्यास लिहा..." className="w-full border rounded-xl px-3 py-2 text-xs bg-white text-gray-900" />
                    <button onClick={submitRating} className="w-full bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs">रेटिंग पाठवा</button>
                  </>
                )}
              </div>
            ) : (
              <p className="text-xs font-extrabold text-emerald-700">🙏 तुमच्या अभिप्रायाबद्दल धन्यवाद!</p>
            )}

            {hotel.settings?.review && hotel.google_review_url && (
              <a href={hotel.google_review_url} target="_blank" rel="noreferrer" className="block w-full bg-amber-400 text-slate-950 font-extrabold py-3.5 rounded-2xl text-sm">
                ⭐ Google वर Review द्या
              </a>
            )}

            {(() => {
              const s = hotel.settings || {};
              const socialOn = Boolean((s.premiumEnabled || s.premiumUnlocked?.socialLinks) && s.premiumActive?.socialLinks);
              if (!socialOn) return null;
              const waRaw = String(s.socialWa || "").trim();
              const waHref = waRaw
                ? waRaw.startsWith("http")
                  ? waRaw
                  : `https://wa.me/91${waRaw.replace(/\D/g, "").slice(-10)}`
                : "";
              const revHref = String(s.socialReview || hotel.google_review_url || "").trim();
              const platforms: SocialPlatformItem[] = [
                s.socialIg ? { key: "instagram", name: "Instagram", icon: "📸", url: s.socialIg, gradient: "linear-gradient(135deg, #405de6, #c13584, #fd1d1d, #f56040)", glow: "rgba(255,105,180,0.45)", btnClass: "bg-gradient-to-r from-pink-600 via-fuchsia-600 to-orange-500 text-white", tagline: "रील्स व खास ऑफर्स फॉलो करा!" } : null,
                waHref ? { key: "whatsapp", name: "WhatsApp", icon: "💬", url: waHref, gradient: "linear-gradient(135deg, #075e54, #128c7e, #25d366)", glow: "rgba(37,211,102,0.45)", btnClass: "bg-gradient-to-r from-emerald-600 to-green-500 text-white", tagline: "थेट WhatsApp वर जोडले राहा!" } : null,
                s.socialFb ? { key: "facebook", name: "Facebook", icon: "📘", url: s.socialFb, gradient: "linear-gradient(135deg, #0b1e5b, #1877f2, #38bdf8)", glow: "rgba(56,189,248,0.4)", btnClass: "bg-gradient-to-r from-blue-700 to-sky-500 text-white", tagline: "आमचे Facebook पेज लाईक करा!" } : null,
                s.socialX ? { key: "x", name: "X", icon: "𝕏", url: s.socialX, gradient: "linear-gradient(135deg, #000000, #18181b, #3f3f46)", glow: "rgba(255,255,255,0.28)", btnClass: "bg-gradient-to-r from-zinc-900 to-neutral-800 text-white", tagline: "X वर लेटेस्ट अपडेट्स पहा!" } : null,
                s.socialYt ? { key: "youtube", name: "YouTube", icon: "▶️", url: s.socialYt, gradient: "linear-gradient(135deg, #450a0a, #dc2626, #f43f5e)", glow: "rgba(248,113,113,0.45)", btnClass: "bg-gradient-to-r from-red-700 to-rose-500 text-white", tagline: "व्हिडिओ व रेसिपी सबस्क्राईब करा!" } : null,
                revHref ? { key: "review", name: "Google Review", icon: "⭐", url: revHref, gradient: "linear-gradient(135deg, #78350f, #d97706, #facc15)", glow: "rgba(250,204,21,0.45)", btnClass: "bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950", tagline: "तुमचा 5-स्टार रिव्ह्यू द्या!" } : null,
              ].filter(Boolean) as SocialPlatformItem[];
              if (platforms.length === 0) return null;
              return (
                <>
                  {showSocialIntro && (
                    <SocialIntroSequence
                      hotelName={hotel.name}
                      themeColor={s.socialThemeColor || s.brandColor || "#ec4899"}
                      platforms={platforms}
                      onClose={() => setShowSocialIntro(false)}
                      onResetMenu={() => {
                        setShowSocialIntro(false);
                        resetMenuSession();
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    />
                  )}
                  <div
                    style={{ background: `linear-gradient(135deg, ${s.socialThemeColor || "#ec4899"}, #0f172a)` }}
                    className="rounded-2xl p-4 text-white space-y-3 shadow-xl border border-white/15"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-black tracking-wide">✨ आमच्याशी जोडले राहा!</p>
                      <p className="text-[11px] text-white/80">सर्व सोशल मीडिया लिंक्स एकामागोमाग एक थीम्ड इंट्रोसह उघडा.</p>
                    </div>
                    <button
                      onClick={() => setShowSocialIntro(true)}
                      className="w-full bg-white text-slate-950 font-black py-3 rounded-xl text-sm shadow-lg active:scale-[0.98] transition"
                    >
                      🚀 All Social Links पहा ({platforms.length})
                    </button>
                    <div className="flex flex-wrap gap-1.5 justify-center">
                      {platforms.map((pl) => (
                        <span key={pl.key} className="text-[10px] font-bold bg-white/15 px-2 py-0.5 rounded-full">
                          {pl.icon} {pl.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}

            <div className="pt-2 space-y-2">
              <button
                onClick={() => {
                  setOrder(null);
                  setAppliedCoupon(null);
                  setRatingSent(false);
                  setRatingStars(0);
                  setRatingComment("");
                  setCart({});
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="w-full bg-gradient-to-r from-emerald-500 to-green-600 text-white font-black py-4 px-4 rounded-2xl text-base shadow-lg border-2 border-emerald-300"
              >
                {lang === "hi"
                  ? "📦 क्या आपको कुछ पार्सल चाहिए?"
                  : lang === "en"
                  ? "📦 Do you want anything as Parcel?"
                  : "📦 तुम्हाला काही पार्सल हवे आहे का?"}
              </button>
              <p className="text-xs font-bold text-emerald-800">
                {lang === "hi"
                  ? "घर ले जाने के लिए नया पार्सल ऑर्डर करने के लिए ऊपर हरे बटन पर टैप करें।"
                  : lang === "en"
                  ? "Tap the green button above to place a new takeaway / parcel order."
                  : "घरी नेण्यासाठी नवीन पार्सल ऑर्डर करायची असल्यास वरील हिरव्या बटनावर टॅप करा."}
              </p>
            </div>
          </div>
        )}

        {(!order || order.pay_status !== "paid") && (
          <>
            {sharedCartEnabled && activeSharedCart?.code && (
              <div className="bg-gradient-to-r from-orange-50 via-amber-50 to-white border-2 border-orange-300 rounded-2xl p-3.5 shadow-sm space-y-2 text-gray-900">
                {isHostOrJoined ? (
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="text-xs">
                      <span className="font-black text-orange-950">🤝 शेअर्ड टेबल कार्ट चालू आहे ({myGuestLabel})</span>
                      <p className="text-[11px] text-orange-800">उशिरा आलेल्या मित्राला हा 4-अंकी कोड सांगा:</p>
                    </div>
                    <span className="bg-slate-950 text-amber-300 font-mono font-black text-lg tracking-widest px-3.5 py-1.5 rounded-xl shadow">
                      {activeSharedCart.code}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-xs">
                      <span className="font-black text-orange-950">🤝 मित्राच्या टेबल कार्टमध्ये जॉइन व्हा</span>
                      <p className="text-[11px] text-orange-800">पहिल्या फोनवरचा 4-अंकी कोड टाका आणि एकाच कार्टमध्ये ऑर्डर जोडा!</p>
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        placeholder="4-अंकी कोड"
                        inputMode="numeric"
                        maxLength={4}
                        className="flex-1 bg-white border-2 border-orange-300 rounded-xl px-3 py-2 text-sm font-mono font-black tracking-widest text-center text-gray-900"
                      />
                      <button
                        onClick={handleJoinTableCart}
                        className="bg-orange-600 hover:bg-orange-700 text-white font-black text-xs px-4 py-2 rounded-xl shadow"
                      >
                        जॉइन करा
                      </button>
                    </div>
                    {joinErr && <p className="text-[11px] font-bold text-red-600">{joinErr}</p>}
                  </div>
                )}
              </div>
            )}
        {hotel.promo_ad?.enabled && hotel.promo_ad?.text && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3 text-sm text-amber-950 font-bold shadow">
            ✨ ऑफर: {hotel.promo_ad.text}
          </div>
        )}

        {showWaterService && (
          <div className="bg-white/95 rounded-3xl p-4 border border-white/60 space-y-3 text-gray-900 shadow-lg">
            <div className="bg-gradient-to-br from-sky-50 to-cyan-50/70 p-3 rounded-2xl border border-sky-100 space-y-2">
              <p className="text-xs font-black text-sky-950">{t.waterPrompt}</p>
              <div className="grid grid-cols-3 gap-2">
                {(hotel.water_options || []).map((w: any) => (
                  <button key={w.id} onClick={() => addWater(w)} className="bg-white hover:bg-sky-50 border border-sky-200 rounded-2xl py-2.5 px-1.5 text-xs font-extrabold text-gray-900 shadow-sm transition">
                    <div className="truncate">+ {w.name}</div>
                    <div className="text-sky-600 font-black mt-0.5">{w.price > 0 ? `₹${w.price}` : "Free"}</div>
                  </button>
                ))}
              </div>
            </div>
            {showServiceBtns && (
              <div className="grid grid-cols-4 gap-2">
                {[
                  ["💧 पाणी", "पाणी"],
                  ["🧻 नॅपकिन", "नॅपकिन"],
                  ["🥄 चमचा", "चमचा"],
                  ["🧾 बिल", "बिल"],
                ].map(([lbl, type]) => (
                  <button key={type} onClick={() => sendServiceReq(type)} className="bg-amber-50/90 hover:bg-amber-100 border border-amber-200/80 rounded-2xl py-2.5 text-xs font-extrabold text-amber-950 shadow-sm transition">
                    {lbl}
                  </button>
                ))}
              </div>
            )}
            {hotel.settings?.customWaiterReq && (
              <div className="pt-2 border-t border-gray-100 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {["🍽️ एक्स्ट्रा प्लेट", "🥗 सॅलड", "♨️ गरम पाणी", "🧂 मीठ/लिंबू"].map((cr) => (
                    <button key={cr} onClick={() => sendServiceReq(cr)} className="bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 rounded-xl px-2.5 py-1 text-[11px] font-extrabold">
                      {cr}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input value={customReqText} onChange={(e) => setCustomReqText(e.target.value)} placeholder="वेटरला खास विनंती लिहा..." className="flex-1 border rounded-xl px-3 py-1.5 text-xs bg-gray-50 text-gray-900" />
                  <button
                    onClick={() => {
                      if (!customReqText.trim()) return;
                      sendServiceReq(customReqText.trim());
                      setCustomReqText("");
                    }}
                    className="bg-purple-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                  >
                    पाठवा
                  </button>
                </div>
              </div>
            )}
            {serviceMsg && <p className="text-center text-xs font-black text-emerald-700 bg-emerald-50 py-1.5 rounded-xl">{serviceMsg}</p>}
          </div>
        )}

        {/* #4 1-Tap Quick Extra Strip (Gold / Diamond) */}
        {showQuickExtras && quickExtraList.length > 0 && (
          <div className="bg-white/95 border border-white/60 rounded-3xl p-3.5 space-y-2 text-gray-900 shadow-lg">
            <p className="text-xs font-black text-emerald-900">⚡ झटपट Extra जोडा (१-टॅप)</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {quickExtraList.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => addWater({ id: `${ex.id}_extra`, name: dishTitle(ex), price: ex.full_price })}
                  className="shrink-0 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-2xl px-3.5 py-2 text-xs font-extrabold text-gray-900 shadow-sm transition"
                >
                  + {dishTitle(ex)} <span className="text-emerald-700 font-black">₹{ex.full_price}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Combos & Thali Offers */}
        {combos.length > 0 && (
          <div className="bg-amber-50/95 border-2 border-amber-400 rounded-2xl p-3.5 space-y-2 text-gray-900 shadow-lg">
            <h3 className="font-extrabold text-sm text-amber-950">🍱 आजचे खास कॉम्बो / थाळी</h3>
            {combos.map((c: any) => {
              const cKey = `combo_${c.id}`;
              return (
                <div key={c.id} className="bg-white rounded-xl p-3 border flex items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-sm">{c.name} — <span className="text-emerald-700">₹{c.price}</span></div>
                    <div className="text-xs text-gray-600">{c.items}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => setCart({ ...cart, [cKey]: (cart[cKey] || 0) + 1 })} className="bg-amber-400 text-slate-950 font-extrabold px-3 py-2 rounded-xl text-xs">
                      + Add ({cart[cKey] || 0})
                    </button>
                    {(cart[cKey] || 0) > 0 && (
                      <button onClick={() => decCart(cKey)} className="bg-red-100 text-red-700 font-black px-2.5 py-2 rounded-xl text-xs">−</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="bg-white/95 rounded-3xl p-3.5 border border-white/60 space-y-2.5 text-gray-900 shadow-lg">
          <div className="flex items-center gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchPh} className="flex-1 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm bg-gray-50/90 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            <button
              type="button"
              onClick={startVoiceSearch}
              title="बोलून शोधा"
              className={`shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center text-base font-bold transition shadow-sm ${listeningVoice ? "bg-red-500 text-white animate-pulse" : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"}`}
            >
              🎤
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {[["all", t.all], ["veg", t.veg], ["nonveg", t.nonveg], ["cold", t.cold]].map(([k, lbl]) => (
              <button key={k} onClick={() => setCat(k)} className={`px-4 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap transition ${cat === k ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>{lbl}</button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((item) => {
            const fKey = `${item.id}_full`;
            const hKey = `${item.id}_half`;
            return (
              <div key={item.id} className="bg-white/95 tp-card-opt rounded-3xl p-4 border border-white/60 flex items-start gap-3.5 text-gray-900 shadow-lg">
                <div className="relative shrink-0">
                  <img
                    src={item.image_url || "/logo.jpg"}
                    alt={dishTitle(item)}
                    onClick={() => {
                      if ((hotel.settings?.premiumEnabled || hotel.settings?.premiumUnlocked?.photoGallery) && hotel.settings?.premiumActive?.photoGallery) {
                        const extras: string[] = hotel.settings?.dishGalleries?.[item.id] || [];
                        const allImgs = [item.image_url || "/logo.jpg", ...extras].filter(Boolean);
                        if (allImgs.length > 0) setGalleryImgs(allImgs);
                      }
                    }}
                    className="w-24 h-24 rounded-2xl object-cover cursor-pointer shadow-md ring-1 ring-black/5"
                  />
                  {(hotel.settings?.premiumEnabled || hotel.settings?.premiumUnlocked?.photoGallery) && hotel.settings?.premiumActive?.photoGallery && (hotel.settings?.dishGalleries?.[item.id]?.length || 0) > 0 && (
                    <span className="absolute -bottom-1.5 right-0 bg-amber-400 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full shadow">📸 +{hotel.settings.dishGalleries[item.id].length}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs">{item.category === "veg" ? "🟢" : item.category === "nonveg" ? "🔴" : "🥤"}</span>
                    <h4 className="font-black text-base truncate text-gray-900">{dishTitle(item)}</h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {item.is_special && <span className="inline-block bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">⭐ Chef&apos;s Special</span>}
                    {showPrepTime && hotel.settings?.prepTimes?.[item.id] && (
                      <span className="inline-block bg-sky-100 text-sky-900 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">⏱️ ~{hotel.settings.prepTimes[item.id]} मिनिटे</span>
                    )}
                  </div>
                  <p className="text-sm font-black text-emerald-700">Full ₹{getPrice(Number(item.full_price))} {item.half_price ? `• Half ₹${getPrice(Number(item.half_price))}` : ""}</p>
                  {!item.out_of_stock ? (
                    <div className="flex flex-wrap gap-2 items-center">
                      <div className="flex items-center gap-1">
                        <button onClick={() => setCart({ ...cart, [fKey]: (cart[fKey] || 0) + 1 })} className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold shadow-sm transition ${ (cart[fKey] || 0) > 0 ? "bg-emerald-600 text-white" : "bg-emerald-50 border border-emerald-300 text-emerald-950" }`}>
                          + Full ({cart[fKey] || 0})
                        </button>
                        {(cart[fKey] || 0) > 0 && (
                          <button onClick={() => decCart(fKey)} className="bg-red-500 px-3 py-2 rounded-2xl text-xs font-black text-white shadow-sm">−</button>
                        )}
                      </div>
                      {item.half_price && (
                        <div className="flex items-center gap-1">
                          <button onClick={() => setCart({ ...cart, [hKey]: (cart[hKey] || 0) + 1 })} className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold shadow-sm transition ${ (cart[hKey] || 0) > 0 ? "bg-amber-500 text-white" : "bg-amber-50 border border-amber-300 text-amber-950" }`}>
                            + Half ({cart[hKey] || 0})
                          </button>
                          {(cart[hKey] || 0) > 0 && (
                            <button onClick={() => decCart(hKey)} className="bg-red-500 px-3 py-2 rounded-2xl text-xs font-black text-white shadow-sm">−</button>
                          )}
                        </div>
                      )}
                      <button onClick={() => setParcelItems({ ...parcelItems, [item.id]: !parcelItems[item.id] })} className={`px-3 py-2 rounded-2xl text-xs font-extrabold border transition ${parcelItems[item.id] ? "bg-amber-400 text-slate-950 border-amber-500 shadow-sm" : "bg-gray-50 text-gray-700 border-gray-200"}`}>
                        📦 Parcel
                      </button>
                      {showSpice && (
                        <div className="flex gap-1.5 w-full pt-0.5">
                          {["कमी तिखट", "मध्यम", "झणझणीत"].map((sp) => (
                            <button
                              key={sp}
                              onClick={() => setSpiceItems({ ...spiceItems, [item.id]: spiceItems[item.id] === sp ? "" : sp })}
                              className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold border transition ${spiceItems[item.id] === sp ? "bg-red-600 text-white border-red-600 shadow-sm" : "bg-gray-50 text-gray-700 border-gray-200"}`}
                            >
                              🌶️ {sp}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="inline-block bg-red-100 text-red-700 px-3 py-1 rounded-lg text-xs font-extrabold">❌ {t.outOfStock}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

          </>
        )}

        {cartCount > 0 && (
          <>
            {cartSheetOpen && (
              <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-end justify-center" onClick={() => setCartSheetOpen(false)}>
                <div className="bg-white/95 backdrop-blur-xl text-gray-900 w-full max-w-md rounded-t-3xl p-5 space-y-3.5 shadow-2xl border-t border-white/60 max-h-[82vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between border-b pb-2.5">
                    <div>
                      <h3 className="font-black text-base">🛒 टेबल कार्ट ({cartCount + otherSharedItems.reduce((s, it) => s + Number(it.qty || 1), 0)} आयटम्स)</h3>
                      {sharedCartEnabled && activeSharedCart?.code && isHostOrJoined && (
                        <p className="text-[11px] font-bold text-orange-700">
                          🤝 Join Code: <span className="font-mono font-black bg-orange-100 px-1.5 py-0.5 rounded">{activeSharedCart.code}</span> {syncingShared ? "• सिंक होत आहे..." : "• लाईव्ह सिंक"}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => { setCart({}); setCartSheetOpen(false); }} className="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-1 rounded-lg">🗑️ Clear</button>
                      <button onClick={() => setCartSheetOpen(false)} className="bg-gray-200 text-gray-800 text-xs font-black px-2.5 py-1 rounded-lg">✕</button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {cartEntries.map(([key, qty]) => {
                      const [mId, sz] = key.split("_");
                      const mItem = menu.find((x) => x.id === mId);
                      const cItem = !mItem ? (hotel.settings?.combos || []).find((c: any) => c.id === mId) : null;
                      const label = mItem ? `${dishTitle(mItem)} (${sz === "half" ? "Half" : "Full"})` : cItem ? cItem.name : "Item";
                      const unitPrice = mItem ? getPrice(Number(sz === "half" && mItem.half_price ? mItem.half_price : mItem.full_price)) : cItem ? getPrice(Number(cItem.price)) : 0;
                      return (
                        <div key={key} className="flex items-center justify-between bg-gray-50 rounded-2xl px-3 py-2 text-xs font-bold border">
                          <span className="flex-1 truncate">{label}</span>
                          <div className="flex items-center gap-1.5 mx-2">
                            <button onClick={() => decCart(key)} className="bg-red-500 text-white w-6 h-6 rounded-lg font-black">−</button>
                            <span className="w-5 text-center">{qty}</span>
                            <button onClick={() => setCart({ ...cart, [key]: qty + 1 })} className="bg-emerald-600 text-white w-6 h-6 rounded-lg font-black">+</button>
                          </div>
                          <span className="w-12 text-right font-black">₹{unitPrice * qty}</span>
                        </div>
                      );
                    })}
                  </div>
                  {hotel.settings?.cookingNote !== false && (
                    <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="📝 कुकिंग नोट (उदा. कमी तिखट)..." className="w-full border rounded-2xl px-3.5 py-2.5 text-sm bg-gray-50 text-gray-900" />
                  )}
                  {sharedCartEnabled && otherSharedItems.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-dashed border-orange-300">
                      <p className="text-[11px] font-black text-orange-900">👥 इतर मित्रांनी ॲड केलेले (Others at the table)</p>
                      {otherSharedItems.map((oi: any, idx: number) => (
                        <div key={oi.key || idx} className="flex items-center justify-between bg-orange-50 rounded-2xl px-3 py-2 text-xs font-bold border border-orange-200">
                          <div className="min-w-0 flex-1 pr-2">
                            <div className="truncate">{oi.name} × {oi.qty}</div>
                            <div className="text-[10px] text-orange-700 font-extrabold">Added by {oi.addedByLabel || "Guest"}</div>
                          </div>
                          <span className="font-black text-orange-950">₹{Number(oi.price || 0) * Number(oi.qty || 1)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => { setCartSheetOpen(false); placeOrder(false); }}
                    className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black py-3.5 rounded-2xl text-base shadow-lg"
                  >
                    ✅ {t.bookOrder} (₹{cartTotal + otherSharedTotal})
                  </button>
                </div>
              </div>
            )}

            {!cartSheetOpen && (
              <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md z-40">
                <div key={`cart-dock-${cartCount}`} className="tp-cart-pop w-full bg-slate-950/80 backdrop-blur-xl text-white rounded-3xl px-4 py-3 shadow-2xl border border-white/25 flex items-center justify-between gap-2">
                  <button onClick={() => setCartSheetOpen(true)} className="flex items-center gap-2.5 text-left min-w-0 flex-1">
                    <span className="bg-emerald-500 text-slate-950 font-black text-xs px-2.5 py-1 rounded-xl shrink-0">🛒 {cartCount}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white truncate">₹{cartTotal}</div>
                      <div className="text-[10px] text-amber-300 font-bold">ऑर्डर पहा ↑</div>
                    </div>
                  </button>
                  <button
                    onClick={() => placeOrder(false)}
                    className="shrink-0 bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 font-black px-4 py-2.5 rounded-2xl text-xs shadow-lg active:scale-95 transition-transform"
                  >
                    {t.bookOrder} →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
