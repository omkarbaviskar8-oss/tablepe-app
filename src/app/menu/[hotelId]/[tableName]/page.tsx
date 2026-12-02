"use client";

import { useEffect, useState } from "react";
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
  const [waNumber, setWaNumber] = useState("");

  useEffect(() => {
    async function load() {
      const { data: h } = await supabase.from("hotels").select("*").eq("id", hotelId).single();
      if (h) setHotel(h);
      const { data: m } = await supabase.from("menu_items").select("*").eq("hotel_id", hotelId);
      if (m) setMenu(m);
      await supabase.from("hotel_tables").upsert({ hotel_id: hotelId, table_name: tableName, status: "occupied" }, { onConflict: "hotel_id,table_name" });
      const { data: ord } = await supabase
        .from("orders")
        .select("*")
        .eq("hotel_id", hotelId)
        .eq("table_name", tableName)
        .neq("pay_status", "paid")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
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

    return () => {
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

  if (!hotel) return <div className="p-8 text-center text-sm text-gray-500">Loading Order Menu...</div>;
  if (!hotel.active_by_admin || !hotel.is_open) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl p-8 text-center shadow border max-w-sm w-full">
          <div className="text-4xl mb-2">🔒</div>
          <h2 className="font-bold text-lg">सेवा तात्पुरती बंद आहे</h2>
          <p className="text-xs text-gray-500 mt-1">कृपया हॉटेल काउंटरशी संपर्क साधा.</p>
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
      const name = `${dishTitle(m)} (${isHalf ? "Half" : "Full"})${parcelItems[id] ? " [Parcel]" : ""}`;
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

  return (
    <div className="max-w-md mx-auto p-3 space-y-4 pb-28">
      {!langChosen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center space-y-3">
            <h2 className="font-bold text-lg">{hotel.name}</h2>
            <p className="text-xs text-gray-500">भाषा निवडा / भाषा चुनें / Language</p>
            {(["mr", "hi", "en"] as Lang[]).map((l) => (
              <button key={l} onClick={() => { setLang(l); setLangChosen(true); }} className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm">
                {l === "mr" ? "मराठी" : l === "hi" ? "हिंदी" : "English"}
              </button>
            ))}
          </div>
        </div>
      )}

      {greenMsg && (
        <div className="fixed inset-0 z-50 bg-emerald-600 text-white flex flex-col items-center justify-center p-6 text-center">
          <div className="text-6xl mb-3">✅</div>
          <h2 className="text-2xl font-extrabold">{greenMsg}</h2>
          <button onClick={() => setGreenMsg(null)} className="mt-6 bg-white text-emerald-800 font-bold px-6 py-2.5 rounded-xl">पुढे जा</button>
        </div>
      )}

      {hotel.festival_theme === "christmas" && (
        <div className="bg-red-700 text-white text-xs font-bold text-center py-2 px-3 rounded-xl">🎄 Merry Christmas! आजचे खास सणाचे कॉम्बो पहा ✨</div>
      )}

      <div className={`bg-gradient-to-br ${THEME_GRADIENTS[hotel.theme] || THEME_GRADIENTS.emerald} text-white rounded-2xl p-4 shadow`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={hotel.logo_url || "/logo.jpg"} alt={hotel.name} className="w-10 h-10 rounded-xl object-cover" />
            <div>
              <h1 className="font-extrabold text-base">{hotel.name}</h1>
              <p className="text-[11px] text-white/80">{t.scanSub}</p>
            </div>
          </div>
          <span className="bg-amber-400 text-slate-950 font-extrabold px-3 py-1 rounded-xl text-xs">{tableName}</span>
        </div>
      </div>

      {order && order.pay_status !== "paid" && (
        <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 space-y-3">
          <h3 className="font-bold text-sm">तुमची चालू ऑर्डर (₹{order.total})</h3>
          <div className="bg-sky-50 p-2.5 rounded-xl space-y-1.5">
            <p className="text-xs font-bold text-sky-900">{t.waterPrompt}</p>
            <div className="grid grid-cols-3 gap-1.5">
              {(hotel.water_options || []).map((w: any) => (
                <button key={w.id} onClick={() => addWater(w)} className="bg-white border border-sky-300 rounded-lg py-1 text-[11px] font-bold">
                  + {w.name} (₹{w.price})
                </button>
              ))}
            </div>
          </div>

          {hotel.promo_ad?.enabled && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 text-xs">
              <span className="font-bold text-amber-800">✨ ऑफर:</span> {hotel.promo_ad.text}
            </div>
          )}

          <div>
            <p className="text-xs font-bold mb-1">{t.splitQ}</p>
            <div className="grid grid-cols-8 gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button key={n} onClick={() => setSplitCount(n)} className={`py-1 rounded text-xs font-bold ${splitCount === n ? "bg-emerald-700 text-white" : "bg-gray-100"}`}>{n}</button>
              ))}
            </div>
            <p className="text-xs font-bold text-emerald-800 mt-1.5">प्रत्येकी वाटा: ₹{Math.ceil(order.total / splitCount)}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => completePay("cash")} className="bg-amber-500 text-white font-bold py-2 rounded-xl text-xs">💵 Cash</button>
            <button onClick={() => setOnlineTimer(60)} className="bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs">📱 Online (1m)</button>
          </div>

          {onlineTimer !== null && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-center space-y-2">
              <p className="text-xs font-bold text-amber-900">{t.oneMin}</p>
              <p className="text-lg font-extrabold text-red-600 font-mono">00:{String(onlineTimer).padStart(2, "0")}</p>
            </div>
          )}
        </div>
      )}

      {order && order.pay_status === "paid" && (
        <div className="bg-white rounded-2xl p-4 border border-emerald-300 text-center space-y-2">
          <h3 className="font-bold">🎉 पेमेंट पूर्ण! (₹{order.total})</h3>
          <div className="flex gap-2">
            <input value={waNumber} onChange={(e) => setWaNumber(e.target.value)} placeholder="WhatsApp नंबर" className="flex-1 border rounded-xl px-3 py-2 text-xs" />
            <button onClick={() => supabase.from("orders").update({ whatsapp_number: waNumber }).eq("id", order.id)} className="bg-emerald-700 text-white font-bold px-3 py-2 rounded-xl text-xs">Save</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl p-3 border space-y-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.searchPh} className="w-full border rounded-xl px-3 py-2 text-xs bg-gray-50" />
        <div className="flex gap-1.5 overflow-x-auto">
          {[["all", t.all], ["veg", t.veg], ["nonveg", t.nonveg], ["cold", t.cold]].map(([k, lbl]) => (
            <button key={k} onClick={() => setCat(k)} className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap ${cat === k ? "bg-emerald-700 text-white" : "bg-gray-100"}`}>{lbl}</button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.map((item) => (
          <div key={item.id} className="bg-white rounded-2xl p-3 border flex items-start gap-3">
            <img src={item.image_url || "/logo.jpg"} alt={dishTitle(item)} className="w-16 h-16 rounded-xl object-cover" />
            <div className="flex-1 min-w-0 space-y-1">
              <h4 className="font-bold text-sm truncate">{dishTitle(item)}</h4>
              <p className="text-xs font-extrabold text-emerald-700">Full ₹{item.full_price} {item.half_price ? `| Half ₹${item.half_price}` : ""}</p>
              {!item.out_of_stock ? (
                <div className="flex flex-wrap gap-1.5">
                  <button onClick={() => setCart({ ...cart, [`${item.id}_full`]: (cart[`${item.id}_full`] || 0) + 1 })} className="bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-lg text-[11px] font-bold">
                    + Full ({cart[`${item.id}_full`] || 0})
                  </button>
                  {item.half_price && (
                    <button onClick={() => setCart({ ...cart, [`${item.id}_half`]: (cart[`${item.id}_half`] || 0) + 1 })} className="bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-lg text-[11px] font-bold">
                      + Half ({cart[`${item.id}_half`] || 0})
                    </button>
                  )}
                  <button onClick={() => setParcelItems({ ...parcelItems, [item.id]: !parcelItems[item.id] })} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${parcelItems[item.id] ? "bg-amber-400 text-slate-950" : "bg-gray-50"}`}>
                    📦 Parcel
                  </button>
                </div>
              ) : (
                <span className="text-xs text-red-600 font-bold">{t.outOfStock}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {Object.values(cart).some((q) => q > 0) && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md bg-emerald-900 text-white rounded-2xl p-3 shadow-xl space-y-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="📝 कुकिंग नोट..." className="w-full bg-emerald-950 text-xs px-3 py-1.5 rounded-lg" />
          <button onClick={placeOrder} className="w-full bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl text-sm">{t.bookOrder}</button>
        </div>
      )}
    </div>
  );
}
