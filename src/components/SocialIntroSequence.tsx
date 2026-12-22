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
  const [step, setStep] = useState<number>(platforms.length > 0 ? 0 : -1);
  // step >= 0 && step < platforms.length => playing that platform intro
  // step === -1 => showing All Social Links Hub

  useEffect(() => {
    if (platforms.length === 0) {
      setStep(-1);
      return;
    }
    if (step < 0 || step >= platforms.length) return;
    const t = setTimeout(() => {
      if (step + 1 < platforms.length) {
        setStep(step + 1);
      } else {
        setStep(-1);
      }
    }, 1050);
    return () => clearTimeout(t);
  }, [step, platforms.length]);

  // Phase 1: Back-to-back themed intro splashes for every enabled app
  if (step >= 0 && step < platforms.length) {
    const p = platforms[step];
    return (
      <div
        key={`intro-${p.key}-${step}`}
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none text-white"
        style={{ background: p.gradient }}
      >
        {/* Ambient radial glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${p.glow} 0%, rgba(0,0,0,0) 68%)`,
          }}
        />

        {/* Skip button */}
        <button
          onClick={() => setStep(-1)}
          className="absolute top-5 right-5 z-10 bg-black/30 hover:bg-black/50 backdrop-blur-md text-white/90 text-xs font-extrabold px-3.5 py-1.5 rounded-full border border-white/25 transition"
        >
          Skip →
        </button>

        {/* Progress dots */}
        <div className="absolute top-6 left-5 flex items-center gap-1.5">
          {platforms.map((pl, idx) => (
            <span
              key={pl.key}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === step
                  ? "w-6 bg-white"
                  : idx < step
                  ? "w-2 bg-white/80"
                  : "w-2 bg-white/30"
              }`}
            />
          ))}
        </div>

        {/* Center animated wordmark */}
        <div className="relative flex flex-col items-center gap-3 px-6 text-center animate-[pulse_0.9s_ease-in-out_infinite]">
          <div className="w-24 h-24 rounded-3xl bg-white/15 backdrop-blur-xl border border-white/30 shadow-2xl flex items-center justify-center text-5xl">
            {p.icon}
          </div>
          <h2 className="text-4xl sm:text-5xl font-black tracking-tight drop-shadow-xl">
            {p.name}
          </h2>
          <p className="text-sm font-bold text-white/90 tracking-wide">
            {p.tagline}
          </p>
        </div>

        <p className="absolute bottom-8 text-[11px] font-extrabold tracking-[0.2em] uppercase text-white/75">
          {hotelName}
        </p>
      </div>
    );
  }

  // Phase 2: All Social Links Hub + bottom Reset Menu button
  return (
    <div className="fixed inset-0 z-[9998] overflow-y-auto bg-gradient-to-b from-slate-950 via-slate-900 to-black text-white px-4 py-8 flex flex-col items-center justify-between">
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

        <div className="space-y-2.5">
          {platforms.map((p) => (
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
                Open →
              </span>
            </a>
          ))}
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="w-full text-center text-xs font-bold text-slate-400 hover:text-white py-1"
          >
            ← बिलावर परत जा
          </button>
        )}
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
