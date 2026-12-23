"use client";

import React, { useEffect, useState } from "react";

interface CardRiftIntroProps {
  shopName: string;
  emoji?: string;
  cardCode: string;
  onDone: () => void;
}

export default function CardRiftIntro({ shopName, emoji = "☕", cardCode, onDone }: CardRiftIntroProps) {
  const [beat, setBeat] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    const t1 = setTimeout(() => setBeat(1), 1250); // Beat 2: RATE • FOLLOW • CHAT
    const t2 = setTimeout(() => setBeat(2), 2550); // Beat 3: WELCOME TO [SHOP]
    const t3 = setTimeout(() => setBeat(3), 3850); // Smooth fade out
    const t4 = setTimeout(() => onDone(), 4250);   // Done
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#070709] text-white flex flex-col items-center justify-center overflow-hidden transition-opacity duration-400 ${
        beat === 3 ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Inline scoped keyframes for fresh laser-scan & kinetic Rift cuts */}
      <style>{`
        @keyframes tpLaserSweep {
          0% { transform: translateY(-48vh); opacity: 0; }
          18% { opacity: 1; }
          82% { opacity: 1; }
          100% { transform: translateY(48vh); opacity: 0; }
        }
        @keyframes tpBracketLock {
          0% { transform: scale(1.38); opacity: 0; }
          60% { transform: scale(0.96); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes tpPunchIn {
          0% { transform: scale(0.76) translateY(14px); opacity: 0; letter-spacing: 0.35em; }
          65% { transform: scale(1.03) translateY(0); opacity: 1; letter-spacing: 0.08em; }
          100% { transform: scale(1) translateY(0); opacity: 1; letter-spacing: 0.06em; }
        }
        @keyframes tpSliceIn {
          0% { clip-path: inset(0 100% 0 0); transform: translateX(-18px); opacity: 0; }
          100% { clip-path: inset(0 0 0 0); transform: translateX(0); opacity: 1; }
        }
        @keyframes tpPopDot {
          0% { transform: scale(0.6); opacity: 0; }
          70% { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      {/* Ambient golden glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            beat === 1
              ? "radial-gradient(circle at 50% 50%, rgba(250,204,21,0.38) 0%, transparent 58%)"
              : "radial-gradient(circle at 50% 45%, rgba(250,204,21,0.22) 0%, transparent 62%)",
          transition: "background 450ms ease",
        }}
      />

      {/* Sweeping yellow laser scan line */}
      {beat === 0 && (
        <div
          className="pointer-events-none absolute left-0 right-0 h-[3px] bg-yellow-400 shadow-[0_0_24px_6px_rgba(250,204,21,0.85)]"
          style={{ animation: "tpLaserSweep 1.15s ease-in-out forwards" }}
        />
      )}

      {/* Locking cyber corner brackets */}
      <div
        className="pointer-events-none relative w-[290px] h-[290px] sm:w-[340px] sm:h-[340px] flex items-center justify-center"
        style={{ animation: "tpBracketLock 0.65s cubic-bezier(0.22,1,0.36,1) forwards" }}
      >
        <span className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-yellow-400 rounded-tl-xl shadow-[0_0_12px_rgba(250,204,21,0.5)]" />
        <span className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-yellow-400 rounded-tr-xl shadow-[0_0_12px_rgba(250,204,21,0.5)]" />
        <span className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-yellow-400 rounded-bl-xl shadow-[0_0_12px_rgba(250,204,21,0.5)]" />
        <span className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-yellow-400 rounded-br-xl shadow-[0_0_12px_rgba(250,204,21,0.5)]" />

        {/* BEAT 0: CONNECT US */}
        {beat === 0 && (
          <div className="text-center space-y-2.5 px-4">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-[0.26em] uppercase text-yellow-400 bg-yellow-400/10 border border-yellow-400/35 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-ping" />
              {cardCode}
            </span>
            <h1
              className="text-4xl sm:text-5xl font-black uppercase text-white leading-none"
              style={{ animation: "tpPunchIn 0.7s cubic-bezier(0.16,1,0.3,1) forwards" }}
            >
              CONNECT <span className="text-yellow-400">US</span>
            </h1>
            <div className="h-1 w-24 mx-auto bg-gradient-to-r from-transparent via-yellow-400 to-transparent rounded-full" />
          </div>
        )}

        {/* BEAT 1: RATE • FOLLOW • CHAT */}
        {beat === 1 && (
          <div className="text-center space-y-4 px-4">
            <div className="flex items-center justify-center gap-3">
              {[
                { icon: "⭐", label: "RATE", delay: "0ms" },
                { icon: "📸", label: "FOLLOW", delay: "160ms" },
                { icon: "💬", label: "CHAT", delay: "320ms" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-zinc-950/90 border border-yellow-400/45 rounded-2xl px-3.5 py-3 shadow-[0_0_24px_-6px_rgba(250,204,21,0.45)] opacity-0"
                  style={{ animation: `tpPopDot 0.45s cubic-bezier(0.22,1,0.36,1) ${item.delay} forwards` }}
                >
                  <div className="text-2xl leading-none">{item.icon}</div>
                  <div className="text-[10px] font-black tracking-widest text-yellow-400 mt-1.5">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
            <p
              className="text-xs font-black tracking-[0.22em] uppercase text-zinc-300"
              style={{ animation: "tpSliceIn 0.5s ease-out forwards" }}
            >
              ALL IN ONE TAP
            </p>
          </div>
        )}

        {/* BEAT 2: WELCOME TO [SHOP] */}
        {beat >= 2 && (
          <div className="text-center space-y-2.5 px-4">
            <div
              className="w-16 h-16 mx-auto rounded-2xl bg-yellow-400 text-zinc-950 flex items-center justify-center text-3xl shadow-[0_0_30px_rgba(250,204,21,0.55)]"
              style={{ animation: "tpPopDot 0.45s cubic-bezier(0.22,1,0.36,1) forwards" }}
            >
              {emoji}
            </div>
            <p className="text-[11px] font-black tracking-[0.28em] uppercase text-yellow-400/90">
              WELCOME TO
            </p>
            <h2
              className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight break-words"
              style={{ animation: "tpPunchIn 0.55s cubic-bezier(0.16,1,0.3,1) forwards" }}
            >
              {shopName}
            </h2>
          </div>
        )}
      </div>

      {/* Footer brand + Skip */}
      <div className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-4">
        <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-500">
          Powered by <span className="text-yellow-400">TablePe</span>
        </span>
      </div>
      <button
        type="button"
        onClick={onDone}
        className="absolute top-5 right-5 text-[11px] font-bold text-zinc-400 hover:text-yellow-400 bg-zinc-900/80 border border-zinc-800 px-3 py-1.5 rounded-full transition"
      >
        Skip →
      </button>
    </div>
  );
}
