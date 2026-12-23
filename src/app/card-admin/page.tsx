"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { supabase } from "@/lib/supabase";

const EMOJIS = ["☕", "🍽️", "💇‍♂️", "🛍️", "🍕", "🧁", "🏥", "✨", "🏋️", "📱"];

function getTrialDaysLeft(card: any): number | null {
  const s = card?.settings || {};
  if (card?.plan === "pro" || card?.plan === "basic") return null;
  const end = s.trialEndsAt ? new Date(s.trialEndsAt).getTime() : 0;
  if (!end) return 30;
  return Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24));
}

export default function CardAdminApp() {
  const [cardCodeInput, setCardCodeInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [cardRow, setCardRow] = useState<any>(null);
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);

  // Editable fields
  const [shopName, setShopName] = useState("");
  const [tagline, setTagline] = useState("");
  const [emoji, setEmoji] = useState("☕");
  const [reviewUrl, setReviewUrl] = useState("");
  const [instagram, setInstagram] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [upiId, setUpiId] = useState("");
  const [youtube, setYoutube] = useState("");
  const [facebook, setFacebook] = useState("");
  const [newPin, setNewPin] = useState("");

  function showMsg(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }

  function hydrate(row: any) {
    const s = row.settings || {};
    setCardRow(row);
    setShopName(s.claimed ? String(row.name || "") : "");
    setTagline(String(s.tagline || ""));
    setEmoji(String(s.emoji || "☕"));
    setReviewUrl(String(s.reviewUrl || ""));
    setInstagram(String(s.instagram || ""));
    setWhatsapp(String(s.whatsapp || ""));
    setUpiId(String(s.upiId || ""));
    setYoutube(String(s.youtube || ""));
    setFacebook(String(s.facebook || ""));
    setNewPin(s.claimed ? String(row.pin || "") : "");
  }

  // Restore saved session on this phone
  useEffect(() => {
    try {
      const savedCode = localStorage.getItem("tp_card_admin_code");
      const savedPin = localStorage.getItem("tp_card_admin_pin");
      if (savedCode) {
        setCardCodeInput(savedCode);
        if (savedPin) {
          (async () => {
            const { data } = await supabase
              .from("hotels")
              .select("*")
              .eq("id", `card-${savedCode}`)
              .maybeSingle();
            if (
              data &&
              data.settings?.portalType === "social_card" &&
              (!data.settings?.claimed || String(data.pin) === savedPin)
            ) {
              hydrate(data);
            }
          })();
        }
      }
    } catch {}
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const code = cardCodeInput.trim().toUpperCase();
    if (!code) {
      showMsg("कार्ड कोड टाका (उदा. TP-101)");
      return;
    }
    setAuthLoading(true);
    const { data, error } = await supabase
      .from("hotels")
      .select("*")
      .eq("id", `card-${code}`)
      .maybeSingle();
    setAuthLoading(false);

    if (error || !data || data.settings?.portalType !== "social_card") {
      showMsg("हा कार्ड कोड सापडला नाही ❌");
      return;
    }

    const isClaimed = !!data.settings?.claimed;
    if (isClaimed && pinInput.trim() !== String(data.pin || "")) {
      showMsg("चुकीचा 4-अंकी PIN ❌");
      return;
    }

    hydrate(data);
    try {
      localStorage.setItem("tp_card_admin_code", code);
      if (isClaimed) localStorage.setItem("tp_card_admin_pin", pinInput.trim());
    } catch {}
  }

  function logout() {
    setCardRow(null);
    setPinInput("");
    try {
      localStorage.removeItem("tp_card_admin_code");
      localStorage.removeItem("tp_card_admin_pin");
    } catch {}
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!cardRow) return;
    if (!shopName.trim()) {
      showMsg("दुकानाचं नाव आवश्यक आहे");
      return;
    }
    const cleanPin = newPin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      showMsg("4-अंकी PIN टाका (उदा. 1234)");
      return;
    }
    const code = String(cardRow.settings?.cardCode || cardRow.id.replace(/^card-/, "")).toUpperCase();
    const wasClaimed = !!cardRow.settings?.claimed;
    const trialEndsAt =
      cardRow.settings?.trialEndsAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    setSaving(true);
    const nextSettings = {
      ...(cardRow.settings || {}),
      portalType: "social_card",
      cardCode: code,
      claimed: true,
      claimedAt: cardRow.settings?.claimedAt || new Date().toISOString(),
      trialEndsAt,
      tagline: tagline.trim(),
      emoji: emoji || "☕",
      reviewUrl: reviewUrl.trim(),
      instagram: instagram.trim(),
      whatsapp: whatsapp.trim(),
      upiId: upiId.trim(),
      youtube: youtube.trim(),
      facebook: facebook.trim(),
      scans: Number(cardRow.settings?.scans || 0),
    };

    const planToSave = wasClaimed ? cardRow.plan : cardRow.plan || "trial";
    const { error } = await supabase
      .from("hotels")
      .update({
        name: shopName.trim(),
        pin: cleanPin,
        plan: planToSave,
        settings: nextSettings,
      })
      .eq("id", cardRow.id);

    setSaving(false);
    if (error) {
      showMsg("सेव्ह करताना त्रुटी आली ❌");
      return;
    }
    const updated = { ...cardRow, name: shopName.trim(), pin: cleanPin, plan: planToSave, settings: nextSettings };
    setCardRow(updated);
    try {
      localStorage.setItem("tp_card_admin_code", code);
      localStorage.setItem("tp_card_admin_pin", cleanPin);
    } catch {}
    showMsg(wasClaimed ? "बदल सेव्ह झाले ✅" : "कार्ड सुरू झालं! 1 महिना फ्री ट्रायल अ‍ॅक्टिव्ह 🎉");
  }

  async function downloadStandee() {
    if (!cardRow) return;
    const code = String(cardRow.settings?.cardCode || cardRow.id.replace(/^card-/, "")).toUpperCase();
    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "https://tablepe-app.vercel.app";
    const url = `${origin}/c/${code}`;

    const qrDataUrl = await QRCode.toDataURL(url, {
      width: 560,
      margin: 2,
      color: { dark: "#09090b", light: "#ffffff" },
    });

    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Yellow & Black Standee
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, 900, 1200);

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, 852, 1152);

    ctx.fillStyle = "#facc15";
    ctx.fillRect(32, 32, 836, 228);

    ctx.textAlign = "center";
    ctx.fillStyle = "#09090b";
    ctx.font = "900 28px sans-serif";
    ctx.fillText("ALL-IN-ONE SOCIAL CARD", 450, 96);
    ctx.font = "900 46px sans-serif";
    ctx.fillText("SCAN & CONNECT", 450, 158);
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("WITH US INSTANTLY!", 450, 212);

    const pills = [
      { label: "Google", bg: "#facc15", fg: "#09090b" },
      { label: "Instagram", bg: "#e11d48", fg: "#ffffff" },
      { label: "WhatsApp", bg: "#16a34a", fg: "#ffffff" },
      { label: "UPI Pay", bg: "#2563eb", fg: "#ffffff" },
    ];
    pills.forEach((p, i) => {
      const px = 85 + i * 190;
      ctx.fillStyle = p.bg;
      ctx.beginPath();
      ctx.roundRect(px, 296, 160, 56, 28);
      ctx.fill();
      ctx.fillStyle = p.fg;
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(p.label, px + 80, 333);
    });

    // White QR plate for ultra-fast scanning
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(140, 392, 620, 620, 38);
    ctx.fill();

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 170, 422, 560, 560);
      ctx.fillStyle = "#facc15";
      ctx.font = "900 34px sans-serif";
      ctx.fillText("SCAN WITH PHONE CAMERA", 450, 1076);

      ctx.fillStyle = "#a1a1aa";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(`Powered by TablePe  •  ${code}`, 450, 1130);

      const a = document.createElement("a");
      a.download = `TablePe_SocialCard_${code}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      showMsg(`${code} Yellow & Black QR स्टँडी डाउनलोड झालं! 📥`);
    };
    img.src = qrDataUrl;
  }

  const trialDaysLeft = useMemo(() => (cardRow ? getTrialDaysLeft(cardRow) : null), [cardRow]);
  const isAdminPaused = cardRow?.active_by_admin === false;
  const isTrialExpired = trialDaysLeft !== null && trialDaysLeft <= 0;
  const activeCode = cardRow ? String(cardRow.settings?.cardCode || cardRow.id.replace(/^card-/, "")).toUpperCase() : "";
  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://tablepe-app.vercel.app";

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col items-center px-4 py-6">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 border border-yellow-400 text-yellow-300 text-xs font-black px-4 py-2.5 rounded-2xl shadow-2xl whitespace-nowrap">
          {toast}
        </div>
      )}

      <div className="w-full max-w-md space-y-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-yellow-400 text-zinc-950 flex items-center justify-center font-black text-base shadow-[0_6px_20px_-4px_rgba(250,204,21,0.55)]">
              TP
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight leading-none">TablePe Social Card</h1>
              <p className="text-[10px] font-bold text-yellow-400/90 mt-0.5">दुकानदार कंट्रोल अ‍ॅप (Admin)</p>
            </div>
          </div>
          {cardRow && (
            <button
              type="button"
              onClick={logout}
              className="text-[11px] font-black px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:border-yellow-400/50"
            >
              बाहेर पडा
            </button>
          )}
        </div>

        {/* ==================== LOGIN SCREEN ==================== */}
        {!cardRow && (
          <form
            onSubmit={handleLogin}
            className="bg-zinc-950 border border-yellow-400/30 rounded-[28px] p-5 space-y-4 shadow-[0_24px_60px_-20px_rgba(250,204,21,0.18)]"
          >
            <div className="space-y-1">
              <span className="inline-block text-[10px] font-black uppercase tracking-widest bg-yellow-400 text-zinc-950 px-2.5 py-1 rounded-full">
                🎁 1 महिना मोफत ट्रायल
              </span>
              <h2 className="text-xl font-black tracking-tight pt-1">तुमच्या कार्डावर लॉगिन करा</h2>
              <p className="text-xs text-zinc-400">
                नवीन कार्ड असल्यास फक्त कोड टाका (PIN रिकामा ठेवा) — थेट सेटअप सुरू होईल!
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">कार्ड कोड *</label>
                <input
                  value={cardCodeInput}
                  onChange={(e) => setCardCodeInput(e.target.value.toUpperCase())}
                  placeholder="उदा. TP-101"
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-4 py-3 text-sm font-mono font-black text-yellow-300 placeholder:text-zinc-600 outline-none uppercase"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">4-अंकी Admin PIN (जुन्या कार्डासाठी)</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="••••"
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-4 py-3 text-center tracking-[0.5em] text-lg font-black text-white placeholder:text-zinc-600 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 text-sm font-black shadow-[0_10px_25px_-8px_rgba(250,204,21,0.6)] active:scale-95 transition disabled:opacity-60"
            >
              {authLoading ? "तपासत आहे..." : "पुढे जा →"}
            </button>
          </form>
        )}

        {/* ==================== ADMIN DASHBOARD & EDITOR ==================== */}
        {cardRow && (
          <div className="space-y-4">
            {/* Status / Trial Banner */}
            <div className="bg-zinc-950 border border-yellow-400/35 rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-black text-yellow-400">{activeCode}</span>
                  <h2 className="text-lg font-black text-white leading-tight">
                    {cardRow.settings?.claimed ? `${cardRow.settings?.emoji || "☕"} ${cardRow.name}` : "नवीन कार्ड सेटअप"}
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-yellow-400">{Number(cardRow.settings?.scans || 0)}</div>
                  <div className="text-[10px] font-bold text-zinc-400">एकूण स्कॅन</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {isAdminPaused ? (
                  <span className="text-[11px] font-black px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    ⛔ Admin ने बंद ठेवलं आहे
                  </span>
                ) : isTrialExpired ? (
                  <span className="text-[11px] font-black px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    ⏰ फ्री ट्रायल संपला — रिन्यू करा
                  </span>
                ) : trialDaysLeft !== null ? (
                  <span className="text-[11px] font-black px-3 py-1 rounded-full bg-yellow-400 text-zinc-950">
                    🎁 1M फ्री ट्रायल • {trialDaysLeft} दिवस बाकी
                  </span>
                ) : (
                  <span className="text-[11px] font-black px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    ✅ {String(cardRow.plan || "PRO").toUpperCase()} अ‍ॅक्टिव्ह
                  </span>
                )}
              </div>

              {cardRow.settings?.claimed && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <a
                    href={`/c/${activeCode}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 rounded-xl bg-yellow-400 text-zinc-950 text-[11px] font-black text-center"
                  >
                    👁️ कार्ड पहा
                  </a>
                  <button
                    type="button"
                    onClick={downloadStandee}
                    className="py-2 rounded-xl bg-zinc-900 border border-yellow-400/40 text-yellow-300 text-[11px] font-black"
                  >
                    📥 QR स्टँडी
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(`${origin}/c/${activeCode}`);
                        showMsg("लिंक कॉपी झाली ✅");
                      } catch {}
                    }}
                    className="py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-[11px] font-black"
                  >
                    🔗 कॉपी
                  </button>
                </div>
              )}
            </div>

            {/* Editor Form */}
            <form
              onSubmit={handleSave}
              className="bg-zinc-950 border border-zinc-800 rounded-[28px] p-5 space-y-3"
            >
              <h3 className="text-sm font-black text-yellow-400">
                {cardRow.settings?.claimed ? "कार्ड माहिती अपडेट करा" : "पहिल्यांदा कार्ड सुरू करा 🎉"}
              </h3>

              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">दुकानाचं / कॅफेचं नाव *</label>
                <input
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="उदा. श्रीराम टी हाऊस"
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-3.5 py-2.5 text-sm text-white outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">लहान ओळ / पत्ता (ऐच्छिक)</label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="उदा. कल्याण पूर्व"
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1.5">आयकॉन निवडा</label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmoji(em)}
                      className={`w-9 h-9 rounded-xl text-base border transition ${
                        emoji === em
                          ? "bg-yellow-400 text-zinc-950 border-yellow-300"
                          : "bg-zinc-900 border-zinc-800"
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-yellow-400 block mb-1">⭐ Google Review लिंक</label>
                <input
                  value={reviewUrl}
                  onChange={(e) => setReviewUrl(e.target.value)}
                  placeholder="https://g.page/r/.../review"
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">📸 Instagram (@id किंवा लिंक)</label>
                  <input
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="@yourshop"
                    className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">💬 WhatsApp नंबर</label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="9876543210"
                    className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-300 block mb-1">₹ UPI ID (GPay / PhonePe / Paytm)</label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="shopname@okaxis"
                  className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">▶️ YouTube (ऐच्छिक)</label>
                  <input
                    value={youtube}
                    onChange={(e) => setYoutube(e.target.value)}
                    placeholder="https://youtube.com/@..."
                    className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-zinc-300 block mb-1">📘 Facebook (ऐच्छिक)</label>
                  <input
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    placeholder="https://facebook.com/..."
                    className="w-full bg-zinc-900 border border-zinc-700 focus:border-yellow-400 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-2xl p-3 space-y-1">
                <label className="text-[11px] font-black text-yellow-400 block">🔐 4-अंकी Admin PIN *</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="1234"
                  className="w-full bg-zinc-950 border border-yellow-400/40 rounded-xl px-3.5 py-2 text-center tracking-[0.5em] text-base font-black text-yellow-300 outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 text-sm font-black shadow-lg active:scale-95 transition disabled:opacity-60"
              >
                {saving ? "सेव्ह होत आहे..." : cardRow.settings?.claimed ? "💾 बदल सेव्ह करा" : "✅ कार्ड अ‍ॅक्टिव्ह करा"}
              </button>
            </form>
          </div>
        )}

        <p className="text-center text-[10px] font-bold text-zinc-600 pb-4">
          Powered by <span className="text-yellow-400">TablePe</span>
        </p>
      </div>
    </div>
  );
}
