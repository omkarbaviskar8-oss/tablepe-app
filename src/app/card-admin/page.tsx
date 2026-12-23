"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { supabase } from "@/lib/supabase";
import { BUSINESS_CATEGORIES, ReviewLang, ReviewTone } from "@/lib/smartReview";

function getTrialDaysLeft(card: any): number | null {
  const cp = card?.settings?.cardPlan || "trial";
  if (cp === "pro" || cp === "basic") return null;
  const end = card?.settings?.trialEndsAt ? new Date(card.settings.trialEndsAt).getTime() : 0;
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

  const [shopName, setShopName] = useState("");
  const [businessCategory, setBusinessCategory] = useState("cafe");
  const [specialty, setSpecialty] = useState("");
  const [area, setArea] = useState("");
  const [defaultLang, setDefaultLang] = useState<ReviewLang>("mr");
  const [reviewTone, setReviewTone] = useState<ReviewTone>("natural");
  const [tagline, setTagline] = useState("");
  const [reviewUrl, setReviewUrl] = useState("");
  const [instagram, setInstagram] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [youtube, setYoutube] = useState("");
  const [facebook, setFacebook] = useState("");
  const [newPin, setNewPin] = useState("");

  function showMsg(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  }

  function hydrate(row: any) {
    const s = row.settings || {};
    setCardRow(row);
    setShopName(s.claimed ? String(row.name || "") : "");
    setBusinessCategory(String(s.businessCategory || "cafe"));
    setSpecialty(String(s.specialty || ""));
    setArea(String(s.area || ""));
    setDefaultLang((s.defaultLang as ReviewLang) || "mr");
    setReviewTone((s.reviewTone as ReviewTone) || "natural");
    setTagline(String(s.tagline || ""));
    setReviewUrl(String(s.reviewUrl || ""));
    setInstagram(String(s.instagram || ""));
    setWhatsapp(String(s.whatsapp || ""));
    setYoutube(String(s.youtube || ""));
    setFacebook(String(s.facebook || ""));
    setNewPin(s.claimed ? String(s.cardPin || row.pin || "") : "");
  }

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
              (!data.settings?.claimed || String(data.settings?.cardPin || data.pin) === savedPin)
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
      showMsg("Enter card code (e.g. TP-101)");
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
      showMsg("Card code not found");
      return;
    }

    const isClaimed = !!data.settings?.claimed;
    const expectedActivation = String(data.settings?.activationCode || "").trim();
    if (!isClaimed && expectedActivation && pinInput.trim() !== expectedActivation) {
      showMsg("Enter the 4-digit Setup Code from TablePe");
      return;
    }
    if (isClaimed && pinInput.trim() !== String(data.settings?.cardPin || data.pin || "")) {
      showMsg("Incorrect 4-digit PIN");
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
      showMsg("Business name is required");
      return;
    }
    const cleanPin = newPin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      showMsg("Enter a valid 4-digit PIN");
      return;
    }
    const code = String(cardRow.settings?.cardCode || cardRow.id.replace(/^card-/, "")).toUpperCase();
    const wasClaimed = !!cardRow.settings?.claimed;
    const trialEndsAt =
      cardRow.settings?.trialEndsAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    setSaving(true);
    const cardPlanToSave = wasClaimed ? (cardRow.settings?.cardPlan || "trial") : "trial";
    const nextSettings = {
      ...(cardRow.settings || {}),
      portalType: "social_card",
      cardPlan: cardPlanToSave,
      cardPin: cleanPin,
      cardCode: code,
      claimed: true,
      claimedAt: cardRow.settings?.claimedAt || new Date().toISOString(),
      trialEndsAt,
      businessCategory,
      specialty: specialty.trim(),
      area: area.trim(),
      defaultLang,
      reviewTone,
      tagline: tagline.trim(),
      reviewUrl: reviewUrl.trim(),
      instagram: instagram.trim(),
      whatsapp: whatsapp.trim(),
      youtube: youtube.trim(),
      facebook: facebook.trim(),
      scans: Number(cardRow.settings?.scans || 0),
    };

    const { error } = await supabase
      .from("hotels")
      .update({
        name: shopName.trim(),
        settings: nextSettings,
      })
      .eq("id", cardRow.id);

    setSaving(false);
    if (error) {
      showMsg(`Error: ${error?.message || "Save failed"}`);
      return;
    }
    setCardRow({ ...cardRow, name: shopName.trim(), settings: nextSettings });
    try {
      localStorage.setItem("tp_card_admin_code", code);
      localStorage.setItem("tp_card_admin_pin", cleanPin);
    } catch {}
    showMsg(wasClaimed ? "Changes saved" : "Card activated — 1-month trial started");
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
    canvas.width = 1000;
    canvas.height = 1000;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bg = ctx.createLinearGradient(0, 0, 1000, 1000);
    bg.addColorStop(0, "#09090b");
    bg.addColorStop(0.55, "#111113");
    bg.addColorStop(1, "#050506");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1000, 1000);

    const glow = ctx.createRadialGradient(500, 140, 20, 500, 140, 420);
    glow.addColorStop(0, "rgba(250, 204, 21, 0.22)");
    glow.addColorStop(1, "rgba(250, 204, 21, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1000, 420);

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(28, 28, 944, 944, 48);
    ctx.stroke();

    ctx.strokeStyle = "rgba(250, 204, 21, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(48, 48, 904, 904, 36);
    ctx.stroke();

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 8;
    const b = 36, len = 46;
    ctx.beginPath(); ctx.moveTo(b, b + len); ctx.lineTo(b, b); ctx.lineTo(b + len, b); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1000 - b - len, b); ctx.lineTo(1000 - b, b); ctx.lineTo(1000 - b, b + len); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b, 1000 - b - len); ctx.lineTo(b, 1000 - b); ctx.lineTo(b + len, 1000 - b); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1000 - b - len, 1000 - b); ctx.lineTo(1000 - b, 1000 - b); ctx.lineTo(1000 - b, 1000 - b - len); ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#facc15";
    ctx.font = "900 30px sans-serif";
    ctx.fillText("CONNECT WITH US ON", 500, 128);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 96px sans-serif";
    ctx.fillText("SOCIALS!", 500, 226);

    const beam = ctx.createLinearGradient(160, 0, 840, 0);
    beam.addColorStop(0, "rgba(250,204,21,0)");
    beam.addColorStop(0.5, "#facc15");
    beam.addColorStop(1, "rgba(250,204,21,0)");
    ctx.fillStyle = beam;
    ctx.fillRect(160, 256, 680, 5);

    const pills = [
      { label: "Instagram", bg: "#e11d48", fg: "#ffffff" },
      { label: "Google", bg: "#facc15", fg: "#09090b" },
      { label: "WhatsApp", bg: "#16a34a", fg: "#ffffff" },
      { label: "YouTube", bg: "#dc2626", fg: "#ffffff" },
    ];
    pills.forEach((p, i) => {
      const px = 98 + i * 206;
      ctx.fillStyle = p.bg;
      ctx.beginPath();
      ctx.roundRect(px, 294, 186, 64, 32);
      ctx.fill();
      ctx.fillStyle = p.fg;
      ctx.font = "900 26px sans-serif";
      ctx.fillText(p.label, px + 93, 336);
    });

    ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(410, 420); ctx.lineTo(410, 845); ctx.stroke();

    ctx.fillStyle = "#09090b";
    ctx.beginPath(); ctx.arc(410, 632, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#facc15"; ctx.font = "900 22px sans-serif"; ctx.fillText("→", 410, 640);

    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 8;
    const sx = 235, sy = 540, sr = 62, sl = 24;
    ctx.beginPath(); ctx.moveTo(sx-sr, sy-sr+sl); ctx.lineTo(sx-sr, sy-sr); ctx.lineTo(sx-sr+sl, sy-sr); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx+sr-sl, sy-sr); ctx.lineTo(sx+sr, sy-sr); ctx.lineTo(sx+sr, sy-sr+sl); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx-sr, sy+sr-sl); ctx.lineTo(sx-sr, sy+sr); ctx.lineTo(sx-sr+sl, sy+sr); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx+sr-sl, sy+sr); ctx.lineTo(sx+sr, sy+sr); ctx.lineTo(sx+sr, sy+sr-sl); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.roundRect(sx-32, sy-22, 64, 44, 10); ctx.fill();
    ctx.fillStyle = "#09090b";
    ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "#facc15"; ctx.font = "900 32px sans-serif"; ctx.fillText("SCAN WITH", 235, 658);
    ctx.fillStyle = "#ffffff"; ctx.fillText("CAMERA", 235, 698);
    ctx.fillStyle = "#a1a1aa"; ctx.font = "bold 21px sans-serif";
    ctx.fillText("NO APP NEEDED", 235, 738);
    ctx.fillText("INSTANT OPEN", 235, 768);

    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.roundRect(470, 412, 438, 438, 34); ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 6; ctx.stroke();

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 495, 437, 388, 388);
      ctx.fillStyle = "#a1a1aa"; ctx.font = "bold 24px sans-serif";
      ctx.fillText(`Powered by TablePe  •  ${code}`, 500, 922);
      const a = document.createElement("a");
      a.download = `TablePe_SocialCard_1x1_${code}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      showMsg(`${code} QR card downloaded`);
    };
    img.src = qrDataUrl;
  }

  const trialDaysLeft = useMemo(() => (cardRow ? getTrialDaysLeft(cardRow) : null), [cardRow]);
  const isAdminPaused = cardRow?.active_by_admin === false;
  const isTrialExpired = trialDaysLeft !== null && trialDaysLeft <= 0;
  const activeCode = cardRow ? String(cardRow.settings?.cardCode || cardRow.id.replace(/^card-/, "")).toUpperCase() : "";
  const monogram = (cardRow?.settings?.claimed ? String(cardRow?.name || "T") : activeCode || "TP").trim().slice(0, 2).toUpperCase();
  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://tablepe-app.vercel.app";

  const panel3D =
    "bg-gradient-to-b from-[#1c233a]/90 via-[#121728]/92 to-[#0b0f1c]/95 backdrop-blur-xl border border-yellow-300/[0.16] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.15)]";
  const input3D =
    "w-full bg-[#090d1a]/90 border border-white/[0.1] focus:border-yellow-400/70 rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none shadow-[inset_0_2px_10px_rgba(0,0,0,0.6)] transition";

  return (
    <div className="min-h-screen bg-[#0b1020] text-white flex flex-col items-center px-4 py-6 relative overflow-x-hidden">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at 12% 14%, rgba(59,130,246,0.34) 0%, transparent 44%), radial-gradient(circle at 88% 18%, rgba(168,85,247,0.22) 0%, transparent 42%), radial-gradient(circle at 50% 62%, rgba(217,119,6,0.20) 0%, transparent 50%), radial-gradient(circle at 85% 90%, rgba(14,165,233,0.20) 0%, transparent 45%)",
        }}
      />

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#121216] border border-yellow-400/60 text-yellow-300 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-2xl whitespace-nowrap">
          {toast}
        </div>
      )}

      <div className="relative w-full max-w-md space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-600 text-zinc-950 flex items-center justify-center font-black text-sm shadow-[0_10px_24px_-6px_rgba(250,204,21,0.55),inset_0_1px_1px_rgba(255,255,255,0.6)]">
              TP
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight leading-none text-white">TablePe Card Admin</h1>
              <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-yellow-400/85 mt-1">
                Business Portal
              </p>
            </div>
          </div>
          {cardRow && (
            <button
              type="button"
              onClick={logout}
              className="text-[10px] font-black tracking-wider uppercase px-3 py-1.5 rounded-xl bg-[#111115] border border-white/[0.1] text-zinc-300 hover:border-yellow-400/50 transition"
            >
              Sign Out
            </button>
          )}
        </div>

        {/* LOGIN */}
        {!cardRow && (
          <form onSubmit={handleLogin} className={`rounded-[30px] p-6 space-y-4 ${panel3D}`}>
            <div className="space-y-1.5">
              <span className="inline-block text-[9px] font-black uppercase tracking-[0.22em] bg-yellow-400 text-zinc-950 px-2.5 py-1 rounded-full">
                1 Month Free Trial
              </span>
              <h2 className="text-xl font-black tracking-tight pt-1">Access Your Card</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                New card? Enter your Card Code and the 4-digit Setup Code given by TablePe. Existing card? Enter your Admin PIN.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400 block mb-1.5">
                  Card Code
                </label>
                <input
                  value={cardCodeInput}
                  onChange={(e) => setCardCodeInput(e.target.value.toUpperCase())}
                  placeholder="TP-101"
                  className={`${input3D} font-mono font-black text-yellow-300 uppercase`}
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400 block mb-1.5">
                  4-Digit Setup Code / Admin PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="••••"
                  className={`${input3D} text-center tracking-[0.55em] text-lg font-black`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-500 text-zinc-950 text-xs font-black tracking-[0.16em] uppercase shadow-[0_14px_30px_-8px_rgba(250,204,21,0.55),inset_0_1px_0_rgba(255,255,255,0.65)] active:scale-[0.98] transition disabled:opacity-60"
            >
              {authLoading ? "Verifying..." : "Continue"}
            </button>
          </form>
        )}

        {/* DASHBOARD & EDITOR */}
        {cardRow && (
          <div className="space-y-4">
            <div className={`rounded-[30px] p-5 space-y-4 border-yellow-400/25 ${panel3D}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-600 text-zinc-950 flex items-center justify-center font-black text-base shadow-[0_10px_22px_-6px_rgba(250,204,21,0.45)]">
                    {monogram}
                  </div>
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] font-black text-yellow-400 tracking-wider">{activeCode}</span>
                    <h2 className="text-base font-black text-white truncate">
                      {cardRow.settings?.claimed ? cardRow.name : "New Card Setup"}
                    </h2>
                  </div>
                </div>
                <div className="text-right shrink-0 bg-[#08080a] border border-white/[0.08] rounded-2xl px-3.5 py-2 shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)]">
                  <div className="text-xl font-black text-yellow-400 tabular-nums leading-none">
                    {Number(cardRow.settings?.scans || 0)}
                  </div>
                  <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500 mt-1">Scans</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {isAdminPaused ? (
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/35">
                    Paused by Admin
                  </span>
                ) : isTrialExpired ? (
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/35">
                    Trial Expired
                  </span>
                ) : trialDaysLeft !== null ? (
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-yellow-400 text-zinc-950">
                    1M Trial • {trialDaysLeft} Days Left
                  </span>
                ) : (
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                    {String(cardRow.settings?.cardPlan || "PRO").toUpperCase()} Active
                  </span>
                )}
              </div>

              {cardRow.settings?.claimed && (
                <div className="grid grid-cols-3 gap-2">
                  <a
                    href={`/c/${activeCode}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 rounded-xl bg-gradient-to-b from-yellow-300 to-amber-500 text-zinc-950 text-[10px] font-black uppercase tracking-wider text-center shadow"
                  >
                    Preview
                  </a>
                  <button
                    type="button"
                    onClick={downloadStandee}
                    className="py-2.5 rounded-xl bg-[#0c0c10] border border-yellow-400/35 text-yellow-300 text-[10px] font-black uppercase tracking-wider"
                  >
                    QR PNG
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(`${origin}/c/${activeCode}`);
                        showMsg("Link copied");
                      } catch {}
                    }}
                    className="py-2.5 rounded-xl bg-[#0c0c10] border border-white/[0.1] text-white text-[10px] font-black uppercase tracking-wider"
                  >
                    Copy Link
                  </button>
                </div>
              )}
              {cardRow.settings?.claimed && (() => {
                const paid = Number(cardRow.settings?.paidAmount || 0);
                const isLifetime = paid >= 1200 || cardRow.settings?.cardPlan === "pro";
                const progressPct = Math.min(100, Math.round((paid / 1200) * 100));
                const monthsLeft = Math.max(0, Math.ceil((1200 - paid) / 100));
                const wEndRaw = cardRow.settings?.warrantyEndsAt || "";
                const hasWarranty = paid >= 1500 || Boolean(wEndRaw);
                const wEndLabel = wEndRaw
                  ? new Date(wEndRaw).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                  : "8 Months Active";
                const clicks = cardRow.settings?.clicks || {};

                return (
                  <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                    {/* Feature #1: ₹1,200 Payment Progress Bar */}
                    <div className="rounded-2xl bg-[#090d1a]/80 border border-yellow-400/25 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-yellow-300 uppercase tracking-wider">
                          {isLifetime ? "Lifetime Free Unlocked" : "Monthly Plan (₹100 / mo)"}
                        </span>
                        <span className="text-white tabular-nums">
                          ₹{Math.min(paid, 1500)} / ₹1,200
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-yellow-200 transition-all duration-500"
                          style={{ width: `${isLifetime ? 100 : progressPct}%` }}
                        />
                      </div>
                      <p className="text-[10px] font-bold text-slate-300">
                        {isLifetime
                          ? "₹1,200 target complete — software is free for life."
                          : `${monthsLeft} month${monthsLeft === 1 ? "" : "s"} remaining until Lifetime Free.`}
                      </p>
                    </div>

                    {/* Feature #2: 8-Month Card Warranty Badge */}
                    {hasWarranty && (
                      <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-blue-500/15 border border-yellow-300/45 p-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-yellow-200 to-amber-500 text-zinc-950 flex items-center justify-center shrink-0">
                            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
                              <path d="M9 12l2 2 4-4" />
                            </svg>
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-black text-yellow-300 uppercase tracking-wider truncate">
                              8-Month Card Warranty
                            </div>
                            <div className="text-[10px] text-slate-300 truncate">
                              Covers QR fade / print damage only
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 text-[10px] font-black text-yellow-200 bg-black/40 border border-yellow-400/35 px-2.5 py-1 rounded-full">
                          {wEndLabel}
                        </span>
                      </div>
                    )}

                    {/* Feature #5: Per-Link Click Analytics */}
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                        Link Clicks
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[
                          { key: "review", label: "Google" },
                          { key: "instagram", label: "Insta" },
                          { key: "whatsapp", label: "WA" },
                          { key: "youtube", label: "YT" },
                          { key: "facebook", label: "FB" },
                        ].map((item) => (
                          <div
                            key={item.key}
                            className="rounded-xl bg-[#090d1a]/80 border border-white/[0.08] py-2 px-1 text-center"
                          >
                            <div className="text-sm font-black text-yellow-300 tabular-nums leading-none">
                              {Number(clicks[item.key] || 0)}
                            </div>
                            <div className="text-[9px] font-bold text-slate-400 mt-1">{item.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <form onSubmit={handleSave} className={`rounded-[30px] p-5 space-y-3.5 ${panel3D}`}>
              <h3 className="text-xs font-black uppercase tracking-[0.18em] text-yellow-400">
                {cardRow.settings?.claimed ? "Update Card Profile" : "Activate Card Profile"}
              </h3>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400 block mb-1">
                  Business Name *
                </label>
                <input
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Sharma Chai Adda"
                  className={input3D}
                  required
                />
              </div>

              {/* 5-Question Smart Review Profile */}
              <div className="rounded-2xl bg-blue-500/[0.08] border border-blue-400/25 p-3.5 space-y-2.5">
                <div className="text-[10px] font-black uppercase tracking-[0.16em] text-blue-200">
                  Smart Review Profile (5 Quick Details)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300 block mb-1">
                      Business Category
                    </label>
                    <select
                      value={businessCategory}
                      onChange={(e) => setBusinessCategory(e.target.value)}
                      className={`${input3D} text-xs`}
                    >
                      {BUSINESS_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value} className="bg-[#0b1020] text-white">
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300 block mb-1">
                      Area / Location
                    </label>
                    <input
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="Kalyan East"
                      className={`${input3D} text-xs`}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300 block mb-1">
                    Specialty / Best Item or Service
                  </label>
                  <input
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="Kulhad Chai, Bun Maska"
                    className={`${input3D} text-xs`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300 block mb-1">
                      Default Language
                    </label>
                    <select
                      value={defaultLang}
                      onChange={(e) => setDefaultLang(e.target.value as ReviewLang)}
                      className={`${input3D} text-xs`}
                    >
                      <option value="mr" className="bg-[#0b1020] text-white">मराठी</option>
                      <option value="hi" className="bg-[#0b1020] text-white">हिंदी</option>
                      <option value="en" className="bg-[#0b1020] text-white">English</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300 block mb-1">
                      Review Style
                    </label>
                    <select
                      value={reviewTone}
                      onChange={(e) => setReviewTone(e.target.value as ReviewTone)}
                      className={`${input3D} text-xs`}
                    >
                      <option value="natural" className="bg-[#0b1020] text-white">Natural</option>
                      <option value="short" className="bg-[#0b1020] text-white">Short & Punchy</option>
                      <option value="professional" className="bg-[#0b1020] text-white">Professional</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400 block mb-1">
                  Tagline / Location
                </label>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Kalyan East • Daily 8 AM – 10 PM"
                  className={`${input3D} text-xs`}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-yellow-400 block mb-1">
                  Google Review Link
                </label>
                <input
                  value={reviewUrl}
                  onChange={(e) => setReviewUrl(e.target.value)}
                  placeholder="https://g.page/r/.../review"
                  className={`${input3D} text-xs`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400 block mb-1">
                    Instagram
                  </label>
                  <input
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="@yourshop"
                    className={`${input3D} text-xs`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400 block mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="9876543210"
                    className={`${input3D} text-xs`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400 block mb-1">
                    YouTube URL
                  </label>
                  <input
                    value={youtube}
                    onChange={(e) => setYoutube(e.target.value)}
                    placeholder="https://youtube.com/@..."
                    className={`${input3D} text-xs`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400 block mb-1">
                    Facebook URL
                  </label>
                  <input
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    placeholder="https://facebook.com/..."
                    className={`${input3D} text-xs`}
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-yellow-400/[0.06] border border-yellow-400/25 p-3 space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-[0.14em] text-yellow-400 block">
                  4-Digit Admin PIN *
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="1234"
                  className="w-full bg-[#08080a] border border-yellow-400/35 rounded-xl px-3.5 py-2.5 text-center tracking-[0.55em] text-base font-black text-yellow-300 outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-500 text-zinc-950 text-xs font-black tracking-[0.16em] uppercase shadow-[0_14px_30px_-8px_rgba(250,204,21,0.55),inset_0_1px_0_rgba(255,255,255,0.65)] active:scale-[0.98] transition disabled:opacity-60"
              >
                {saving ? "Saving..." : cardRow.settings?.claimed ? "Save Changes" : "Activate Card"}
              </button>
            </form>
          </div>
        )}

        <p className="text-center text-[10px] font-bold tracking-[0.22em] uppercase text-zinc-600 pb-4">
          Powered by <span className="text-yellow-400">TablePe</span>
        </p>
      </div>
    </div>
  );
}
