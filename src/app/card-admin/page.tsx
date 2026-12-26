"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BUSINESS_CATEGORIES, ReviewLang, ReviewTone } from "@/lib/smartReview";
import CardAdminSplash from "@/components/CardAdminSplash";
import TablePePlansModal from "@/components/TablePePlansModal";
import RiftSplash from "@/components/RiftSplash";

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
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [isInstalledApp, setIsInstalledApp] = useState(false);
  const [showInstallTip, setShowInstallTip] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as any)?.standalone === true;
    setIsInstalledApp(Boolean(standalone));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const onInstalled = () => {
      setIsInstalledApp(true);
      setDeferredInstallPrompt(null);
      setShowInstallTip(false);
      showMsg("Card Admin app installed");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleInstallApp() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        setDeferredInstallPrompt(null);
      }
      return;
    }
    setShowInstallTip((v) => !v);
  }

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
  const [shopPhoto, setShopPhoto] = useState("");
  const [stampEnabled, setStampEnabled] = useState(false);
  const [stampReward, setStampReward] = useState("");
  const [stampTarget, setStampTarget] = useState(5);
  const [activeTab, setActiveTab] = useState<"profile" | "premium">("profile");
  const [premSplashKey, setPremSplashKey] = useState(0);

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
    setShopPhoto(String(s.shopPhoto || ""));
    setStampEnabled(Boolean(s.stampEnabled));
    setStampReward(String(s.stampReward || ""));
    setStampTarget(Math.max(3, Math.min(15, Number(s.stampTarget || 5))));
  }

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlCard = (params.get("card") || "").trim().toUpperCase();
      const savedCode = (localStorage.getItem("tp_card_admin_code") || "").trim().toUpperCase();
      const savedPin = localStorage.getItem("tp_card_admin_pin");
      const activeCode = urlCard || savedCode;
      if (activeCode) {
        setCardCodeInput(activeCode);
        if (savedPin && (!urlCard || urlCard === savedCode)) {
          (async () => {
            const { data } = await supabase
              .from("hotels")
              .select("*")
              .eq("id", `card-${activeCode}`)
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
      shopPhoto: shopPhoto || "",
      stampEnabled: Boolean(cardRow.settings?.cardPlan === "pro" && stampEnabled && stampReward.trim()),
      stampReward: stampReward.trim(),
      stampTarget: Math.max(3, Math.min(15, Number(stampTarget || 5))),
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

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        setShopPhoto(dataUrl);
        showMsg("Photo ready — click Save Changes");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  const trialDaysLeft = useMemo(() => (cardRow ? getTrialDaysLeft(cardRow) : null), [cardRow]);
  const isAdminPaused = cardRow?.active_by_admin === false;
  const isTrialExpired = trialDaysLeft !== null && trialDaysLeft <= 0;
  const isProUnlocked = cardRow?.settings?.cardPlan === "pro";
  const activeCode = cardRow ? String(cardRow.settings?.cardCode || cardRow.id.replace(/^card-/, "")).toUpperCase() : "";
  const monogram = (cardRow?.settings?.claimed ? String(cardRow?.name || "T") : activeCode || "TP").trim().slice(0, 2).toUpperCase();
  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://tablepe-app.vercel.app";

  const panel3D =
    "bg-gradient-to-b from-[#1c233a]/90 via-[#121728]/92 to-[#0b0f1c]/95 backdrop-blur-xl border border-yellow-300/[0.16] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.15)]";
  const input3D =
    "w-full bg-[#0e0e12]/95 border border-white/[0.1] focus:border-yellow-400/70 rounded-2xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none shadow-[inset_0_2px_10px_rgba(0,0,0,0.6)] transition";

  return (
    <div className="min-h-screen bg-[#070709] text-white flex flex-col items-center px-4 py-6 relative overflow-x-hidden">
      <CardAdminSplash />
      <TablePePlansModal variant="card" isPremium={cardRow?.settings?.cardPlan === "pro"} storageKeyPrefix="card_admin" />
      {premSplashKey > 0 && <RiftSplash key={`card-prem-${premSplashKey}`} variant="premium" title="Premium" />}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, rgba(245,197,66,0.16) 0%, transparent 46%), radial-gradient(circle at 15% 45%, rgba(217,119,6,0.08) 0%, transparent 42%), radial-gradient(circle at 85% 88%, rgba(245,197,66,0.10) 0%, transparent 45%)",
        }}
      />

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#121216] border border-yellow-400/60 text-yellow-300 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-2xl whitespace-nowrap">
          {toast}
        </div>
      )}

      <div className="relative w-full max-w-md space-y-4">
        {!isInstalledApp && (
          <div className="rounded-2xl border border-yellow-400/35 bg-gradient-to-r from-amber-500/18 via-[#11100d]/95 to-[#0b0a08]/95 px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-[12px] font-black text-yellow-300 tracking-wide">
                  TablePe Card Admin App
                </div>
                <div className="text-[10.5px] text-slate-300 leading-snug">
                  Install once &amp; open directly from your home screen
                </div>
              </div>
              <button
                type="button"
                onClick={handleInstallApp}
                className="shrink-0 rounded-xl bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-500 px-3.5 py-2 text-[11px] font-black text-zinc-950 shadow active:scale-95 transition"
              >
                Install App
              </button>
            </div>
            {showInstallTip && (
              <div className="mt-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-[10.5px] text-slate-200 leading-relaxed">
                Chrome menu (3 dots) &rarr; <span className="font-bold text-yellow-300">Install app / Add to Home screen</span>. On iPhone: Share &rarr; Add to Home Screen.
              </div>
            )}
          </div>
        )}
        {/* Header */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <img
              src="/card-admin-logo.png"
              alt="Card Admin"
              className="w-11 h-11 rounded-xl object-cover border border-yellow-400/50 shadow-[0_8px_22px_-6px_rgba(245,197,66,0.5)]"
            />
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
                <div className="grid grid-cols-2 gap-2">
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
              {/* Live HQ Message / Notice Banner (sent from HQ Control) */}
              {cardRow.settings?.hqNotice?.text && (
                <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-blue-500/15 border border-yellow-300/45 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-yellow-300">
                      Message from TablePe HQ
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const nextSettings = { ...(cardRow.settings || {}), hqNotice: null };
                        setCardRow({ ...cardRow, settings: nextSettings });
                        await supabase.from("hotels").update({ settings: nextSettings }).eq("id", cardRow.id);
                      }}
                      className="text-[10px] font-bold text-slate-300 hover:text-white px-2 py-0.5 rounded-lg bg-black/30"
                    >
                      Close
                    </button>
                  </div>
                  <p className="text-xs font-medium text-white whitespace-pre-wrap leading-relaxed">
                    {cardRow.settings.hqNotice.text}
                  </p>
                </div>
              )}

              {cardRow.settings?.claimed && (() => {
                const clicks = cardRow.settings?.clicks || {};
                const daily: Record<string, number> = cardRow.settings?.dailyScans || {};
                const hourly: Record<string, number> = cardRow.settings?.hourlyScans || {};
                const now = new Date();
                const todayKey = now.toISOString().slice(0, 10);
                const monthPrefix = todayKey.slice(0, 7);
                const todayScans = Number(daily[todayKey] || 0);
                let weekScans = 0;
                for (let i = 0; i < 7; i++) {
                  const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
                  weekScans += Number(daily[d] || 0);
                }
                const monthScans = Object.entries(daily).reduce(
                  (acc, [k, v]) => (k.startsWith(monthPrefix) ? acc + Number(v || 0) : acc),
                  0
                );
                let peakHourLabel = "Not enough data";
                let peakMax = 0;
                for (const [hk, hv] of Object.entries(hourly)) {
                  const n = Number(hv || 0);
                  if (n > peakMax) {
                    peakMax = n;
                    const h = Number(hk);
                    const fmt = (x: number) => `${x % 12 === 0 ? 12 : x % 12} ${x < 12 ? "AM" : "PM"}`;
                    peakHourLabel = `${fmt(h)} - ${fmt((h + 1) % 24)}`;
                  }
                }
                const clickItems = [
                  { key: "review", label: "Google", count: Number(clicks.review || 0) },
                  { key: "instagram", label: "Insta", count: Number(clicks.instagram || 0) },
                  { key: "whatsapp", label: "WA", count: Number(clicks.whatsapp || 0) },
                  { key: "youtube", label: "YT", count: Number(clicks.youtube || 0) },
                  { key: "facebook", label: "FB", count: Number(clicks.facebook || 0) },
                ];
                const maxClick = Math.max(1, ...clickItems.map((x) => x.count));
                const reportText = `TablePe Monthly Report (${cardRow.name} | ${activeCode})\nTotal Scans: ${Number(cardRow.settings?.scans || 0)}\nThis Month Scans: ${monthScans}\nToday Scans: ${todayScans}\nPeak Time: ${peakHourLabel}\nGoogle Clicks: ${clickItems[0].count}\nInstagram Clicks: ${clickItems[1].count}\nWhatsApp Clicks: ${clickItems[2].count}\nYouTube Clicks: ${clickItems[3].count}\nFacebook Clicks: ${clickItems[4].count}`;
                return (
                  <div className="space-y-3 pt-3 border-t border-white/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[10px] font-black uppercase tracking-[0.16em] text-yellow-400">
                        Live Analytics Report
                      </div>
                      <span className="text-[9px] font-bold text-zinc-400">
                        Peak: {peakHourLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <div className="rounded-xl bg-[#090d1a]/80 border border-white/[0.08] py-2 px-1 text-center">
                        <div className="text-sm font-black text-white tabular-nums">{todayScans}</div>
                        <div className="text-[9px] font-bold text-zinc-400">Today</div>
                      </div>
                      <div className="rounded-xl bg-[#090d1a]/80 border border-white/[0.08] py-2 px-1 text-center">
                        <div className="text-sm font-black text-yellow-300 tabular-nums">{weekScans}</div>
                        <div className="text-[9px] font-bold text-zinc-400">7 Days</div>
                      </div>
                      <div className="rounded-xl bg-[#090d1a]/80 border border-white/[0.08] py-2 px-1 text-center">
                        <div className="text-sm font-black text-emerald-300 tabular-nums">{monthScans}</div>
                        <div className="text-[9px] font-bold text-zinc-400">This Month</div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {clickItems.map((item) => (
                        <div key={item.key} className="flex items-center gap-2">
                          <span className="w-12 text-[10px] font-bold text-zinc-400">{item.label}</span>
                          <div className="flex-1 h-2 rounded-full bg-[#090d1a] overflow-hidden border border-white/[0.05]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300"
                              style={{ width: `${Math.round((item.count / maxClick) * 100)}%` }}
                            />
                          </div>
                          <span className="w-7 text-right text-[10px] font-black text-yellow-300 tabular-nums">
                            {item.count}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(reportText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 rounded-xl bg-gradient-to-b from-emerald-400 to-green-600 text-zinc-950 text-[10px] font-black uppercase tracking-wider text-center active:scale-95 transition"
                      >
                        Share WA Report
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(reportText);
                            showMsg("Monthly report copied");
                          } catch {}
                        }}
                        className="py-2 rounded-xl bg-[#090d1a] border border-yellow-400/35 text-yellow-300 text-[10px] font-black uppercase tracking-wider"
                      >
                        Copy Report
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Profile vs Premium Tab Switcher (exact Hotel Dashboard style) */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#0e0e13] border border-yellow-400/20">
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                  activeTab === "profile"
                    ? "bg-yellow-400 text-zinc-950 shadow-sm"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeTab !== "premium") setPremSplashKey((k) => k + 1);
                  setActiveTab("premium");
                }}
                className={`py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                  activeTab === "premium"
                    ? "bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-500 text-zinc-950 shadow-sm"
                    : "text-yellow-300/80 hover:text-yellow-300"
                }`}
              >
                Premium {isProUnlocked ? "" : "(Locked)"}
              </button>
            </div>

            {activeTab === "premium" && (
              <div className={`rounded-[30px] p-5 space-y-4 ${panel3D}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-[0.14em] text-yellow-400">
                      Premium Controls
                    </h3>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {isProUnlocked
                        ? "PRO is active — turn features ON/OFF anytime"
                        : "Activated exclusively by TablePe HQ"}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                      isProUnlocked
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                        : "bg-zinc-900 text-zinc-400 border-zinc-700"
                    }`}
                  >
                    {isProUnlocked ? "PRO ON" : "LOCKED"}
                  </span>
                </div>

                {!isProUnlocked ? (
                  <div className="rounded-2xl bg-gradient-to-br from-[#27200e] via-[#151208] to-[#0b0a07] border border-yellow-400/35 p-5 text-center space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-full bg-yellow-400/15 border border-yellow-400/40 flex items-center justify-center text-yellow-400">
                      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
                        <path d="M12 2a5 5 0 00-5 5v3H6a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2v-8a2 2 0 00-2-2h-1V7a5 5 0 00-5-5zm-3 5a3 3 0 016 0v3H9V7z" />
                      </svg>
                    </div>
                    <h4 className="text-sm font-black text-white">
                      Upgrade to Unlock PRO Features
                    </h4>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">
                      Once TablePe HQ activates PRO for your QR card, you can toggle Digital Stamp Card, Unlimited AI Review Drafts, and Premium tools right here.
                    </p>
                    <a
                      href="https://wa.me/918591188336?s=t"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block w-full py-3 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 text-zinc-950 text-xs font-black uppercase tracking-wider"
                    >
                      Experience Pro &gt;
                    </a>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* HQ-Unlocked Digital Stamp Card Controls */}
                    <div className="rounded-2xl bg-yellow-400/[0.06] border border-yellow-400/30 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-black uppercase tracking-[0.14em] text-yellow-400">
                            Digital Stamp Card
                          </div>
                          <p className="text-[10px] text-zinc-400 mt-0.5">
                            Pick your reward product and required visits
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStampEnabled((v) => !v)}
                          className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border transition ${
                            stampEnabled
                              ? "bg-yellow-400 text-zinc-950 border-yellow-300"
                              : "bg-zinc-900 text-zinc-400 border-zinc-700"
                          }`}
                        >
                          {stampEnabled ? "ON" : "OFF"}
                        </button>
                      </div>

                      {stampEnabled && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                          <div className="sm:col-span-2">
                            <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-300 block mb-1">
                              Free Product / Reward
                            </label>
                            <input
                              value={stampReward}
                              onChange={(e) => setStampReward(e.target.value)}
                              placeholder="Free Cold Coffee / 10% Off"
                              className={`${input3D} text-xs`}
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-300 block mb-1">
                              Visits
                            </label>
                            <select
                              value={stampTarget}
                              onChange={(e) => setStampTarget(Number(e.target.value))}
                              className={`${input3D} text-xs`}
                            >
                              {[3, 4, 5, 6, 7, 8, 9, 10, 12, 15].map((n) => (
                                <option key={n} value={n} className="bg-[#0b1020] text-white">
                                  {n} Visits
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl bg-[#090d1a]/80 border border-white/[0.08] p-3.5 space-y-1">
                      <div className="text-[11px] font-black uppercase tracking-[0.14em] text-emerald-300">
                        Unlimited AI Review Drafts
                      </div>
                      <p className="text-[10px] text-zinc-400">
                        Active on your card in Marathi, Hindi, and English with repeat avoidance.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={saving}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-500 text-zinc-950 text-xs font-black tracking-[0.16em] uppercase active:scale-[0.98] transition disabled:opacity-60"
                    >
                      {saving ? "Saving..." : "Save Premium Settings"}
                    </button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSave} className={`rounded-[30px] p-5 space-y-3.5 ${panel3D} ${activeTab === "profile" ? "" : "hidden"}`}>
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

              {/* Shop Photo / Logo Upload (Brand Identity) */}
              <div className="rounded-2xl bg-[#090d1a]/80 border border-white/[0.08] p-3.5 space-y-2.5">
                <div className="text-[10px] font-black uppercase tracking-[0.16em] text-yellow-400">
                  Shop Photo / Logo
                </div>
                <div className="flex items-center gap-3">
                  {shopPhoto ? (
                    <img
                      src={shopPhoto}
                      alt="Shop"
                      className="w-14 h-14 rounded-2xl object-cover border border-yellow-400/45 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-white/[0.08] flex items-center justify-center text-[10px] font-black text-zinc-500 shrink-0">
                      NO PIC
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer px-3 py-2 rounded-xl bg-yellow-400/15 border border-yellow-400/40 text-yellow-300 text-[10px] font-black uppercase tracking-wider">
                      Upload Photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {shopPhoto && (
                      <button
                        type="button"
                        onClick={() => setShopPhoto("")}
                        className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[10px] font-black uppercase tracking-wider"
                      >
                        Remove
                      </button>
                    )}
                  </div>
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
