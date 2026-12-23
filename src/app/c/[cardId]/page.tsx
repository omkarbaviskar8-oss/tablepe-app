"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type ReviewLang = "mr" | "hi" | "en";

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
    if (stars >= 5) return `${name} येथील सेवा आणि अनुभव खूप छान होता! स्टाफ नम्र आहे आणि सगळी व्यवस्था एकदम उत्तम होती. नक्कीच पुन्हा भेट देईन!`;
    if (stars === 4) return `${name} चा अनुभव चांगला होता. सेवा आणि वातावरण आवडले. अजून थोडी सुधारणा झाल्यास उत्तम!`;
    if (stars === 3) return `${name} चा अनुभव ठीक-ठाक होता. सेवा अजून चांगली होऊ शकते.`;
    return `${name} मधील अनुभवामध्ये सुधारणा करण्याची गरज आहे.`;
  }
  if (lang === "hi") {
    if (stars >= 5) return `${name} में मेरा अनुभव बहुत शानदार रहा! सर्विस तेज़ और स्टाफ़ बहुत अच्छा है। ज़रूर दोबारा आना चाहूंगा!`;
    if (stars === 4) return `${name} का अनुभव अच्छा रहा। सर्विस और माहौल पसंद आया।`;
    if (stars === 3) return `${name} का अनुभव ठीक-ठाक था। सर्विस और बेहतर हो सकती है।`;
    return `${name} में सर्विस बेहतर करने की ज़रूरत है।`;
  }
  if (stars >= 5) return `Had an amazing experience at ${name}! Friendly staff, great service, and super smooth visit. Highly recommended!`;
  if (stars === 4) return `Really good experience at ${name}. Nice service and welcoming atmosphere. Will visit again!`;
  if (stars === 3) return `Decent experience at ${name}. Service was okay, with room for a bit of improvement.`;
  return `My visit to ${name} could have been better. Hope the service improves.`;
}

function isTrialExpired(row: any): boolean {
  if (!row) return false;
  if (row.plan === "pro" || row.plan === "basic") return false;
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

  const [reviewLang, setReviewLang] = useState<ReviewLang>("mr");
  const [stars, setStars] = useState<number>(5);
  const [reviewText, setReviewText] = useState("");

  const scanCountedRef = useRef(false);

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
      const { data, error } = await supabase.from("hotels").select("*").eq("id", rowId).maybeSingle();
      if (error || !data || data.settings?.portalType !== "social_card") {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setCardRow(data);
      const s = data.settings || {};
      if (s.claimed && data.active_by_admin !== false && !scanCountedRef.current && typeof window !== "undefined") {
        scanCountedRef.current = true;
        const skey = `tp_card_scan_${rawId}`;
        if (!sessionStorage.getItem(skey)) {
          sessionStorage.setItem(skey, "1");
          supabase
            .from("hotels")
            .update({ settings: { ...s, scans: Number(s.scans || 0) + 1 } })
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

  useEffect(() => {
    if (displayShopName) {
      setReviewText(buildReviewDraft(displayShopName, stars, reviewLang));
    }
  }, [displayShopName, stars, reviewLang]);

  const igHref = useMemo(() => normalizeInstagram(String(s.instagram || "")), [s.instagram]);
  const waHref = useMemo(() => normalizeWhatsApp(String(s.whatsapp || "")), [s.whatsapp]);
  const ytHref = useMemo(() => normalizeUrl(String(s.youtube || "")), [s.youtube]);
  const fbHref = useMemo(() => normalizeUrl(String(s.facebook || "")), [s.facebook]);
  const revHref = useMemo(() => normalizeUrl(String(s.reviewUrl || "")), [s.reviewUrl]);
  const cleanUpi = String(s.upiId || "").trim();
  const upiHref = cleanUpi
    ? `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(displayShopName || "Shop")}&cu=INR`
    : "";

  async function handleReadyToReview() {
    if (reviewText.trim()) {
      try {
        await navigator.clipboard.writeText(reviewText.trim());
        showMsg("रिव्ह्यू कॉपी झाला! आता Paste करून पोस्ट करा ⭐");
      } catch {}
    }
    if (revHref) {
      setTimeout(() => window.open(revHref, "_blank", "noopener,noreferrer"), 350);
    } else {
      showMsg("Google Review लिंक अजून जोडलेली नाही");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-yellow-400 animate-pulse flex items-center justify-center text-zinc-950 font-black text-xl">
            TP
          </div>
          <p className="text-xs font-bold text-yellow-400/80">कार्ड उघडत आहे...</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-zinc-950 border border-yellow-400/30 rounded-3xl p-6 text-center space-y-3">
          <div className="text-4xl">🪪</div>
          <h1 className="text-lg font-black text-yellow-400">कार्ड सापडले नाही</h1>
          <p className="text-xs text-zinc-400">
            <span className="font-mono text-white">{rawId || "—"}</span> हा कोड अ‍ॅक्टिव्ह नाही.
          </p>
        </div>
      </div>
    );
  }

  // Unclaimed card -> send shopkeeper to the dedicated /card-admin app!
  if (!isClaimed) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-5">
        <div className="max-w-sm w-full bg-zinc-950 border-2 border-yellow-400 rounded-[30px] p-6 text-center space-y-4 shadow-[0_24px_70px_-20px_rgba(250,204,21,0.3)]">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-yellow-400 text-zinc-950 flex items-center justify-center text-3xl font-black">
            🎉
          </div>
          <div className="space-y-1">
            <span className="font-mono text-xs font-black bg-yellow-400/15 text-yellow-400 border border-yellow-400/30 px-2.5 py-0.5 rounded-full">
              {rawId}
            </span>
            <h1 className="text-xl font-black text-white pt-1">हे कार्ड अजून अ‍ॅक्टिव्ह नाही!</h1>
            <p className="text-xs text-zinc-400">
              तुम्ही दुकानदार असाल तर खालील बटण दाबून तुमच्या <span className="text-yellow-400 font-bold">1 महिना फ्री ट्रायल</span> सह कार्ड सुरू करा.
            </p>
          </div>
          <a
            href="/card-admin"
            className="block w-full py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 font-black text-sm shadow-lg transition active:scale-95"
          >
            ⚙️ कार्ड अ‍ॅक्टिव्ह करा (Admin App)
          </a>
          <p className="text-[10px] font-bold text-zinc-600">Powered by TablePe</p>
        </div>
      </div>
    );
  }

  // Admin paused or 1-month trial expired
  if (cardRow.active_by_admin === false || isTrialExpired(cardRow)) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-5">
        <div className="max-w-sm w-full bg-zinc-950 border border-yellow-400/40 rounded-[30px] p-6 text-center space-y-3">
          <div className="text-4xl">⏸️</div>
          <h1 className="text-lg font-black text-yellow-400">
            {cardRow.active_by_admin === false ? "हे कार्ड तात्पुरते बंद आहे" : "मोफत ट्रायल संपला आहे"}
          </h1>
          <p className="text-xs text-zinc-400">
            पुन्हा सुरू करण्यासाठी कृपया <span className="text-white font-bold">TablePe Admin</span> शी संपर्क साधा.
          </p>
          <p className="text-[10px] font-bold text-zinc-600 pt-2">Powered by TablePe • {rawId}</p>
        </div>
      </div>
    );
  }

  // LIVE YELLOW & BLACK CUSTOMER CARD
  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col items-center px-4 py-6">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 border border-yellow-400 text-yellow-300 text-xs font-black px-4 py-2.5 rounded-2xl shadow-2xl whitespace-nowrap">
          {toast}
        </div>
      )}

      <div className="w-full max-w-md space-y-4">
        {/* Yellow & Black Hero Header Card */}
        <div className="relative overflow-hidden bg-yellow-400 text-zinc-950 rounded-[30px] p-5 text-center space-y-2 shadow-[0_20px_50px_-15px_rgba(250,204,21,0.35)]">
          <div className="inline-block text-[10px] font-black uppercase tracking-[0.16em] bg-zinc-950 text-yellow-400 px-3 py-1 rounded-full">
            All-in-One Social Card
          </div>
          <div className="w-16 h-16 mx-auto rounded-2xl bg-zinc-950 text-yellow-400 flex items-center justify-center text-3xl shadow-lg">
            {s.emoji || "☕"}
          </div>
          <h1 className="text-2xl font-black tracking-tight leading-tight">{displayShopName}</h1>
          {s.tagline && <p className="text-xs font-bold text-zinc-900/75">{s.tagline}</p>}
        </div>

        {/* Smart Google Review Box */}
        <div className="bg-zinc-950 border border-yellow-400/35 rounded-[26px] p-4 space-y-3 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-white">तुमचा अनुभव कसा वाटला?</h2>
              <p className="text-[10px] text-zinc-400">स्टार निवडा आणि तयार रिव्ह्यू पोस्ट करा</p>
            </div>
            <select
              value={reviewLang}
              onChange={(e) => setReviewLang(e.target.value as ReviewLang)}
              className="bg-zinc-900 border border-yellow-400/40 rounded-xl px-2 py-1 text-[11px] font-bold text-yellow-300 outline-none"
            >
              <option value="mr">मराठी</option>
              <option value="hi">हिंदी</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="flex items-center justify-center gap-2 py-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStars(n)}
                className={`text-3xl transition-transform active:scale-90 ${
                  n <= stars ? "scale-110" : "opacity-20 grayscale"
                }`}
              >
                ⭐
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 focus:border-yellow-400 rounded-2xl p-3 text-xs text-zinc-100 leading-relaxed outline-none resize-none"
          />

          <button
            type="button"
            onClick={handleReadyToReview}
            className="w-full py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 font-black text-sm shadow-lg active:scale-95 transition"
          >
            ⭐ Copy & Open Google Review
          </button>
        </div>

        {/* All-in-One Action Buttons */}
        <div className="space-y-2.5">
          {igHref && (
            <a
              href={igHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between w-full px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] text-white font-black text-sm shadow-lg active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-3">
                <span className="text-lg">📸</span>
                <span>Instagram वर फॉलो करा</span>
              </span>
              <span>→</span>
            </a>
          )}

          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between w-full px-5 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-lg active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-3">
                <span className="text-lg">💬</span>
                <span>WhatsApp वर संपर्क साधा</span>
              </span>
              <span>→</span>
            </a>
          )}

          {cleanUpi && (
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-2 space-y-2">
              <a
                href={upiHref}
                className="flex items-center justify-between w-full px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm shadow active:scale-[0.98] transition"
              >
                <span className="flex items-center gap-2.5">
                  <span className="text-lg">₹</span>
                  <span>Pay via UPI (GPay / PhonePe / Paytm)</span>
                </span>
                <span>→</span>
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(cleanUpi);
                    showMsg(`UPI ID कॉपी झाला: ${cleanUpi} ✅`);
                  } catch {}
                }}
                className="w-full py-1 text-[11px] font-mono font-bold text-yellow-400 hover:text-yellow-300"
              >
                UPI ID: {cleanUpi} • कॉपी करा
              </button>
            </div>
          )}

          {ytHref && (
            <a
              href={ytHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between w-full px-5 py-3.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-black text-sm shadow-lg active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-3">
                <span className="text-lg">▶️</span>
                <span>YouTube चॅनेल पहा</span>
              </span>
              <span>→</span>
            </a>
          )}

          {fbHref && (
            <a
              href={fbHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between w-full px-5 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm shadow-lg active:scale-[0.98] transition"
            >
              <span className="flex items-center gap-3">
                <span className="text-lg">📘</span>
                <span>Facebook पेज पहा</span>
              </span>
              <span>→</span>
            </a>
          )}
        </div>

        {/* Footer */}
        <div className="text-center pt-2 pb-4 space-y-1.5">
          <p className="text-[10px] font-bold text-zinc-500">
            Powered by <span className="text-yellow-400">TablePe</span> • {rawId}
          </p>
          <a
            href="/card-admin"
            className="inline-block text-[10px] font-bold text-zinc-500 hover:text-yellow-400 underline underline-offset-2"
          >
            दुकानदार लॉगिन (Card Admin App)
          </a>
        </div>
      </div>
    </div>
  );
}
