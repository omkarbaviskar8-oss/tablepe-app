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
  // Google Review star logo
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14 2 9.27l7.1-1.01L12 2z" />
    </svg>
  );
}

const BRAND_THEME: Record<SocialPlatformItem["key"], { bg: string; cardBg: string; glow: string; border: string; badge: string }> = {
  instagram: {
    bg: "linear-gradient(135deg, #833ab4 0%, #c13584 35%, #fd1d1d 70%, #fcb045 100%)",
    cardBg: "linear-gradient(135deg, #833ab4 0%, #e1306c 55%, #f77737 100%)",
    glow: "rgba(252,176,69,0.5)",
    border: "rgba(255,180,210,0.45)",
    badge: "rgba(0,0,0,0.28)",
  },
  whatsapp: {
    bg: "linear-gradient(135deg, #075e54 0%, #128c7e 45%, #25d366 100%)",
    cardBg: "linear-gradient(135deg, #075e54 0%, #128c7e 55%, #25d366 100%)",
    glow: "rgba(37,211,102,0.5)",
    border: "rgba(134,239,172,0.45)",
    badge: "rgba(0,0,0,0.28)",
  },
  facebook: {
    bg: "linear-gradient(135deg, #0b1f5e 0%, #1877f2 55%, #38bdf8 100%)",
    cardBg: "linear-gradient(135deg, #1d4ed8 0%, #1877f2 60%, #3b82f6 100%)",
    glow: "rgba(56,189,248,0.48)",
    border: "rgba(147,197,253,0.45)",
    badge: "rgba(0,0,0,0.28)",
  },
  x: {
    bg: "linear-gradient(135deg, #000000 0%, #18181b 55%, #3f3f46 100%)",
    cardBg: "linear-gradient(135deg, #09090b 0%, #18181b 60%, #27272a 100%)",
    glow: "rgba(255,255,255,0.3)",
    border: "rgba(255,255,255,0.28)",
    badge: "rgba(255,255,255,0.16)",
  },
  youtube: {
    bg: "linear-gradient(135deg, #450a0a 0%, #b91c1c 48%, #ff0000 100%)",
    cardBg: "linear-gradient(135deg, #991b1b 0%, #dc2626 55%, #ef4444 100%)",
    glow: "rgba(255,0,0,0.48)",
    border: "rgba(252,165,165,0.45)",
    badge: "rgba(0,0,0,0.28)",
  },
  review: {
    bg: "linear-gradient(135deg, #78350f 0%, #d97706 45%, #facc15 100%)",
    cardBg: "linear-gradient(135deg, #f59e0b 0%, #fbbf24 55%, #fde047 100%)",
    glow: "rgba(250,204,21,0.55)",
    border: "rgba(254,240,138,0.75)",
    badge: "rgba(15,23,42,0.85)",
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
  const [step, setStep] = useState<number>(platforms.length > 0 ? 0 : -1);

  useEffect(() => {
    if (platforms.length === 0) {
      setStep(-1);
      return;
    }
    if (step < 0) return;
    const duration = step === platforms.length ? 1300 : 1100;
    const t = setTimeout(() => {
      if (step < platforms.length) setStep(step + 1);
      else setStep(-1);
    }, duration);
    return () => clearTimeout(t);
  }, [step, platforms.length]);

  // Phase 1: Back-to-back real logo + brand-gradient intro for each chosen platform
  if (step >= 0 && step < platforms.length) {
    const p = platforms[step];
    const bt = BRAND_THEME[p.key];
    return (
      <div
        key={`intro-${p.key}-${step}`}
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none text-white"
        style={{ background: bt.bg }}
      >
        <style>{`
          @keyframes tpSocialZoom {
            0% { transform: scale(0.45) translateY(20px); opacity: 0; }
            35% { transform: scale(1.06) translateY(0); opacity: 1; }
            75% { transform: scale(1.0) translateY(0); opacity: 1; }
            100% { transform: scale(1.2) translateY(-8px); opacity: 0; }
          }
          @keyframes tpSocialRing {
            0% { transform: scale(0.75); opacity: 0.75; }
            100% { transform: scale(1.85); opacity: 0; }
          }
        `}</style>

        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: `radial-gradient(circle at 50% 48%, ${bt.glow} 0%, rgba(0,0,0,0) 68%)` }}
        />

        <button
          onClick={() => setStep(-1)}
          className="absolute top-5 right-5 z-10 bg-black/30 hover:bg-black/50 backdrop-blur-md text-white/95 text-xs font-extrabold px-3.5 py-1.5 rounded-full border border-white/25 transition"
        >
          Skip →
        </button>

        <div className="absolute top-6 left-5 flex items-center gap-1.5">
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

        <div
          className="relative flex flex-col items-center gap-4 px-6 text-center"
          style={{ animation: "tpSocialZoom 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
        >
          <div className="relative flex items-center justify-center">
            <span
              className="absolute w-28 h-28 rounded-full border-2 border-white/65"
              style={{ animation: "tpSocialRing 1s ease-out infinite" }}
            />
            <div className="relative w-24 h-24 rounded-3xl bg-white/18 backdrop-blur-xl border border-white/40 shadow-2xl flex items-center justify-center text-white">
              <BrandLogo type={p.key} className="w-12 h-12 drop-shadow-xl" />
            </div>
          </div>
          <h2 className="text-4xl sm:text-5xl font-black tracking-tight drop-shadow-2xl">
            {p.name}
          </h2>
          <p className="text-sm font-bold text-white/95 bg-black/25 px-4 py-1 rounded-full">
            {p.tagline}
          </p>
        </div>

        <p className="absolute bottom-8 text-[11px] font-extrabold tracking-[0.22em] uppercase text-white/80">
          {hotelName}
        </p>
      </div>
    );
  }

  // Phase 2: Animated "FOLLOW US!" celebration beat
  if (step === platforms.length) {
    return (
      <div
        key="intro-follow"
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none text-white"
        style={{
          background: "radial-gradient(circle at 50% 42%, #e1306c 0%, #6d28d9 48%, #050816 100%)",
        }}
      >
        <style>{`
          @keyframes tpFollowBounce {
            0%, 100% { transform: translateY(0) scale(1); }
            50% { transform: translateY(-10px) scale(1.08); }
          }
          @keyframes tpFollowReveal {
            0% { transform: scale(0.45); opacity: 0; }
            40% { transform: scale(1.08); opacity: 1; }
            85% { transform: scale(1.0); opacity: 1; }
            100% { transform: scale(1.12); opacity: 0; }
          }
        `}</style>

        <button
          onClick={() => setStep(-1)}
          className="absolute top-5 right-5 z-10 bg-black/30 hover:bg-black/50 backdrop-blur-md text-white/95 text-xs font-extrabold px-3.5 py-1.5 rounded-full border border-white/25 transition"
        >
          Skip →
        </button>

        <div className="absolute top-6 left-5 flex items-center gap-1.5">
          {platforms.map((pl) => (
            <span key={pl.key} className="h-1.5 w-2 rounded-full bg-white/85" />
          ))}
          <span className="h-1.5 w-7 rounded-full bg-amber-300" />
        </div>

        <div
          className="relative flex flex-col items-center gap-4 px-6 text-center"
          style={{ animation: "tpFollowReveal 1.3s cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
        >
          <div className="flex items-center gap-3 text-white" style={{ animation: "tpFollowBounce 0.65s ease-in-out infinite" }}>
            {platforms.slice(0, 5).map((pl) => (
              <span key={pl.key} className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-xl border border-white/30" style={{ background: BRAND_THEME[pl.key].cardBg }}>
                <BrandLogo type={pl.key} className="w-6 h-6" />
              </span>
            ))}
          </div>
          <h2 className="text-5xl sm:text-6xl font-black tracking-tight bg-gradient-to-r from-amber-200 via-white to-pink-200 bg-clip-text text-transparent drop-shadow-2xl">
            FOLLOW US!
          </h2>
          <p className="text-base font-extrabold text-amber-200">
            आत्ताच फॉलो करा आणि रिव्ह्यू द्या ✨
          </p>
        </div>

        <p className="absolute bottom-8 text-[11px] font-extrabold tracking-[0.22em] uppercase text-white/80">
          {hotelName}
        </p>
      </div>
    );
  }

  // Phase 3: Premium dark luxury Hub — Google Review pinned on TOP + real logo & brand-matched gradient cards below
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
            प्रत्येक कार्डवर टॅप करून थेट फॉलो करा किंवा तुमचा रिव्ह्यू द्या.
          </p>
        </div>

        {/* Google Review pinned at TOP */}
        {reviewItem && (
          <a
            href={reviewItem.url}
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between gap-3 px-4 py-4 rounded-2xl shadow-2xl text-slate-950 transition-transform active:scale-[0.98]"
            style={{
              background: BRAND_THEME.review.cardBg,
              border: `1.5px solid ${BRAND_THEME.review.border}`,
              boxShadow: `0 12px 30px -10px ${BRAND_THEME.review.glow}`,
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-12 h-12 rounded-2xl bg-slate-950/15 flex items-center justify-center shrink-0">
                <BrandLogo type="review" className="w-7 h-7 text-slate-950" />
              </span>
              <div className="text-left min-w-0">
                <div className="font-black text-base leading-tight truncate">Google Review द्या</div>
                <div className="text-[11px] font-bold opacity-85 truncate">तुमचा 5-स्टार अनुभव नक्की शेअर करा!</div>
              </div>
            </div>
            <span className="shrink-0 bg-slate-950 text-amber-300 font-black text-xs px-3 py-1.5 rounded-xl">
              Review →
            </span>
          </a>
        )}

        {/* Brand-matched gradient cards with REAL vector logos */}
        {socialOnly.length > 0 && (
          <div className="space-y-2.5 pt-1">
            {socialOnly.map((p) => {
              const bt = BRAND_THEME[p.key];
              return (
                <a
                  key={p.key}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl text-white shadow-xl transition-transform active:scale-[0.98]"
                  style={{
                    background: bt.cardBg,
                    border: `1px solid ${bt.border}`,
                    boxShadow: `0 10px 24px -10px ${bt.glow}`,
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
                    style={{ background: bt.badge }}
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
