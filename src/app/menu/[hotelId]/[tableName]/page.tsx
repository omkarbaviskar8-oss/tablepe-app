"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { supabase, THEME_GRADIENTS } from "@/lib/supabase";
import { I18N, Lang } from "@/lib/i18n";

export default function OrderMenuPage({ params }: { params: { hotelId: string; tableName: string } }) {
  const hotelId = decodeURIComponent(params.hotelId);
  const tableName = decodeURIComponent(params.tableName);

  const [hotel, setHotel] = useState<any>(null);
  const [menu, setMenu] = useState<any[]>([]);
  const [order, setOrder] = useState<any>(null);
  const [lang, setLang] = useState<Lang>("mr");
  const [langChosen, setLangChosen] = useState(false);
  const [cat, setCat] = useState("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [parcelItems, setParcelItems] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const [splitCount, setSplitCount] = useState(1);
  const [greenMsg, setGreenMsg] = useState<string | null>(null);
  const [onlineTimer, setOnlineTimer] = useState<number | null>(null);
  const [payQrUrl, setPayQrUrl] = useState("");
  const [waNumber, setWaNumber] = useState("");
  const [toast, setToast] = useState("");

  function ping(m: string) {
    setToast(m);
    setTimeout(() => setToast(""), 2500);
  }

  useEffect(() => {
    async function load() {
      const { data: h } = await supabase.from("hotels").select("*").eq("id", hotelId).single();
      if (h) setHotel(h);
      const { data: m } = await supabase.from("menu_items").select("*").eq("hotel_id", hotelId);
      if (m) setMenu(m);
      await supabase.from("hotel_tables").upsert({ hotel_id: hotelId, table_name: tableName, status: "occupied" }, { onConflict: "hotel_id,table_name" });
      const { data: tblRow } = await supabase.from("hotel_tables").select("status").eq("hotel_id", hotelId).eq("table_name", tableName).maybeSingle();
      const { data: ord } = tblRow?.status === "ordered" ? await supabase
        .from("orders")
        .select("*")
        .eq("hotel_id", hotelId)
        .eq("table_name", tableName)
        .neq("pay_status", "paid")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle() : { data: null };
      if (ord) setOrder(ord);
    }
    load();

    const ch = supabase
      .channel(`menu_${hotelId}_${tableName}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "hotels", filter: `id=eq.${hotelId}` }, (p) => setHotel(p.new))
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items", filter: `hotel_id=eq.${hotelId}` }, () => {
        supabase.from("menu_items").select("*").eq("hotel_id", hotelId).then(({ data }) => data && setMenu(data));
      })
      .subscribe();

    return () => { supabase.removeChannel(ch); };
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

  if (!hotel) return <div className="min-h-screen flex items-center justify-center bg-amber-50 text-emerald-900 font-bold text-sm">🍽️ मेनू लोड होत आहे...</div>;
  if (!hotel.active_by_admin || !hotel.is_open) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-100">
        <div className="bg-white rounded-3xl p-8 text-center shadow-xl border border-red-200 max-w-sm w-full">
          <div className="text-5xl mb-3">🔒</div>
          <h2 className="font-extrabold text-xl text-gray-900">सेवा तात्पुरती बंद आहे</h2>
          <p className="text-xs text-gray-600 mt-1">कृपया हॉटेल काउंटरशी संपर्क साधा.</p>
        </div>
      </div>
    );
  }

  const t = I18N[lang];
  const dishTitle = (item: any) => (lang === "hi" && item.name_hi ? item.name_hi : lang === "en" && item.name_en ? item.name_en : item.name_mr);

  async function placeOrder() {
    const items: any[] = order?.items ? [...order.items] : [];
    Object.entries(cart).forEach(([key, qty]) => {
      if (qty <= 0) return;
      const [id, size] = key.split("_");
      const m = menu.find((x) => x.id === id);
      if (!m) return;
      const isHalf = size === "half" && m.half_price;
      const price = isHalf ? m.half_price : m.full_price;
      const name = `${dishTitle(m)} (${isHalf ? "Half" : "Full"})${parcelItems[id] ? " [📦 Parcel]" : ""}`;
      items.push({ id: key, name, price, qty });
    });
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const gst = hotel.settings?.gst ? Math.round(subtotal * 0.05) : 0;
    const total = subtotal + gst;

    if (order) {
      const { data } = await supabase.from("orders").update({ items, subtotal, gst, total, cooking_note: note }).eq("id", order.id).select().single();
      if (data) setOrder(data);
    } else {
      const { data } = await supabase.from("orders").insert({ hotel_id: hotelId, table_name: tableName, items, subtotal, gst, total, cooking_note: note }).select().single();
      if (data) setOrder(data);
    }
    await supabase.from("hotel_tables").update({ status: "ordered" }).eq("hotel_id", hotelId).eq("table_name", tableName);
    setCart({});
    setParcelItems({});
    setNote("");
    setGreenMsg(t.orderOk);
  }

  async function addWater(w: any) {
    if (!order) return;
    const items = [...order.items, { id: w.id, name: `💧 ${w.name}`, price: w.price, qty: 1 }];
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const gst = hotel.settings?.gst ? Math.round(subtotal * 0.05) : 0;
    const total = subtotal + gst;
    const { data } = await supabase.from("orders").update({ items, subtotal, gst, total }).eq("id", order.id).select().single();
    if (data) setOrder(data);
    ping(`${w.name} बिलात जोडली!`);
  }

  async function sendService(type: string) {
    await supabase.from("service_requests").insert({ hotel_id: hotelId, table_name: tableName, request_type: type });
    ping(`${type} विनंती पाठवली!`);
  }

  async function startOnlinePay() {
    if (!order) return;
    const payAmt = Math.ceil(order.total / (splitCount || 1));
    const upi = `upi://pay?pa=${encodeURIComponent(hotel.upi_id || "hotel@upi")}&pn=${encodeURIComponent(hotel.name)}&am=${payAmt}&cu=INR`;
    const qr = await QRCode.toDataURL(upi, { width: 160, margin: 1 });
    setPayQrUrl(qr);
    setOnlineTimer(60);
  }

  async function completePay(mode: "cash" | "online") {
    if (!order) return;
    setOnlineTimer(null);
    const { data } = await supabase.from("orders").update({ pay_mode: mode, pay_status: "paid", split_count: splitCount, status: "completed" }).eq("id", order.id).select().single();
    await supabase.from("hotel_tables").update({ status: "free" }).eq("hotel_id", hotelId).eq("table_name", tableName);
    if (data) setOrder(data);
    setGreenMsg(t.payOk);
  }

  const filtered = menu.filter((m) => (cat === "all" || m.category === cat) && dishTitle(m).toLowerCase().includes(search.toLowerCase()));
  const cartTotal = Object.entries(cart).reduce((s, [k, q]) => {
    const [id, sz] = k.split("_");
    const m = menu.find((x) => x.id === id);
    return s + (m ? ((sz === "half" && m.half_price) ? m.half_price : m.full_price) * q : 0);
  }, 0);

  return (
    <div className={`min-h-screen ${hotel.theme === "slate" ? "bg-slate-950" : "bg-gradient-to-b from-amber-50/60 via-white to-emerald-50/40"}`}>
      <div className="max-w-md mx-auto p-3 space-y-4 pb-28">
        {toast && <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg">{toast}</div>}

        {!langChosen && (
          <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-3 shadow-2xl">
              <img src={hotel.logo_url || "/logo.jpg"} alt={hotel.name} className="w-16 h-16 rounded-2xl mx-auto shadow" />
              <h2 className="font-extrabold text-xl text-gray-900">{hotel.name}</h2>
              <p className="text-xs text-gray-600">भाषा निवडा / भाषा चुनें / Choose Language</p>
              <button onClick={() => { setLang("mr"); setLangChosen(true); }} className="w-full py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm shadow">मराठी →</button>
              <button onClick={() => { setLang("hi"); setLangChosen(true); }} className="w-full py-3 rounded-xl bg-amber-100 text-amber-950 border border-amber-300 font-bold text-sm">हिंदी →</button>
              <button onClick={() => { setLang("en"); setLangChosen(true); }} className="w-full py-3 rounded-xl bg-indigo-50 text-indigo-950 border border-indigo-200 font-bold text-sm">English →</button>
            </div>
          </div>
        )}

        {greenMsg && (
          <div className="fixed inset-0 z-50 bg-emerald-600 text-white flex flex-col items-center justify-center p-6 text-center">
            <div className="text-7xl mb-4">✅</div>
            <h2 className="text-3xl font-extrabold">{greenMsg}</h2>
            <button onClick={() => setGreenMsg(null)} className="mt-8 bg-white text-emerald-800 font-extrabold px-8 py-3 rounded-2xl shadow-lg">पुढे जा</button>
          </div>
        )}

        {hotel.festival_theme === "christmas" && (
          <div className="bg-gradient-to-r from-red-700 via-rose-600 to-emerald-700 text-white text-xs font-extrabold text-center py-2 px-3 rounded-2xl shadow">🎄 Merry Christmas! आजचे खास सणाचे कॉम्बो पहा ✨</div>
        )}

        <div className={`bg-gradient-to-br ${THEME_GRADIENTS[hotel.theme] || THEME_GRADIENTS.emerald} text-white rounded-3xl p-4 shadow-lg space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <img src={hotel.logo_url || "/logo.jpg"} alt={hotel.name} className="w-12 h-12 rounded-2xl object-cover border-2 border-white/30 shadow" />
              <div className="min-w-0">
                <h1 className="font-extrabold text-lg truncate">{hotel.name}</h1>
                <p className="text-xs text-white/85">{t.scanSub}</p>
              </div>
            </div>
            <span className="bg-amber-400 text-slate-950 font-extrabold px-3 py-1.5 rounded-xl text-xs shadow flex-shrink-0">{tableName}</span>
          </div>
          {hotel.settings?.wifi && hotel.wifi_pass && (
            <div className="bg-white/15 rounded-xl px-3 py-2 flex items-center justify-between text-xs border border-white/20">
              <span>📶 {t.wifi} <strong className="font-mono">{hotel.wifi_pass}</strong></span>
              <button onClick={() => { navigator.clipboard?.writeText(hotel.wifi_pass); ping("WiFi पासवर्ड कॉपी झाला!"); }} className="bg-white text-slate-900 font-extrabold px-2.5 py-1 rounded-lg">Copy</button>
            </div>
          )}
        </div>

        {/* TOP SECTION AFTER ORDER: Water Bottle + Quick Service + Optional Ad */}
        {order && order.pay_status !== "paid" && (
          <div className="bg-white rounded-3xl p-4 border-2 border-sky-400 shadow-md space-y-3">
            <div className="bg-sky-50 border border-sky-200 p-3 rounded-2xl space-y-2">
              <p className="text-xs font-extrabold text-sky-900">{t.waterPrompt}</p>
              <div className="grid grid-cols-3 gap-1.5">
                {(hotel.water_options || []).map((w: any) => (
                  <button key={w.id} onClick={() => addWater(w)} className="bg-white border border-sky-300 rounded-xl py-2 text-xs font-extrabold text-sky-950 shadow-sm">
                    + {w.name}<br /><span className="text-sky-600">{w.price === 0 ? "Free" : `₹${w.price}`}</span>
                  </button>
                ))}
              </div>
            </div>

            {hotel.settings?.serviceBtns && (
              <div className="grid grid-cols-4 gap-1.5 text-[11px] font-bold">
                {[["💧 पाणी", "पाणी"], ["🧻 नॅपकिन", "नॅपकिन"], ["🥄 चमचा", "चमचा"], ["🧾 बिल", "बिल"]].map(([lbl, typ]) => (
                  <button key={typ} onClick={() => sendService(typ)} className="bg-amber-50 border border-amber-200 text-amber-950 py-2 rounded-xl">{lbl}</button>
                ))}
              </div>
            )}

            {hotel.promo_ad?.enabled && (
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-2xl p-3 text-xs font-bold text-amber-950">
                ✨ ऑफर: {hotel.promo_ad.text}
              </div>
            )}
          </div>
        )}

        {/* MIDDLE SECTION: MENU */}
        <div className="bg-white rounded-2xl p-3 border shadow-sm space-y-2.5">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchPh} className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs bg-gray-50 text-gray-900 font-medium" />
          <div className="flex gap-1.5 overflow-x-auto">
            {[["all", t.all, "bg-slate-900 text-white"], ["veg", t.veg, "bg-emerald-700 text-white"], ["nonveg", t.nonveg, "bg-rose-700 text-white"], ["cold", t.cold, "bg-sky-700 text-white"]].map(([k, lbl, activeCls]) => (
              <button key={k} onClick={() => setCat(k)} className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap ${cat === k ? activeCls : "bg-gray-100 text-gray-800"}`}>{lbl}</button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((item) => (
            <div key={item.id} className={`bg-white rounded-2xl p-3 border shadow-sm flex items-start gap-3 ${item.out_of_stock ? "opacity-60" : "border-gray-200"}`}>
              <img src={item.image_url || "/logo.jpg"} alt={dishTitle(item)} className="w-20 h-20 rounded-2xl object-cover border flex-shrink-0" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs">{item.category === "veg" ? "🟢" : item.category === "nonveg" ? "🔴" : "🥤"}</span>
                  {item.is_special && <span className="text-[10px] font-extrabold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">⭐ Special</span>}
                </div>
                <h4 className="font-extrabold text-base text-gray-900 truncate">{dishTitle(item)}</h4>
                <p className="text-sm font-extrabold text-emerald-700">
                  Full ₹{item.full_price} {item.half_price ? <span className="text-amber-700">| Half ₹{item.half_price}</span> : ""}
                </p>
                {!item.out_of_stock ? (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <button onClick={() => setCart({ ...cart, [`${item.id}_full`]: (cart[`${item.id}_full`] || 0) + 1 })} className="bg-emerald-50 text-emerald-900 border border-emerald-300 px-3.5 py-2 rounded-xl text-xs font-extrabold">
                      + Full ({cart[`${item.id}_full`] || 0})
                    </button>
                    {item.half_price && (
                      <button onClick={() => setCart({ ...cart, [`${item.id}_half`]: (cart[`${item.id}_half`] || 0) + 1 })} className="bg-amber-50 text-amber-900 border border-amber-300 px-3.5 py-2 rounded-xl text-xs font-extrabold">
                        + Half ({cart[`${item.id}_half`] || 0})
                      </button>
                    )}
                    <button onClick={() => setParcelItems({ ...parcelItems, [item.id]: !parcelItems[item.id] })} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border ${parcelItems[item.id] ? "bg-amber-400 text-slate-950 border-amber-500" : "bg-gray-50 text-gray-700"}`}>
                      📦 Parcel
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-red-600 font-extrabold">{t.outOfStock}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* BOTTOM SECTION: ACTIVE ORDER BILL + SPLIT + PAYMENT */}
        {order && order.pay_status !== "paid" && (
          <div className="bg-white rounded-3xl p-4 border-2 border-emerald-500 shadow-lg space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base text-gray-900">तुमची चालू ऑर्डर व बिल</h3>
              <span className="bg-emerald-100 text-emerald-800 font-extrabold text-sm px-3 py-1 rounded-xl">एकूण: ₹{order.total}</span>
            </div>

            <div className="bg-gray-50 rounded-xl p-2.5 border text-xs space-y-1 text-gray-800">
              {(order.items || []).map((it: any, idx: number) => (
                <div key={idx} className="flex justify-between"><span>{it.name} × {it.qty}</span><strong>₹{it.price * it.qty}</strong></div>
              ))}
              {order.gst > 0 && <div className="flex justify-between text-gray-600 border-t pt-1"><span>GST (5%)</span><span>₹{order.gst}</span></div>}
            </div>

            <div className="bg-gray-50 p-3 rounded-2xl border space-y-2">
              <p className="text-xs font-bold text-gray-800">{t.splitQ}</p>
              <div className="grid grid-cols-8 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <button key={n} onClick={() => setSplitCount(n)} className={`py-1.5 rounded-lg text-xs font-bold ${splitCount === n ? "bg-emerald-700 text-white" : "bg-white border text-gray-800"}`}>{n}</button>
                ))}
              </div>
              <p className="text-xs font-extrabold text-emerald-800">प्रत्येकाचा वाटा: ₹{Math.ceil(order.total / splitCount)}</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => completePay("cash")} className="bg-amber-500 text-white font-extrabold py-2.5 rounded-xl text-xs shadow">💵 Cash (रोख)</button>
              <button onClick={startOnlinePay} className="bg-emerald-700 text-white font-extrabold py-2.5 rounded-xl text-xs shadow">📱 Online (UPI / QR)</button>
            </div>

            {onlineTimer !== null && (
              <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-3 text-center space-y-2">
                <p className="text-xs font-bold text-amber-950">{t.oneMin}</p>
                <div className="bg-white rounded-xl p-2 border border-amber-200 flex justify-around text-xs">
                  <div><span className="text-gray-500 block">एकूण बिल</span><strong className="text-gray-900 text-sm">₹{order.total}</strong></div>
                  <div className="border-l pl-3"><span className="text-gray-500 block">वाटा ({splitCount} जण)</span><strong className="text-emerald-700 text-sm">₹{Math.ceil(order.total / splitCount)}</strong></div>
                </div>
                <p className="text-xl font-extrabold text-red-600 font-mono">00:{String(onlineTimer).padStart(2, "0")}</p>
                {payQrUrl && <img src={payQrUrl} alt="UPI QR" className="w-32 h-32 mx-auto rounded-xl border bg-white p-1" />}
                <div className="flex flex-col gap-1.5">
                  {hotel.settings?.upiLink && (
                    <a href={`upi://pay?pa=${encodeURIComponent(hotel.upi_id || "hotel@upi")}&pn=${encodeURIComponent(hotel.name)}&am=${Math.ceil(order.total / (splitCount || 1))}&cu=INR`} className="bg-indigo-600 text-white font-bold py-2 rounded-xl text-xs">📲 GPay / PhonePe ने पेमेंट करा</a>
                  )}
                  {payQrUrl && (
                    <a href={payQrUrl} download={`${hotel.id}_pay_qr.png`} className="bg-white border border-gray-300 text-gray-900 font-bold py-2 rounded-xl text-xs">⬇️ QR सेव्ह करा</a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {order && order.pay_status === "paid" && (
          <div className="bg-white rounded-3xl p-4 border-2 border-emerald-400 shadow text-center space-y-3">
            <h3 className="font-extrabold text-lg text-emerald-800">🎉 पेमेंट पूर्ण! (₹{order.total})</h3>
            <p className="text-xs font-bold text-gray-800 text-left">📲 बिलासाठी तुमचा WhatsApp नंबर द्या:</p>
            <div className="flex gap-2">
              <input value={waNumber} onChange={(e) => setWaNumber(e.target.value)} placeholder="WhatsApp नंबर टाका" className="flex-1 border rounded-xl px-3 py-2 text-xs text-gray-900" />
              <button onClick={() => { supabase.from("orders").update({ whatsapp_number: waNumber }).eq("id", order.id); ping("नंबर सेव्ह झाला!"); }} className="bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs">पाठवा</button>
            </div>
            <div className="flex gap-2">
              <button onClick={() => window.print()} className="flex-1 bg-slate-900 text-white font-bold py-2.5 rounded-xl text-xs">📄 Bill PDF</button>
              {hotel.settings?.review && hotel.google_review_url && (
                <a href={hotel.google_review_url} target="_blank" rel="noreferrer" className="flex-1 bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs">⭐ Google Review</a>
              )}
            </div>
          </div>
        )}

        {cartTotal > 0 && (
          <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-2xl p-3.5 shadow-2xl border border-emerald-700 space-y-2">
            {hotel.settings?.cookingNote && (
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="📝 स्पेशल सूचना (उदा. कमी तिखट)" className="w-full bg-white text-gray-900 text-xs px-3 py-2 rounded-xl font-medium" />
            )}
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-[11px] text-emerald-200">एकूण रक्कम</p><p className="text-lg font-extrabold">₹{cartTotal}</p></div>
              <button onClick={placeOrder} className="bg-amber-400 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl text-sm shadow">{t.bookOrder}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
