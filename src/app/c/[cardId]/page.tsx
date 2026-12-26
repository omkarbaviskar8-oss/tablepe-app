"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import CardAdminSplash from "@/components/CardAdminSplash";
import { generateSmartReview, ReviewLang, ReviewTone } from "@/lib/smartReview";

function normalizeInstagram(raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  const handle = v.replace(/^@/, "").split("/")[0].trim();
  return handle ? `https://instagram.com/${handle}` : "";
}

function normalizeWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}`;
}

function normalizeUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

function buildReviewDraft(shopName: string, stars: number, lang: ReviewLang): string {
  const name = shopName || "this place";
  if (lang === "mr") {
    if (stars >= 5) return `${name} येथील सेवा आणि अनुभव खूप छान होता. स्टाफ नम्र आहे आणि सगळी व्यवस्था एकदम उत्तम होती. नक्कीच पुन्हा भेट देईन.`;
    if (stars === 4) return `${name} चा अनुभव चांगला होता. सेवा आणि वातावरण आवडले.`;
    if (stars === 3) return `${name} चा अनुभव ठीक-ठाक होता. सेवा अजून चांगली होऊ शकते.`;
    return `${name} मधील अनुभवामध्ये सुधारणा करण्याची गरज आहे.`;
  }
  if (lang === "hi") {
    if (stars >= 5) return `${name} में मेरा अनुभव बहुत शानदार रहा. सर्विस तेज़ और स्टाफ़ बहुत अच्छा है. ज़रूर दोबारा आना चाहूंगा.`;
    if (stars === 4) return `${name} का अनुभव अच्छा रहा. सर्विस और माहौल पसंद आया.`;
    if (stars === 3) return `${name} का अनुभव ठीक-ठाक था. सर्विस और बेहतर हो सकती है.`;
    return `${name} में सर्विस बेहतर करने की ज़रूरत है.`;
  }
  if (stars >= 5) return `Great experience at ${name}. Friendly staff, smooth service, and a welcoming atmosphere. Highly recommended.`;
  if (stars === 4) return `Really good experience at ${name}. Nice service and great ambience. Will visit again.`;
  if (stars === 3) return `Decent experience at ${name}. Service was fine, with room for a bit of improvement.`;
  return `My visit to ${name} could have been better. Hope the service improves.`;
}


const QUICK_PROMPTS: Record<ReviewLang, { label: string; text: (name: string) => string }[]> = {
  mr: [
    { label: "छान सेवा", text: (n) => `${n} येथील सेवा खूप छान आणि तत्पर होती. मला खूप आवडलं!` },
    { label: "बेस्ट क्वालिटी", text: (n) => `${n} ची क्वालिटी आणि स्वच्छता एकदम बेस्ट आहे. नक्की भेट द्या!` },
    { label: "पैसा वसूल", text: (n) => `${n} मध्ये उत्तम दर आणि भारी अनुभव मिळाला. पूर्ण पैसा वसूल!` },
    { label: "पुन्हा येईन", text: (n) => `${n} चा स्टाफ खूप नम्र आहे. मी नक्कीच पुन्हा येईन.` },
  ],
  hi: [
    { label: "बढ़िया सर्विस", text: (n) => `${n} की सर्विस बहुत बढ़िया और तेज़ थी। अनुभव शानदार रहा!` },
    { label: "बेस्ट क्वालिटी", text: (n) => `${n} की क्वालिटी और साफ़-सफ़ाई कमाल की है। ज़रूर जाएँ!` },
    { label: "पैसा वसूल", text: (n) => `${n} में सही दाम और शानदार अनुभव मिला। पूरा पैसा वसूल!` },
    { label: "दोबारा आऊँगा", text: (n) => `${n} का स्टाफ़ बहुत अच्छा है। मैं दोबारा ज़रूर आऊँगा।` },
  ],
  en: [
    { label: "Great Service", text: (n) => `Great and prompt service at ${n}. Really enjoyed the visit!` },
    { label: "Best Quality", text: (n) => `Top quality and super clean place at ${n}. Highly recommended!` },
    { label: "Value for Money", text: (n) => `Amazing value for money at ${n}. Everything was worth it!` },
    { label: "Will Visit Again", text: (n) => `Friendly staff and lovely vibe at ${n}. Definitely visiting again.` },
  ],
};

function isTrialExpired(row: any): boolean {
  if (!row) return false;
  const cp = row.settings?.cardPlan || "trial";
  if (cp === "pro" || cp === "basic") return false;
  const end = row.settings?.trialEndsAt ? new Date(row.settings.trialEndsAt).getTime() : 0;
  return end > 0 && end <= Date.now();
}

export default function SocialCardPage() {
  const params = useParams();
  const rawId = String(params?.cardId || "").trim().toUpperCase();
  const rowId = `card-${rawId}`;

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [cardRow, setCardRow] = useState<any>(null);
  const [toast, setToast] = useState("");
  const [showIntro, setShowIntro] = useState(true);

  const [reviewLang, setReviewLang] = useState<ReviewLang>("mr");
  const [stars, setStars] = useState<number>(5);
  const [reviewText, setReviewText] = useState("");

  const scanCountedRef = useRef(false);
  const [stampCount, setStampCount] = useState(0);
  const [stampLastAt, setStampLastAt] = useState(0);

  useEffect(() => {
    if (!rawId || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(`tp_stamp_${rawId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        setStampCount(Number(parsed.count || 0));
        setStampLastAt(Number(parsed.lastAt || 0));
      }
    } catch {}
  }, [rawId]);

  function showMsg(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  }

  useEffect(() => {
    async function load() {
      if (!rawId) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      if (rawId === "DEMO") {
        setCardRow({
          id: "card-DEMO",
          name: "SHARMA CHAI ADDA",
          active_by_admin: true,
          settings: {
            portalType: "social_card",
            cardPlan: "pro",
            cardCode: "DEMO",
            claimed: true,
            businessCategory: "cafe",
            specialty: "Kulhad Chai & Bun Maska",
            area: "Kalyan East",
            defaultLang: "mr",
            reviewTone: "natural",
            tagline: "Kalyan East • Daily 8 AM – 10 PM",
            reviewUrl: "https://google.com",
            instagram: "@instagram",
            whatsapp: "9876543210",
            youtube: "https://youtube.com",
            facebook: "",
            scans: 128, stampEnabled: true, stampReward: "Free Kulhad Chai", stampTarget: 5, festivalTheme: "diwali",
            clicks: { review: 42, instagram: 51, whatsapp: 24, youtube: 11, facebook: 0 },
          },
        });
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.from("hotels").select("*").eq("id", rowId).maybeSingle();
      if (error || !data || data.settings?.portalType !== "social_card") {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setCardRow(data);
      if (data.settings?.defaultLang) setReviewLang(data.settings.defaultLang as ReviewLang);
      const s = data.settings || {};
      if (s.claimed && data.active_by_admin !== false && !scanCountedRef.current && typeof window !== "undefined") {
        scanCountedRef.current = true;
        const skey = `tp_card_scan_${rawId}`;
        if (!sessionStorage.getItem(skey)) {
          sessionStorage.setItem(skey, "1");
          const now = new Date();
          const dayKey = now.toISOString().slice(0, 10);
          const hourKey = String(now.getHours());
          const prevDaily = s.dailyScans || {};
          const prevHourly = s.hourlyScans || {};
          supabase
            .from("hotels")
            .update({
              settings: {
                ...s,
                scans: Number(s.scans || 0) + 1,
                dailyScans: { ...prevDaily, [dayKey]: Number(prevDaily[dayKey] || 0) + 1 },
                hourlyScans: { ...prevHourly, [hourKey]: Number(prevHourly[hourKey] || 0) + 1 },
              },
            })
            .eq("id", rowId)
            .then(() => {});
        }
      }
      setLoading(false);
    }
    load();
  }, [rawId, rowId]);

  const s = cardRow?.settings || {};
  const isClaimed = !!s.claimed;
  const displayShopName = isClaimed ? String(cardRow?.name || rawId) : "";
  const monogram = (displayShopName || rawId || "TP").trim().slice(0, 2).toUpperCase();

  useEffect(() => {
    if (displayShopName) {
      setReviewText(
        generateSmartReview({
          shopName: displayShopName,
          category: s.businessCategory,
          specialty: s.specialty,
          area: s.area,
          stars,
          lang: reviewLang,
          tone: (s.reviewTone as ReviewTone) || "natural",
        })
      );
    }
  }, [displayShopName, stars, reviewLang, s.businessCategory, s.specialty, s.area, s.reviewTone]);

  const igHref = useMemo(() => normalizeInstagram(String(s.instagram || "")), [s.instagram]);
  const waHref = useMemo(() => normalizeWhatsApp(String(s.whatsapp || "")), [s.whatsapp]);
  const ytHref = useMemo(() => normalizeUrl(String(s.youtube || "")), [s.youtube]);
  const fbHref = useMemo(() => normalizeUrl(String(s.facebook || "")), [s.facebook]);
  const revHref = useMemo(() => normalizeUrl(String(s.reviewUrl || "")), [s.reviewUrl]);

  function trackClick(platform: "review" | "instagram" | "whatsapp" | "youtube" | "facebook") {
    if (!cardRow || rawId === "DEMO") return;
    const curSettings = cardRow.settings || {};
    const curClicks = curSettings.clicks || {};
    const nextClicks = {
      ...curClicks,
      [platform]: Number(curClicks[platform] || 0) + 1,
    };
    const nextSettings = { ...curSettings, clicks: nextClicks };
    setCardRow({ ...cardRow, settings: nextSettings });
    supabase.from("hotels").update({ settings: nextSettings }).eq("id", rowId).then(() => {});
  }

  function handleSendPrivateFeedback() {
    const msg = reviewText.trim() || `Feedback for ${displayShopName}: `;
    if (waHref) {
      const sep = waHref.includes("?") ? "&" : "?";
      window.open(`${waHref}${sep}text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
      trackClick("whatsapp");
      showMsg("Opening WhatsApp for private feedback");
    } else {
      try { navigator.clipboard.writeText(msg); } catch {}
      showMsg("Feedback copied — share with the owner");
    }
  }

  async function handleReadyToReview() {
    if (reviewText.trim()) {
      try {
        await navigator.clipboard.writeText(reviewText.trim());
        showMsg("Review copied — paste and post on Google");
      } catch {}
    }
    trackClick("review");
    if (revHref) {
      setTimeout(() => window.open(revHref, "_blank", "noopener,noreferrer"), 350);
    } else {
      showMsg("Google Review link not configured yet");
    }
  }

  const card3D =
    "bg-gradient-to-b from-[#1c233a]/90 via-[#121728]/92 to-[#0b0f1c]/95 backdrop-blur-xl border border-yellow-300/[0.16] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.15),inset_0_-1px_0_rgba(0,0,0,0.5)]";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b1020] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-600 animate-pulse flex items-center justify-center text-zinc-950 font-black text-lg shadow-[0_14px_30px_-8px_rgba(250,204,21,0.5)]">
            TP
          </div>
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-yellow-400/80">Loading Card</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#0b1020] text-white flex items-center justify-center p-6">
        <div className={`max-w-sm w-full rounded-[30px] p-7 text-center space-y-3 ${card3D}`}>
          <div className="w-12 h-12 mx-auto rounded-2xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center text-yellow-400 font-black">
            ?
          </div>
          <h1 className="text-lg font-black text-white">Card Not Found</h1>
          <p className="text-xs text-zinc-400">
            Code <span className="font-mono text-yellow-400">{rawId || "—"}</span> is not active.
          </p>
        </div>
      </div>
    );
  }

  if (!isClaimed) {
    return (
      <div className="min-h-screen bg-[#0b1020] text-white flex items-center justify-center p-5">
        <div className={`max-w-sm w-full rounded-[32px] p-7 text-center space-y-4 border-yellow-400/35 ${card3D}`}>
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-600 text-zinc-950 flex items-center justify-center font-black text-xl shadow-[0_16px_34px_-8px_rgba(250,204,21,0.5)]">
            TP
          </div>
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] font-black tracking-widest bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 px-3 py-1 rounded-full">
              {rawId}
            </span>
            <h1 className="text-xl font-black text-white pt-1">Activate This Card</h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Open the Card Admin portal to configure your business profile and start your 1-month free trial.
            </p>
          </div>
          <a
            href="/card-admin"
            className="block w-full py-3.5 rounded-2xl bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-500 text-zinc-950 font-black text-xs tracking-wider uppercase shadow-[0_12px_28px_-8px_rgba(250,204,21,0.6),inset_0_1px_0_rgba(255,255,255,0.6)] active:scale-[0.98] transition"
          >
            Open Card Admin
          </a>
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-600">Powered by TablePe</p>
        </div>
      </div>
    );
  }

  if (cardRow.active_by_admin === false || isTrialExpired(cardRow)) {
    return (
      <div className="min-h-screen bg-[#0b1020] text-white flex items-center justify-center p-5">
        <div className={`max-w-sm w-full rounded-[32px] p-7 text-center space-y-3 border-yellow-400/30 ${card3D}`}>
          <div className="w-14 h-14 mx-auto rounded-2xl bg-zinc-900 border border-yellow-400/35 flex items-center justify-center text-yellow-400">
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          </div>
          <h1 className="text-lg font-black text-yellow-400">
            {cardRow.active_by_admin === false ? "Card Paused" : "Trial Expired"}
          </h1>
          <p className="text-xs text-zinc-400">
            Please contact TablePe Admin to reactivate this card.
          </p>
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-600 pt-2">
            Powered by TablePe • {rawId}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1020] text-white flex flex-col items-center px-4 py-7 relative overflow-x-hidden">
      {/* Premium Royal Sapphire + Warm Amber Ambient Aurora */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at 12% 14%, rgba(59,130,246,0.34) 0%, transparent 44%), radial-gradient(circle at 88% 18%, rgba(168,85,247,0.22) 0%, transparent 42%), radial-gradient(circle at 50% 62%, rgba(217,119,6,0.20) 0%, transparent 50%), radial-gradient(circle at 85% 90%, rgba(14,165,233,0.20) 0%, transparent 45%)",
        }}
      />

      {showIntro && (
        <CardAdminSplash
          word1="Social"
          word2="Media"
          word3="TablePe"
          subtitle={displayShopName}
          onDone={() => setShowIntro(false)}
        />
      )}

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-40 bg-[#121216] border border-yellow-400/60 text-yellow-300 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-2xl whitespace-nowrap">
          {toast}
        </div>
      )}

      <div className="relative w-full max-w-md space-y-4">
        {/* 3D Brushed Gold Hero Identity Plate */}
        <div className="relative overflow-hidden rounded-[32px] p-[1px] bg-gradient-to-b from-yellow-300/70 via-yellow-500/25 to-zinc-800/40 shadow-[0_32px_70px_-20px_rgba(250,204,21,0.22),0_20px_40px_-15px_rgba(0,0,0,0.9)]">
          <div className="rounded-[31px] bg-gradient-to-b from-[#1e2640] via-[#13182b] to-[#0d1120] px-6 py-7 text-center space-y-3">
            {(() => {
              const ft = String(s.festivalTheme || "none");
              const festMap: Record<string, { label: string; cls: string }> = {
                diwali: { label: "Happy Diwali Special", cls: "text-amber-200 bg-amber-500/20 border-amber-300/45" },
                winter: { label: "Winter Season Special", cls: "text-sky-200 bg-sky-500/20 border-sky-300/45" },
                ganesh: { label: "Ganeshotsav Special", cls: "text-orange-200 bg-orange-500/20 border-orange-300/45" },
                christmas: { label: "Merry Christmas Special", cls: "text-rose-200 bg-rose-500/20 border-rose-300/45" },
                newyear: { label: "Happy New Year Special", cls: "text-yellow-200 bg-yellow-400/20 border-yellow-300/50" },
              };
              const activeFest = festMap[ft];
              return activeFest ? (
                <div className={`inline-block text-[9px] font-black uppercase tracking-[0.2em] border px-3 py-1 rounded-full ${activeFest.cls}`}>
                  {activeFest.label}
                </div>
              ) : (
                <span className="inline-block text-[9px] font-black uppercase tracking-[0.26em] text-yellow-400 bg-yellow-400/10 border border-yellow-400/25 px-3 py-1 rounded-full">
                  Connect With Us
                </span>
              );
            })()}
            {s.shopPhoto ? (
              <img
                src={s.shopPhoto}
                alt={displayShopName}
                className="w-20 h-20 mx-auto rounded-2xl object-cover border-2 border-yellow-400/55 shadow-[0_14px_30px_-8px_rgba(250,204,21,0.45)]"
              />
            ) : (
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-600 text-zinc-950 flex items-center justify-center text-xl font-black tracking-tight shadow-[0_14px_30px_-8px_rgba(250,204,21,0.55),inset_0_1px_1px_rgba(255,255,255,0.65)]">
                {monogram}
              </div>
            )}
            <h1 className="text-2xl font-black tracking-tight leading-tight text-white">
              {displayShopName}
            </h1>
            {s.tagline && <p className="text-xs font-medium text-zinc-400">{s.tagline}</p>}
          </div>
        </div>

        {/* 3D Smart Google Review Panel */}
        <div className={`rounded-[28px] p-5 space-y-3.5 ${card3D}`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black tracking-tight text-white">Rate Your Experience</h2>
              <p className="text-[11px] text-zinc-400">Select stars and post on Google</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = generateSmartReview({
                    shopName: displayShopName,
                    category: s.businessCategory,
                    specialty: s.specialty,
                    area: s.area,
                    stars,
                    lang: reviewLang,
                    tone: (s.reviewTone as ReviewTone) || "natural",
                    avoid: reviewText,
                  });
                  setReviewText(next);
                  showMsg("New natural review generated");
                }}
                className="bg-[#090d1a] border border-yellow-400/35 hover:border-yellow-300 rounded-xl px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-yellow-300 active:scale-95 transition"
              >
                New Draft
              </button>
              <select
                value={reviewLang}
                onChange={(e) => setReviewLang(e.target.value as ReviewLang)}
                className="bg-[#090d1a] border border-yellow-400/35 rounded-xl px-2 py-1.5 text-[11px] font-bold text-yellow-300 outline-none"
              >
                <option value="mr">मराठी</option>
                <option value="hi">हिंदी</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 py-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStars(n)}
                className="p-1.5 rounded-xl bg-[#0b0b0e] border border-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] active:scale-90 transition"
                aria-label={`${n} star`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className={`w-7 h-7 transition-all ${
                    n <= stars
                      ? "text-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.55)]"
                      : "text-zinc-700"
                  }`}
                  fill="currentColor"
                >
                  <path d="M12 2.5l2.9 6.1 6.7.9-4.9 4.7 1.2 6.6L12 17.6 6.1 20.8l1.2-6.6-4.9-4.7 6.7-.9L12 2.5z" />
                </svg>
              </button>
            ))}
          </div>

          {/* Quick 1-Tap Ready-Made Review Prompts */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS[reviewLang].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={async () => {
                  const t = chip.text(displayShopName || "this place");
                  setReviewText(t);
                  try {
                    await navigator.clipboard.writeText(t);
                    showMsg("Prompt selected & copied");
                  } catch {}
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-500/15 hover:bg-yellow-400/20 text-amber-100 border border-yellow-400/30 active:scale-95 transition"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            className="w-full bg-[#090d1a]/90 border border-white/[0.08] focus:border-yellow-400/60 rounded-2xl p-3.5 text-xs text-zinc-100 leading-relaxed outline-none resize-none shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)]"
          />

          {stars <= 3 ? (
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-amber-200/90 text-center">
                Tell us how we can improve — send directly to the owner
              </p>
              <button
                type="button"
                onClick={handleSendPrivateFeedback}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-emerald-400 to-green-600 text-zinc-950 font-black text-xs tracking-[0.12em] uppercase shadow-[0_14px_30px_-8px_rgba(16,185,129,0.45)] active:scale-[0.98] transition"
              >
                Send Private Feedback on WhatsApp
              </button>
              {revHref && (
                <button
                  type="button"
                  onClick={handleReadyToReview}
                  className="w-full text-center text-[10px] font-bold text-zinc-400 hover:text-yellow-300 underline underline-offset-4 pt-0.5 transition"
                >
                  Or post publicly on Google
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleReadyToReview}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-500 text-zinc-950 font-black text-xs tracking-[0.14em] uppercase shadow-[0_14px_30px_-8px_rgba(250,204,21,0.55),inset_0_1px_0_rgba(255,255,255,0.65)] active:scale-[0.98] transition"
            >
              Copy & Open Google Review
            </button>
          )}
        </div>

        {/* 3D Glass Social Action Deck (Pure SVG Brand Logos, Zero Emojis) */}
        <div className="space-y-2.5">
          {igHref && (
            <a
              href={igHref}
              onClick={() => trackClick("instagram")}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between w-full px-4 py-3.5 rounded-2xl bg-gradient-to-b from-[#1c233a]/90 to-[#101526]/95 backdrop-blur-md border border-white/[0.09] hover:border-pink-500/50 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)] active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center shadow-lg">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-white">Instagram</span>
              </span>
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-zinc-500 group-hover:text-yellow-400 transition" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </a>
          )}

          {waHref && (
            <a
              href={waHref}
              onClick={() => trackClick("whatsapp")}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between w-full px-4 py-3.5 rounded-2xl bg-gradient-to-b from-[#1c233a]/90 to-[#101526]/95 backdrop-blur-md border border-white/[0.09] hover:border-emerald-500/50 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)] active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-lg">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-white">WhatsApp</span>
              </span>
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-zinc-500 group-hover:text-yellow-400 transition" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </a>
          )}

          {ytHref && (
            <a
              href={ytHref}
              onClick={() => trackClick("youtube")}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between w-full px-4 py-3.5 rounded-2xl bg-gradient-to-b from-[#1c233a]/90 to-[#101526]/95 backdrop-blur-md border border-white/[0.09] hover:border-red-500/50 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)] active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-700 flex items-center justify-center shadow-lg">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="currentColor">
                    <path d="M9.5 7.5l7.5 4.5-7.5 4.5V7.5z" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-white">YouTube</span>
              </span>
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-zinc-500 group-hover:text-yellow-400 transition" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </a>
          )}

          {fbHref && (
            <a
              href={fbHref}
              onClick={() => trackClick("facebook")}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between w-full px-4 py-3.5 rounded-2xl bg-gradient-to-b from-[#1c233a]/90 to-[#101526]/95 backdrop-blur-md border border-white/[0.09] hover:border-blue-500/50 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.1)] active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 flex items-center justify-center shadow-lg">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="currentColor">
                    <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H7v3h3v6h3v-6h3l1-3h-4v-2c0-.6.4-1 1-1z" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-white">Facebook</span>
              </span>
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-zinc-500 group-hover:text-yellow-400 transition" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </a>
          )}
        </div>

        {/* PRO Digital Stamp / Loyalty Card */}
        {s.stampEnabled && String(s.stampReward || "").trim() && (() => {
          const target = Math.max(3, Math.min(15, Number(s.stampTarget || 5)));
          const filled = Math.min(target, stampCount);
          const unlocked = filled >= target;
          const cooldownMs = 4 * 60 * 60 * 1000;
          const remainingMs = Math.max(0, stampLastAt + cooldownMs - Date.now());
          const canStamp = !unlocked && remainingMs === 0;
          const saveStamp = (nextCount: number, nextTime: number) => {
            setStampCount(nextCount);
            setStampLastAt(nextTime);
            try {
              localStorage.setItem(`tp_stamp_${rawId}`, JSON.stringify({ count: nextCount, lastAt: nextTime }));
            } catch {}
          };
          return (
            <div className={`rounded-[28px] p-5 space-y-3.5 border-yellow-400/30 ${card3D}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block text-[9px] font-black uppercase tracking-[0.2em] text-yellow-400 bg-yellow-400/10 border border-yellow-400/30 px-2.5 py-0.5 rounded-full">
                    Loyalty Card
                  </span>
                  <h3 className="text-sm font-black text-white mt-1.5">
                    {s.stampReward}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Collect {target} visit stamps to unlock this reward
                  </p>
                </div>
                <span className="text-xs font-black text-yellow-300 bg-[#090d1a] border border-yellow-400/35 px-2.5 py-1 rounded-xl tabular-nums">
                  {filled}/{target}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: target }, (_, idx) => {
                  const done = idx < filled;
                  return (
                    <div
                      key={idx}
                      className={`h-10 rounded-xl flex items-center justify-center text-xs font-black border transition-all ${
                        done
                          ? "bg-gradient-to-b from-yellow-300 to-amber-500 text-zinc-950 border-yellow-200 shadow-[0_6px_16px_-4px_rgba(250,204,21,0.5)]"
                          : "bg-[#090d1a] text-zinc-500 border-white/[0.08]"
                      }`}
                    >
                      {done ? "OK" : idx + 1}
                    </div>
                  );
                })}
              </div>

              {unlocked ? (
                <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-3 text-center space-y-2">
                  <p className="text-xs font-black text-emerald-300">
                    Reward Unlocked — Show at Counter
                  </p>
                  <div className="font-mono text-sm font-black tracking-widest text-yellow-300">
                    REWARD-{rawId}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      saveStamp(0, 0);
                      showMsg("Stamp card reset for next round");
                    }}
                    className="text-[10px] font-bold text-zinc-300 hover:text-white underline underline-offset-4"
                  >
                    Reset After Redeem
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canStamp}
                  onClick={() => {
                    saveStamp(filled + 1, Date.now());
                    showMsg(`Stamp ${filled + 1}/${target} added`);
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-b from-yellow-300 via-yellow-400 to-amber-500 text-zinc-950 font-black text-xs tracking-[0.12em] uppercase active:scale-[0.98] transition disabled:opacity-50"
                >
                  {canStamp ? "Collect Visit Stamp" : "Stamp Collected Today"}
                </button>
              )}
            </div>
          );
        })()}

        {/* Footer */}
        <div className="text-center pt-3 pb-4 space-y-2">
          <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-zinc-500">
            Powered by <span className="text-yellow-400">TablePe</span> • {rawId}
          </p>
          <a
            href="/card-admin"
            className="inline-block text-[10px] font-bold tracking-wider uppercase text-zinc-500 hover:text-yellow-400 underline underline-offset-4 transition"
          >
            Business Owner Login
          </a>
        </div>
      </div>
    </div>
  );
}
