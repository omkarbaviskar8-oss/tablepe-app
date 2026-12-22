"use client";

import { useEffect, useState } from "react";

export interface SocialPlatformItem {
  key: "instagram" | "whatsapp" | "facebook" | "x" | "youtube" | "review";
  name: string;
  handle?: string;
  icon: string;
  url: string;
  gradient: string;
  glow: string;
  btnClass: string;
  tagline: string;
}

function BrandLogo({ type, className = "w-7 h-7" }: { type: SocialPlatformItem["key"]; className?: string }) {
  if (type === "instagram") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    );
  }
  if (type === "whatsapp") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.68-1.41 1.31-1.95 1.39-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.26-.29.58-.36.77-.36h.55c.18 0 .42-.07.65.49.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.26.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
      </svg>
    );
  }
  if (type === "facebook") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor">
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
      </svg>
    );
  }
  if (type === "x") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (type === "youtube") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor">
        <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14C24 15.92 24 12 24 12s0-3.92-.5-5.8zM9.6 15.57V8.43L15.82 12 9.6 15.57z" />
      </svg>
    );
  }
  // Google Review crisp multicolor-friendly star/G icon
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14 2 9.27l7.1-1.01L12 2z" />
    </svg>
  );
}

const RIFT_BRAND: Record<
  SocialPlatformItem["key"],
  {
    baseBg: string;
    fullGradient: string;
    wordGradient: string;
    cardBg: string;
    glow: string;
    border: string;
    badge: string;
    riftLabel: string;
  }
> = {
  instagram: {
    baseBg: "#0b0410",
    fullGradient: "linear-gradient(135deg, #405de6 0%, #833ab4 32%, #e1306c 66%, #fcb045 100%)",
    wordGradient: "linear-gradient(90deg, #f472b6 0%, #fb7185 45%, #fde047 100%)",
    cardBg: "linear-gradient(135deg, #833ab4 0%, #e1306c 55%, #f77737 100%)",
    glow: "rgba(225,48,108,0.45)",
    border: "rgba(255,180,210,0.45)",
    badge: "rgba(0,0,0,0.28)",
    riftLabel: "Instagram",
  },
  whatsapp: {
    baseBg: "#030c09",
    fullGradient: "linear-gradient(135deg, #064e3b 0%, #075e54 35%, #128c7e 68%, #25d366 100%)",
    wordGradient: "linear-gradient(90deg, #34d399 0%, #25d366 55%, #bef264 100%)",
    cardBg: "linear-gradient(135deg, #075e54 0%, #128c7e 55%, #25d366 100%)",
    glow: "rgba(37,211,102,0.42)",
    border: "rgba(134,239,172,0.45)",
    badge: "rgba(0,0,0,0.28)",
    riftLabel: "WhatsApp",
  },
  facebook: {
    baseBg: "#030816",
    fullGradient: "linear-gradient(135deg, #172554 0%, #1d4ed8 42%, #1877f2 72%, #38bdf8 100%)",
    wordGradient: "linear-gradient(90deg, #60a5fa 0%, #38bdf8 55%, #e0f2fe 100%)",
    cardBg: "linear-gradient(135deg, #1e3a8a 0%, #1877f2 58%, #3b82f6 100%)",
    glow: "rgba(24,119,242,0.45)",
    border: "rgba(147,197,253,0.45)",
    badge: "rgba(0,0,0,0.28)",
    riftLabel: "Facebook",
  },
  x: {
    baseBg: "#000000",
    fullGradient: "linear-gradient(135deg, #09090b 0%, #27272a 50%, #71717a 100%)",
    wordGradient: "linear-gradient(90deg, #ffffff 0%, #d4d4d8 55%, #71717a 100%)",
    cardBg: "linear-gradient(135deg, #09090b 0%, #18181b 60%, #27272a 100%)",
    glow: "rgba(255,255,255,0.28)",
    border: "rgba(255,255,255,0.3)",
    badge: "rgba(255,255,255,0.16)",
    riftLabel: "X",
  },
  youtube: {
    baseBg: "#110305",
    fullGradient: "linear-gradient(135deg, #450a0a 0%, #b91c1c 45%, #ef4444 82%, #fda4af 100%)",
    wordGradient: "linear-gradient(90deg, #f87171 0%, #ef4444 55%, #fecaca 100%)",
    cardBg: "linear-gradient(135deg, #991b1b 0%, #dc2626 55%, #ef4444 100%)",
    glow: "rgba(239,68,68,0.48)",
    border: "rgba(252,165,165,0.45)",
    badge: "rgba(0,0,0,0.28)",
    riftLabel: "YouTube",
  },
  review: {
    baseBg: "#0d0902",
    fullGradient: "linear-gradient(135deg, #78350f 0%, #d97706 42%, #facc15 78%, #fef9c3 100%)",
    wordGradient: "linear-gradient(90deg, #facc15 0%, #fde047 55%, #fef9c3 100%)",
    cardBg: "linear-gradient(135deg, #f59e0b 0%, #fbbf24 55%, #fde047 100%)",
    glow: "rgba(250,204,21,0.5)",
    border: "rgba(254,240,138,0.8)",
    badge: "rgba(15,23,42,0.9)",
    riftLabel: "Review",
  },
};

interface SocialIntroSequenceProps {
  hotelName: string;
  themeColor?: string;
  platforms: SocialPlatformItem[];
  onResetMenu: () => void;
  onClose?: () => void;
}

export default function SocialIntroSequence({
  hotelName,
  platforms,
  onResetMenu,
  onClose,
}: SocialIntroSequenceProps) {
  const reviewItem = platforms.find((p) => p.key === "review") || null;
  const socialOnly = platforms.filter((p) => p.key !== "review");
  // step 0..platforms.length-1 => 3-shot RiftSplash match-cut for each chosen platform
  // step === platforms.length   => RiftSplash match-cut "Follow Us" finale
  // step === -1                 => All Social Links Hub (Google Review on top + brand cards below)
  const [step, setStep] = useState<number>(platforms.length > 0 ? 0 : -1);

  useEffect(() => {
    if (platforms.length === 0) {
      setStep(-1);
      return;
    }
    if (step < 0) return;
    // Tight 1.65s per app so end flows straight into next app's start seamlessly
    const ms = step === platforms.length ? 1750 : 1650;
    const t = setTimeout(() => {
      if (step < platforms.length) setStep(step + 1);
      else setStep(-1);
    }, ms);
    return () => clearTimeout(t);
  }, [step, platforms.length]);

  // Shared 3-shot RiftSplash CSS (end of Shot 3 zooms straight into next app's Shot 1!)
  const riftCss = `
    @keyframes srShot1 {
      0% { opacity: 0; transform: scale(1.6); }
      14% { opacity: 1; transform: scale(1.12); }
      32% { opacity: 1; transform: scale(1.0); }
      38% { opacity: 0; transform: scale(0.92); }
      100% { opacity: 0; }
    }
    @keyframes srShot2 {
      0%, 31% { opacity: 0; }
      37% { opacity: 1; }
      66% { opacity: 1; }
      72% { opacity: 0; }
      100% { opacity: 0; }
    }
    @keyframes srGlide {
      0%, 31% { transform: translateX(12%) scale(1.08); }
      72% { transform: translateX(-10%) scale(0.96); }
      100% { transform: translateX(-14%); }
    }
    @keyframes srShot3 {
      0%, 66% { opacity: 0; transform: scale(0.92); }
      74% { opacity: 1; transform: scale(1); }
      92% { opacity: 1; transform: scale(1.03); }
      100% { opacity: 0; transform: scale(1.18); }
    }
    @keyframes srSheen {
      0%, 68% { transform: translateX(-120%) skewX(-18deg); opacity: 0; }
      78% { opacity: 0.55; }
      96% { transform: translateX(140%) skewX(-18deg); opacity: 0; }
      100% { opacity: 0; }
    }
  `;

  // Phase 1: Exact RiftSplash 3-shot Match-Cut for each chosen platform
  if (step >= 0 && step < platforms.length) {
    const p = platforms[step];
    const rb = RIFT_BRAND[p.key];
    return (
      <div
        key={`rift-social-${p.key}-${step}`}
        className="fixed inset-0 z-[9999] overflow-hidden select-none"
        style={{ backgroundColor: rb.baseBg }}
      >
        <style>{riftCss}</style>

        {/* Skip button */}
        <button
          onClick={() => setStep(-1)}
          className="fixed top-5 right-5 z-[10000] bg-black/35 hover:bg-black/55 backdrop-blur-md text-white text-xs font-extrabold px-3.5 py-1.5 rounded-full border border-white/25 transition"
        >
          Skip →
        </button>

        {/* Progress segments */}
        <div className="fixed top-6 left-5 z-[10000] flex items-center gap-1.5">
          {platforms.map((pl, idx) => (
            <span
              key={pl.key}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === step ? "w-6 bg-white" : idx < step ? "w-2 bg-white/85" : "w-2 bg-white/30"
              }`}
            />
          ))}
          <span className="h-1.5 w-2 rounded-full bg-white/30" />
        </div>

        {/* Shot 1: Dark base + huge zoomed gradient letters */}
        <div
          className="absolute inset-0 flex items-center justify-center overflow-hidden"
          style={{ backgroundColor: rb.baseBg, animation: "srShot1 1.65s cubic-bezier(0.22,1,0.36,1) both" }}
        >
          <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 50%, ${rb.glow} 0%, rgba(0,0,0,0) 70%)` }} />
          <span
            className="font-black tracking-tighter whitespace-nowrap leading-none bg-clip-text text-transparent"
            style={{ backgroundImage: rb.wordGradient, fontSize: "clamp(5.2rem, 22vh, 13rem)" }}
          >
            {rb.riftLabel}
          </span>
        </div>

        {/* Shot 2: Full-bleed brand gradient cutout glide */}
        <div
          className="absolute inset-0 flex items-center justify-center overflow-hidden"
          style={{ background: rb.fullGradient, animation: "srShot2 1.65s linear both" }}
        >
          <span
            className="font-black tracking-tighter whitespace-nowrap leading-none"
            style={{ color: rb.baseBg, fontSize: "clamp(4.8rem, 20vh, 11rem)", animation: "srGlide 1.65s linear both" }}
          >
            {rb.riftLabel}
          </span>
        </div>

        {/* Shot 3: Crisp logo + gradient wordmark + diagonal sheen (match-cuts straight into next app!) */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-hidden"
          style={{ backgroundColor: rb.baseBg, animation: "srShot3 1.65s cubic-bezier(0.22,1,0.36,1) both" }}
        >
          <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 48%, ${rb.glow} 0%, rgba(0,0,0,0) 70%)` }} />
          <div
            className="relative w-20 h-20 rounded-3xl flex items-center justify-center text-white shadow-2xl border border-white/30"
            style={{ background: rb.cardBg }}
          >
            <BrandLogo type={p.key} className="w-10 h-10" />
          </div>
          <span
            className="relative font-black tracking-tight whitespace-nowrap leading-none bg-clip-text text-transparent"
            style={{ backgroundImage: rb.wordGradient, fontSize: "clamp(3rem, 13vw, 5.2rem)" }}
          >
            {p.name}
          </span>
          <span className="relative text-[11px] font-extrabold tracking-[0.22em] uppercase text-white/80">
            {hotelName}
          </span>
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0) 100%)",
              animation: "srSheen 1.65s ease-in-out both",
            }}
          />
        </div>
      </div>
    );
  }

  // Phase 2: Exact RiftSplash 3-shot Match-Cut finale for "Follow Us"
  if (step === platforms.length) {
    return (
      <div
        key="rift-follow-finale"
        className="fixed inset-0 z-[9999] overflow-hidden select-none"
        style={{ backgroundColor: "#060b18" }}
      >
        <style>{riftCss}</style>

        <button
          onClick={() => setStep(-1)}
          className="fixed top-5 right-5 z-[10000] bg-black/35 hover:bg-black/55 backdrop-blur-md text-white text-xs font-extrabold px-3.5 py-1.5 rounded-full border border-white/25 transition"
        >
          Skip →
        </button>

        {/* Shot 1 */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ backgroundColor: "#060b18", animation: "srShot1 1.75s cubic-bezier(0.22,1,0.36,1) both" }}
        >
          <span
            className="font-black tracking-tighter whitespace-nowrap leading-none bg-clip-text text-transparent"
            style={{
              backgroundImage: "linear-gradient(90deg, #f472b6 0%, #facc15 50%, #34d399 100%)",
              fontSize: "clamp(5.2rem, 22vh, 13rem)",
            }}
          >
            Follow
          </span>
        </div>

        {/* Shot 2 */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{
            background: "linear-gradient(135deg, #3730a3 0%, #9333ea 35%, #ec4899 70%, #facc15 100%)",
            animation: "srShot2 1.75s linear both",
          }}
        >
          <span
            className="font-black tracking-tighter whitespace-nowrap leading-none"
            style={{ color: "#060b18", fontSize: "clamp(4.8rem, 20vh, 11rem)", animation: "srGlide 1.75s linear both" }}
          >
            Follow Us
          </span>
        </div>

        {/* Shot 3 */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-4"
          style={{ backgroundColor: "#060b18", animation: "srShot3 1.75s cubic-bezier(0.22,1,0.36,1) both" }}
        >
          <div className="flex items-center gap-2.5">
            {platforms.slice(0, 5).map((pl) => (
              <span
                key={pl.key}
                className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-xl border border-white/25"
                style={{ background: RIFT_BRAND[pl.key].cardBg }}
              >
                <BrandLogo type={pl.key} className="w-5 h-5" />
              </span>
            ))}
          </div>
          <span
            className="font-black tracking-tight whitespace-nowrap leading-none bg-clip-text text-transparent"
            style={{
              backgroundImage: "linear-gradient(90deg, #fef08a 0%, #f472b6 50%, #34d399 100%)",
              fontSize: "clamp(3rem, 13vw, 5.2rem)",
            }}
          >
            Follow Us!
          </span>
          <span className="text-xs font-extrabold text-amber-200 tracking-wide">
            {hotelName} • रिव्ह्यू द्या आणि फॉलो करा
          </span>
        </div>
      </div>
    );
  }

  // Phase 3: Clean All Social Links Hub — classic crisp Google Review on TOP + real brand cards below
  return (
    <div
      className="fixed inset-0 z-[9998] overflow-y-auto text-white px-4 py-8 flex flex-col items-center justify-between"
      style={{
        background: "radial-gradient(circle at 50% 0%, #1e293b 0%, #090d16 48%, #030712 100%)",
      }}
    >
      <div className="w-full max-w-md space-y-4 my-auto">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 text-amber-300 text-[11px] font-black px-3 py-1 rounded-full">
            ✨ {hotelName}
          </div>
          <h2 className="text-2xl font-black tracking-tight">आमच्याशी जोडले राहा!</h2>
          <p className="text-xs text-slate-400">
            प्रत्येक कार्डवर टॅप करून रिव्ह्यू द्या किंवा थेट फॉलो करा.
          </p>
        </div>

        {/* Classic, clean, unmistakable Google Review button at TOP */}
        {reviewItem && (
          <a
            href={reviewItem.url}
            target="_blank"
            rel="noreferrer"
            className="block w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-4 px-4 rounded-2xl text-base text-center shadow-2xl border-2 border-amber-200 transition-transform active:scale-[0.98]"
          >
            ⭐ Google वर Review द्या
          </a>
        )}

        {/* Real vector SVG logo + matching brand-gradient social link cards below */}
        {socialOnly.length > 0 && (
          <div className="space-y-2.5 pt-1">
            {socialOnly.map((p) => {
              const rb = RIFT_BRAND[p.key];
              return (
                <a
                  key={p.key}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl text-white shadow-xl transition-transform active:scale-[0.98]"
                  style={{
                    background: rb.cardBg,
                    border: `1px solid ${rb.border}`,
                    boxShadow: `0 10px 24px -10px ${rb.glow}`,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-2xl bg-black/20 backdrop-blur-sm flex items-center justify-center shrink-0 border border-white/25">
                      <BrandLogo type={p.key} className="w-6 h-6 text-white" />
                    </span>
                    <div className="text-left min-w-0">
                      <div className="font-black text-sm leading-tight truncate">{p.name}</div>
                      <div className="text-[11px] opacity-90 truncate">{p.tagline}</div>
                    </div>
                  </div>
                  <span
                    className="shrink-0 text-white font-black text-xs px-3 py-1.5 rounded-xl border border-white/20"
                    style={{ background: rb.badge }}
                  >
                    Follow →
                  </span>
                </a>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-center gap-5 pt-2">
          <button
            onClick={() => setStep(0)}
            className="text-xs font-bold text-amber-300 hover:text-amber-200 py-1"
          >
            🔁 इंट्रो पुन्हा पहा
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="text-xs font-bold text-slate-400 hover:text-white py-1"
            >
              ← बिलावर परत जा
            </button>
          )}
        </div>
      </div>

      {/* Bottom Reset Menu button */}
      <div className="w-full max-w-md pt-6 pb-2">
        <button
          onClick={onResetMenu}
          className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black py-3.5 rounded-2xl text-sm shadow-xl active:scale-[0.98] transition"
        >
          🔄 मेनूवर परत जा (Reset Menu)
        </button>
      </div>
    </div>
  );
}
