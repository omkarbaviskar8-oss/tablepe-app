"use client";

import { useEffect, useState } from "react";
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
    }, 360);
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

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.lang) setLang(saved.lang);
        if (saved.langChosen) setLangChosen(true);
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
        JSON.stringify({ lang, langChosen, cart, parcelItems, note, splitCount, onlineEndTime })
      );
    } catch {}
  }, [hydrated, storageKey, lang, langChosen, cart, parcelItems, note, splitCount, onlineTimer]);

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

  async function placeOrder(bypassCode = false) {
    const needCode = Boolean((hotel?.settings?.premiumEnabled || hotel?.settings?.premiumUnlocked?.tablePasscode) && hotel?.settings?.premiumActive?.tablePasscode && hotel?.settings?.tablePasscode);
    if (needCode && !bypassCode && tableCodeInput.trim() !== String(hotel.settings.tablePasscode)) {
      setShowCodeModal(true);
      return;
    }
    const items: any[] = order?.items ? [...order.items] : [];
    Object.entries(cart).forEach(([key, qty]) => {
      if (qty <= 0) return;
      if (key.startsWith("combo_")) {
        const cid = key.replace("combo_", "");
        const c = combos.find((x) => x.id === cid);
        if (c) items.push({ id: key, name: `🍱 ${c.name}`, price: c.price, qty });
        return;
      }
      const [id, size] = key.split("_");
      const m = menu.find((x) => x.id === id);
      if (!m) return;
      const isHalf = size === "half" && m.half_price;
      const price = getPrice(Number(isHalf ? m.half_price : m.full_price));
      const sp = showSpice && spiceItems[id] ? ` [${spiceItems[id]}]` : "";
      const name = `${dishTitle(m)} (${isHalf ? "Half" : "Full"})${sp}${parcelItems[id] ? " [Parcel]" : ""}`;
      items.push({ id: key, name, price, qty });
    });
    const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.qty), 0);
    const gst = hotel.settings?.gst ? Math.round(subtotal * 0.05) : 0;
    const total = subtotal + gst;

    if (order) {
      const { data } = await supabase.from("orders").update({ items, subtotal, gst, total, cooking_note: note }).eq("id", order.id).select().single();
      if (data) setOrder(data);
    } else {
      const finalNote = isPreOrderMode ? `[${preBookType === "parcel" ? "📦 पार्सल टेक-अवे" : "🪑 टेबल प्री-बुकिंग"} ${preBookTime ? `वेळ: ${preBookTime}` : ""}] ${note}`.trim() : note;
      const { data } = await supabase.from("orders").insert({ hotel_id: hotelId, table_name: isPreOrderMode ? (preBookType === "parcel" ? "Pre-Order Parcel" : "Table Pre-Book") : tableName, items, subtotal, gst, total, cooking_note: finalNote, is_parcel: isPreOrderMode && preBookType === "parcel" }).select().single();
      if (data) setOrder(data);
    }
    await supabase.from("hotel_tables").update({ status: "ordered" }).eq("hotel_id", hotelId).eq("table_name", tableName);
    setCart({});
    setGreenMsg(t.orderOk);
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
            <div className="tp-orb-1 absolute -top-20 -left-20 w-80 h-80 rounded-full bg-purple-500/60 blur-3xl" />
            <div className="tp-orb-2 absolute bottom-10 -right-20 w-80 h-80 rounded-full bg-orange-500/55 blur-3xl" />
            <div className="tp-orb-3 absolute top-1/3 left-1/4 w-72 h-72 rounded-full bg-fuchsia-500/45 blur-3xl" />
          </div>
        </>
      )}

      {hotel.settings?.festivalTheme && hotel.settings.festivalTheme !== "none" && (() => {
        const ft = hotel.settings.festivalTheme;
        const isRise = ft === "diwali";
        const icons =
          ft === "diwali"
            ? ["🪔", "✨", "🌟", "💫"]
            : ft === "ganesh"
            ? ["🌺", "🌼", "🌸", "✨"]
            : ft === "christmas"
            ? ["❄️", "❅", "✨", "❄️"]
            : ["✨", "🎊", "⭐", "🎉"];
        const tint =
          ft === "diwali"
            ? "from-amber-500/15 via-orange-500/5 to-yellow-500/15"
            : ft === "ganesh"
            ? "from-orange-500/15 via-pink-500/5 to-amber-500/15"
            : ft === "christmas"
            ? "from-sky-400/15 via-cyan-300/5 to-indigo-500/15"
            : "from-purple-500/15 via-fuchsia-500/5 to-amber-400/15";
        const particles = [
          { left: "6%", dur: "8.5s", delay: "0s", size: "text-lg" },
          { left: "16%", dur: "11s", delay: "1.4s", size: "text-sm" },
          { left: "27%", dur: "9.5s", delay: "0.7s", size: "text-xl" },
          { left: "38%", dur: "12s", delay: "2.3s", size: "text-base" },
          { left: "49%", dur: "8.8s", delay: "0.4s", size: "text-lg" },
          { left: "61%", dur: "10.5s", delay: "1.9s", size: "text-sm" },
          { left: "72%", dur: "9.2s", delay: "0.9s", size: "text-xl" },
          { left: "83%", dur: "11.5s", delay: "2.6s", size: "text-base" },
          { left: "92%", dur: "9.8s", delay: "1.1s", size: "text-lg" },
          { left: "22%", dur: "13s", delay: "3.2s", size: "text-sm" },
          { left: "55%", dur: "10.2s", delay: "2.8s", size: "text-base" },
          { left: "78%", dur: "12.4s", delay: "0.2s", size: "text-sm" },
        ];
        return (
          <div className={`fixed inset-0 z-20 pointer-events-none overflow-hidden bg-gradient-to-b ${tint}`}>
            {particles.map((p, idx) => (
              <span
                key={idx}
                className={`absolute select-none opacity-70 ${p.size} ${isRise ? "tp-fest-rise" : "tp-fest-fall"}`}
                style={{ left: p.left, top: isRise ? "0" : "-6vh", animationDuration: p.dur, animationDelay: p.delay }}
              >
                {icons[idx % icons.length]}
              </span>
            ))}
          </div>
        );
      })()}

      <div className="relative z-10 max-w-md mx-auto p-3 space-y-4 pb-44">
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
            <span className="shrink-0 bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 font-black px-3.5 py-1.5 rounded-2xl text-xs shadow-md">🪑 {tableName}</span>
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
          {hotel.settings?.wifi !== false && hotel.wifi_pass && (
            <p className="text-xs text-white/95 mt-2 bg-black/25 rounded-lg px-3 py-1.5 inline-block">
              📶 {t.wifi} <span className="font-bold">{hotel.wifi_pass}</span>
            </p>
          )}
        </div>

        {order && order.pay_status !== "paid" && (
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-4 sm:p-5 border border-white/60 space-y-4 text-gray-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-black text-base text-gray-900">🧾 तुमची चालू ऑर्डर</h3>
                <p className="text-[11px] text-gray-500">आयटम कमी-जास्त करा किंवा बिल भरा</p>
              </div>
              <span className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-sm px-3.5 py-1.5 rounded-2xl shadow-sm">एकूण: ₹{orderTotal}</span>
            </div>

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
        {hotel.promo_ad?.enabled && hotel.promo_ad?.text && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3 text-sm text-amber-950 font-bold shadow">
            ✨ ऑफर: {hotel.promo_ad.text}
          </div>
        )}

        {showWaterService && (
          <div className="bg-white/95 backdrop-blur-md rounded-3xl p-4 border border-white/60 space-y-3 text-gray-900 shadow-xl">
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
            {serviceMsg && <p className="text-center text-xs font-black text-emerald-700 bg-emerald-50 py-1.5 rounded-xl">{serviceMsg}</p>}
          </div>
        )}

        {/* #4 1-Tap Quick Extra Strip (Gold / Diamond) */}
        {showQuickExtras && quickExtraList.length > 0 && (
          <div className="bg-white/95 backdrop-blur-md border border-white/60 rounded-3xl p-3.5 space-y-2 text-gray-900 shadow-xl">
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

        <div className="bg-white/95 backdrop-blur-md rounded-3xl p-3.5 border border-white/60 space-y-2.5 text-gray-900 shadow-xl">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchPh} className="w-full border border-gray-200 rounded-2xl px-4 py-2.5 text-sm bg-gray-50/90 text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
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
              <div key={item.id} className="bg-white/95 backdrop-blur-md rounded-3xl p-4 border border-white/60 flex items-start gap-3.5 text-gray-900 shadow-xl">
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
          <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md bg-emerald-900 text-white rounded-2xl p-3.5 shadow-2xl border border-emerald-700 space-y-2 z-40">
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-extrabold text-amber-300">🛒 {cartCount} आयटम निवडले</span>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black text-white">एकूण: ₹{cartTotal}</span>
                <button onClick={() => setCart({})} className="bg-red-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg">🗑️ Clear</button>
              </div>
            </div>
            {hotel.settings?.cookingNote !== false && (
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="📝 कुकिंग नोट (उदा. कमी तिखट)..." className="w-full bg-emerald-950 text-white text-sm px-3 py-2 rounded-xl placeholder:text-white/60" />
            )}
            <button onClick={() => placeOrder(false)} className="w-full bg-amber-400 text-slate-950 font-extrabold py-3.5 rounded-xl text-base">
              {t.bookOrder} (₹{cartTotal})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
