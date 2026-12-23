"use client";

import React, { useEffect, useState } from "react";

interface CardRiftIntroProps {
  shopName: string;
  cardCode: string;
  onDone: () => void;
}

export default function CardRiftIntro({ shopName, cardCode, onDone }: CardRiftIntroProps) {
  const [beat, setBeat] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    const t1 = setTimeout(() => setBeat(1), 1250);
    const t2 = setTimeout(() => setBeat(2), 2550);
    const t3 = setTimeout(() => setBeat(3), 3850);
    const t4 = setTimeout(() => onDone(), 4250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initial = (shopName || "T").trim().slice(0, 2).toUpperCase();

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#050507] text-white flex flex-col items-center justify-center overflow-hidden transition-opacity duration-400 ${
        beat === 3 ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <style>{`
        @keyframes tpLaser3D {
          0% { transform: translateY(-48vh); opacity: 0; }
          18% { opacity: 1; }
          82% { opacity: 1; }
          100% { transform: translateY(48vh); opacity: 0; }
        }
        @keyframes tpLock3D {
          0% { transform: perspective(900px) rotateX(18deg) scale(1.22); opacity: 0; }
          65% { transform: perspective(900px) rotateX(-2deg) scale(0.98); opacity: 1; }
          100% { transform: perspective(900px) rotateX(0deg) scale(1); opacity: 1; }
        }
        @keyframes tpPunch3D {
          0% { transform: scale(0.8) translateY(14px); opacity: 0; letter-spacing: 0.3em; }
          70% { transform: scale(1.02) translateY(0); opacity: 1; letter-spacing: 0.08em; }
          100% { transform: scale(1) translateY(0); opacity: 1; letter-spacing: 0.06em; }
        }
        @keyframes tpTile3D {
          0% { transform: perspective(700px) rotateY(-24deg) scale(0.75); opacity: 0; }
          100% { transform: perspective(700px) rotateY(0deg) scale(1); opacity: 1; }
        }
      `}</style>

      {/* Studio 3D lighting */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 35%, rgba(250,204,21,0.18) 0%, rgba(161,98,7,0.06) 35%, transparent 65%)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(250,204,21,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(250,204,21,0.6) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      {/* Sweeping metallic gold laser */}
      {beat === 0 && (
        <div
          className="pointer-events-none absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-yellow-400 to-transparent shadow-[0_0_26px_6px_rgba(250,204,21,0.85)]"
          style={{ animation: "tpLaser3D 1.15s ease-in-out forwards" }}
        />
      )}

      {/* 3D Floating Bevel Frame */}
      <div
        className="relative w-[304px] h-[304px] sm:w-[356px] sm:h-[356px] rounded-[36px] bg-gradient-to-b from-[#17171c] via-[#0c0c0f] to-[#060608] border border-yellow-400/35 shadow-[0_38px_90px_-18px_rgba(0,0,0,0.95),0_0_40px_-14px_rgba(250,204,21,0.28),inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-1px_0_rgba(250,204,21,0.15)] flex items-center justify-center p-6"
        style={{ animation: "tpLock3D 0.7s cubic-bezier(0.22,1,0.36,1) forwards" }}
      >
        <span className="absolute top-3.5 left-3.5 w-7 h-7 border-t-[3px] border-l-[3px] border-yellow-400 rounded-tl-xl" />
        <span className="absolute top-3.5 right-3.5 w-7 h-7 border-t-[3px] border-r-[3px] border-yellow-400 rounded-tr-xl" />
        <span className="absolute bottom-3.5 left-3.5 w-7 h-7 border-b-[3px] border-l-[3px] border-yellow-400 rounded-bl-xl" />
        <span className="absolute bottom-3.5 right-3.5 w-7 h-7 border-b-[3px] border-r-[3px] border-yellow-400 rounded-br-xl" />

        {/* BEAT 0: CONNECT US */}
        {beat === 0 && (
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-400/10 border border-yellow-400/30 text-[10px] font-bold tracking-[0.26em] text-yellow-400">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-ping" />
              {cardCode}
            </div>
            <h1
              className="text-4xl sm:text-5xl font-black uppercase leading-none bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent drop-shadow-[0_6px_18px_rgba(0,0,0,0.8)]"
              style={{ animation: "tpPunch3D 0.7s cubic-bezier(0.16,1,0.3,1) forwards" }}
            >
              CONNECT
              <span className="block mt-1 bg-gradient-to-b from-yellow-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                US
              </span>
            </h1>
            <div className="h-[2px] w-24 mx-auto bg-gradient-to-r from-transparent via-yellow-400 to-transparent" />
          </div>
        )}

        {/* BEAT 1: RATE • FOLLOW • CHAT (Pure SVG 3D Tiles) */}
        {beat === 1 && (
          <div className="text-center space-y-5 w-full">
            <div className="grid grid-cols-3 gap-2.5">
              {[
                {
                  label: "RATE",
                  delay: "0ms",
                  svg: (
                    <svg viewBox="0 0 24 24" className="w-6 h-6 text-yellow-400" fill="currentColor">
                      <path d="M12 2.5l2.9 6.1 6.7.9-4.9 4.7 1.2 6.6L12 17.6 6.1 20.8l1.2-6.6-4.9-4.7 6.7-.9L12 2.5z" />
                    </svg>
                  ),
                },
                {
                  label: "FOLLOW",
                  delay: "140ms",
                  svg: (
                    <svg viewBox="0 0 24 24" className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                    </svg>
                  ),
                },
                {
                  label: "CHAT",
                  delay: "280ms",
                  svg: (
                    <svg viewBox="0 0 24 24" className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z" />
                    </svg>
                  ),
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl py-3.5 px-2 bg-gradient-to-b from-[#202026] to-[#0f0f13] border border-yellow-400/30 shadow-[0_14px_26px_-10px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)] flex flex-col items-center gap-2 opacity-0"
                  style={{ animation: `tpTile3D 0.45s cubic-bezier(0.22,1,0.36,1) ${item.delay} forwards` }}
                >
                  {item.svg}
                  <span className="text-[9px] font-black tracking-[0.2em] text-zinc-200">{item.label}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] font-bold tracking-[0.28em] uppercase text-yellow-400/90">
              All In One Scan
            </p>
          </div>
        )}

        {/* BEAT 2: WELCOME TO [SHOP] (Metallic 3D Monogram) */}
        {beat >= 2 && (
          <div className="text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-yellow-200 via-yellow-400 to-amber-600 text-zinc-950 flex items-center justify-center text-xl font-black tracking-tight shadow-[0_16px_34px_-8px_rgba(250,204,21,0.55),inset_0_1px_1px_rgba(255,255,255,0.65)]">
              {initial}
            </div>
            <p className="text-[10px] font-black tracking-[0.3em] uppercase text-yellow-400/90">
              Welcome To
            </p>
            <h2
              className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight break-words"
              style={{ animation: "tpPunch3D 0.55s cubic-bezier(0.16,1,0.3,1) forwards" }}
            >
              {shopName}
            </h2>
          </div>
        )}
      </div>

      <div className="absolute bottom-8 left-0 right-0 text-center">
        <span className="text-[10px] font-bold tracking-[0.24em] uppercase text-zinc-500">
          Powered by <span className="text-yellow-400">TablePe</span>
        </span>
      </div>
      <button
        type="button"
        onClick={onDone}
        className="absolute top-5 right-5 text-[11px] font-bold tracking-wider uppercase text-zinc-400 hover:text-yellow-400 bg-zinc-950/90 border border-zinc-800 px-3.5 py-1.5 rounded-full shadow-lg transition"
      >
        Skip
      </button>
    </div>
  );
}
