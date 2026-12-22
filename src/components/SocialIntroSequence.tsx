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

interface SocialIntroSequenceProps {
  hotelName: string;
  themeColor?: string;
  platforms: SocialPlatformItem[];
  onResetMenu: () => void;
  onClose?: () => void;
}

export default function SocialIntroSequence({
  hotelName,
  themeColor = "#ec4899",
  platforms,
  onResetMenu,
  onClose,
}: SocialIntroSequenceProps) {
  const reviewItem = platforms.find((p) => p.key === "review") || null;
  const socialOnly = platforms.filter((p) => p.key !== "review");
  // step 0..platforms.length-1 => each chosen platform's themed intro
  // step === platforms.length   => dedicated animated "FOLLOW US!" intro
  // step === -1                 => All Social Links Hub + bottom Reset Menu
  const [step, setStep] = useState<number>(platforms.length > 0 ? 0 : -1);

  useEffect(() => {
    if (platforms.length === 0) {
      setStep(-1);
      return;
    }
    if (step < 0) return;

    const duration = step === platforms.length ? 1300 : 1100;
    const t = setTimeout(() => {
      if (step < platforms.length) {
        setStep(step + 1);
      } else {
        setStep(-1);
      }
    }, duration);
    return () => clearTimeout(t);
  }, [step, platforms.length]);

  // Phase 1: Back-to-back themed RiftSplash-style intro for each chosen platform ONLY
  if (step >= 0 && step < platforms.length) {
    const p = platforms[step];
    return (
      <div
        key={`intro-${p.key}-${step}`}
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none text-white"
        style={{ background: p.gradient }}
      >
        <style>{`
          @keyframes tpSocialZoom {
            0% { transform: scale(0.45) translateY(20px); opacity: 0; }
            35% { transform: scale(1.06) translateY(0); opacity: 1; }
            75% { transform: scale(1.0) translateY(0); opacity: 1; }
            100% { transform: scale(1.22) translateY(-10px); opacity: 0; }
          }
          @keyframes tpSocialRing {
            0% { transform: scale(0.7); opacity: 0.7; }
            100% { transform: scale(1.9); opacity: 0; }
          }
          @keyframes tpFollowPop {
            0% { transform: scale(0.5); opacity: 0; }
            45% { transform: scale(1.12); opacity: 1; }
            70% { transform: scale(0.98); opacity: 1; }
            100% { transform: scale(1.05); opacity: 1; }
          }
        `}</style>

        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 48%, ${p.glow} 0%, rgba(0,0,0,0) 68%)`,
          }}
        />

        <button
          onClick={() => setStep(-1)}
          className="absolute top-5 right-5 z-10 bg-black/30 hover:bg-black/50 backdrop-blur-md text-white/95 text-xs font-extrabold px-3.5 py-1.5 rounded-full border border-white/25 transition"
        >
          Skip →
        </button>

        {/* Progress dots (platforms + follow step) */}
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
              className="absolute w-28 h-28 rounded-full border-2 border-white/60"
              style={{ animation: "tpSocialRing 1s ease-out infinite" }}
            />
            <div className="relative w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-xl border border-white/40 shadow-2xl flex items-center justify-center text-5xl">
              {p.icon}
            </div>
          </div>
          <h2 className="text-4xl sm:text-5xl font-black tracking-tight drop-shadow-2xl">
            {p.name}
          </h2>
          <p className="text-sm font-bold text-white/95 bg-black/20 px-4 py-1 rounded-full">
            {p.tagline}
          </p>
        </div>

        <p className="absolute bottom-8 text-[11px] font-extrabold tracking-[0.22em] uppercase text-white/80">
          {hotelName}
        </p>
      </div>
    );
  }

  // Phase 2: Dedicated animated "FOLLOW US!" celebration intro right after all chosen apps
  if (step === platforms.length) {
    return (
      <div
        key="intro-follow"
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none text-white"
        style={{
          background: "radial-gradient(circle at 50% 40%, #ec4899 0%, #6d28d9 48%, #09070f 100%)",
        }}
      >
        <style>{`
          @keyframes tpFollowBounce {
            0%, 100% { transform: translateY(0) scale(1); }
            50% { transform: translateY(-10px) scale(1.08); }
          }
          @keyframes tpFollowReveal {
            0% { transform: scale(0.45); opacity: 0; }
            40% { transform: scale(1.1); opacity: 1; }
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
          <div className="flex items-center gap-2 text-4xl" style={{ animation: "tpFollowBounce 0.65s ease-in-out infinite" }}>
            <span>❤️</span>
            <span>🔔</span>
            <span>⭐</span>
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

  // Phase 3: All Social Links Hub (Google Review pinned on TOP + social links below, themed to hotel brand color)
  return (
    <div
      className="fixed inset-0 z-[9998] overflow-y-auto text-white px-4 py-8 flex flex-col items-center justify-between"
      style={{
        background: `linear-gradient(165deg, ${themeColor} 0%, #0f172a 48%, #020617 100%)`,
      }}
    >
      <div className="w-full max-w-md space-y-5 my-auto">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-black px-3 py-1 rounded-full">
            ✨ {hotelName}
          </div>
          <h2 className="text-2xl font-black tracking-tight">आमच्याशी जोडले राहा!</h2>
          <p className="text-xs text-slate-400">
            खालील कोणत्याही अकाउंटवर टॅप करून फॉलो करा किंवा तुमचा रिव्ह्यू द्या.
          </p>
        </div>

        {reviewItem && (
          <a
            href={reviewItem.url}
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between gap-3 px-4 py-4 rounded-2xl border-2 border-amber-200/80 shadow-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-12 h-12 rounded-xl bg-slate-950/15 flex items-center justify-center text-3xl shrink-0">
                ⭐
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

        {socialOnly.length > 0 && (
          <div className="space-y-2.5 pt-1">
            {socialOnly.map((p) => (
              <a
                key={p.key}
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-white/15 shadow-lg transition-transform active:scale-[0.98] ${p.btnClass}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-xl bg-black/20 flex items-center justify-center text-2xl shrink-0">
                    {p.icon}
                  </span>
                  <div className="text-left min-w-0">
                    <div className="font-black text-sm leading-tight truncate">{p.name}</div>
                    <div className="text-[11px] opacity-90 truncate">{p.tagline}</div>
                  </div>
                </div>
                <span className="shrink-0 bg-white/20 text-white font-black text-xs px-3 py-1.5 rounded-xl">
                  Follow →
                </span>
              </a>
            ))}
          </div>
        )}

        <div className="flex items-center justify-center gap-4 pt-1">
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
      <div className="w-full max-w-md pt-6 pb-2 space-y-2">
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
