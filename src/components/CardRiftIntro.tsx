"use client";

import React, { useEffect, useState } from "react";

interface CardRiftIntroProps {
  shopName: string;
  cardCode: string;
  onDone: () => void;
}

const PARTICLES = [
  { left: "14%", size: 2.5, delay: "0s", dur: "3.4s" },
  { left: "26%", size: 1.8, delay: "0.45s", dur: "3.8s" },
  { left: "39%", size: 3.0, delay: "0.2s", dur: "3.1s" },
  { left: "54%", size: 2.0, delay: "0.7s", dur: "3.6s" },
  { left: "67%", size: 2.6, delay: "0.1s", dur: "3.3s" },
  { left: "78%", size: 1.8, delay: "0.55s", dur: "3.9s" },
  { left: "88%", size: 2.2, delay: "0.3s", dur: "3.5s" },
];

export default function CardRiftIntro({ shopName, cardCode, onDone }: CardRiftIntroProps) {
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(0);

  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 220);
    const t2 = setTimeout(() => setStage(2), 1850);
    const t3 = setTimeout(() => setStage(3), 3150);
    const t4 = setTimeout(() => onDone(), 3550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const safeName = (shopName || "TablePe").trim();
  const initial = safeName.slice(0, 2).toUpperCase();
  const code = (cardCode || "TP-CARD").toUpperCase();

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#0b1020] text-white flex items-center justify-center overflow-hidden select-none transition-all duration-400 ${
        stage === 3 ? "opacity-0 scale-105 pointer-events-none" : "opacity-100 scale-100"
      }`}
      style={{ perspective: "1300px" }}
    >
      <style>{`
        @keyframes tpGoldFloat {
          0% { transform: translateY(105vh) scale(0.6); opacity: 0; }
          20% { opacity: 0.75; }
          80% { opacity: 0.45; }
          100% { transform: translateY(-10vh) scale(1.1); opacity: 0; }
        }
        @keyframes tpSpotlight {
          0%, 100% { opacity: 0.55; transform: translateX(-50%) scaleX(0.96); }
          50% { opacity: 0.9; transform: translateX(-50%) scaleX(1.06); }
        }
        @keyframes tpCardSheen {
          0% { transform: translateX(-140%) skewX(-22deg); opacity: 0; }
          18% { opacity: 0.85; }
          55% { opacity: 0.65; }
          100% { transform: translateX(220%) skewX(-22deg); opacity: 0; }
        }
        @keyframes tpRingSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes tpBarFill {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @keyframes tpHorizonFlash {
          0% { transform: scaleX(0); opacity: 0; }
          35% { transform: scaleX(1); opacity: 1; }
          100% { transform: scaleX(1.4); opacity: 0; }
        }
        @keyframes tpCardFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
      `}</style>

      {/* Deep obsidian ambient studio floor & volumetric spotlight */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 18% 20%, rgba(37,99,235,0.34) 0%, transparent 48%), radial-gradient(circle at 82% 78%, rgba(217,119,6,0.28) 0%, transparent 50%), radial-gradient(circle at 52% 44%, rgba(124,58,237,0.22) 0%, rgba(11,16,32,0) 62%)",
        }}
      />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 w-[520px] h-[360px] rounded-full blur-3xl"
        style={{
          background: "linear-gradient(180deg, rgba(253,224,71,0.22) 0%, rgba(217,119,6,0.05) 65%, transparent 100%)",
          animation: "tpSpotlight 3s ease-in-out infinite",
        }}
      />

      {/* Subtle gold dust particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="absolute bottom-0 rounded-full"
            style={{
              left: p.left,
              width: `${p.size}px`,
              height: `${p.size}px`,
              background: "radial-gradient(circle, #fef08a 0%, #eab308 65%, transparent 100%)",
              boxShadow: "0 0 8px rgba(250,204,21,0.8)",
              animation: `tpGoldFloat ${p.dur} linear ${p.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Initial molten gold horizon flash */}
      <div
        className="pointer-events-none absolute left-6 right-6 h-[1.5px] bg-gradient-to-r from-transparent via-yellow-300 to-transparent shadow-[0_0_24px_4px_rgba(250,204,21,0.9)]"
        style={{ animation: "tpHorizonFlash 0.9s cubic-bezier(0.16,1,0.3,1) forwards" }}
      />

      {/* Center Stage: Real 3D Titanium Obsidian-Gold Card */}
      <div
        className="relative z-10 flex flex-col items-center justify-center px-5 w-full"
        style={{ animation: "tpCardFloat 3.4s ease-in-out infinite" }}
      >
        <div
          className="relative w-[312px] h-[196px] sm:w-[372px] sm:h-[230px]"
          style={{
            transformStyle: "preserve-3d",
            transition: "transform 1.15s cubic-bezier(0.19, 1, 0.22, 1), opacity 0.6s ease",
            opacity: stage === 0 ? 0 : 1,
            transform:
              stage === 0
                ? "rotateY(-46deg) rotateX(28deg) scale(0.76) translateZ(-90px)"
                : stage === 1
                ? "rotateY(-6deg) rotateX(6deg) scale(1) translateZ(0px)"
                : "rotateY(180deg) rotateX(2deg) scale(1.03) translateZ(12px)",
          }}
        >
          {/* ================= FRONT FACE: CONNECT US ================= */}
          <div
            className="absolute inset-0 rounded-[22px] overflow-hidden border border-yellow-300/45"
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background:
                "linear-gradient(140deg, #1b1b21 0%, #0b0b0e 42%, #070709 70%, #1a1509 100%)",
              boxShadow:
                "0 36px 80px -16px rgba(0,0,0,0.96), 0 0 0 1px rgba(250,204,21,0.16), 0 14px 36px -12px rgba(250,204,21,0.28), inset 0 1px 0 rgba(255,244,196,0.34), inset 0 -1px 0 rgba(250,204,21,0.22)",
            }}
          >
            {/* Brushed carbon micro-texture */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(115deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 4px)",
              }}
            />

            {/* Sweeping diagonal metallic sheen */}
            <div
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(254,240,138,0.18) 45%, rgba(255,255,255,0.34) 50%, rgba(254,240,138,0.12) 55%, transparent 100%)",
                animation: "tpCardSheen 1.85s cubic-bezier(0.22,1,0.36,1) 0.35s 1 forwards",
              }}
            />

            {/* Corner precision hairlines */}
            <span className="absolute top-3 left-3 w-4 h-4 border-t border-l border-yellow-300/60 rounded-tl-md" />
            <span className="absolute top-3 right-3 w-4 h-4 border-t border-r border-yellow-300/60 rounded-tr-md" />
            <span className="absolute bottom-3 left-3 w-4 h-4 border-b border-l border-yellow-300/60 rounded-bl-md" />
            <span className="absolute bottom-3 right-3 w-4 h-4 border-b border-r border-yellow-300/60 rounded-br-md" />

            <div className="relative h-full p-5 sm:p-6 flex flex-col justify-between">
              {/* Top row: Gold chip emblem + Card code */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {/* Minimal brushed-gold NFC/QR crest chip */}
                  <div
                    className="w-9 h-7 rounded-md border border-yellow-200/70 flex items-center justify-center"
                    style={{
                      background:
                        "linear-gradient(135deg, #fef08a 0%, #eab308 48%, #a16207 100%)",
                      boxShadow: "inset 0 1px 1px rgba(255,255,255,0.7), 0 4px 10px rgba(0,0,0,0.45)",
                    }}
                  >
                    <svg viewBox="0 0 24 18" className="w-6 h-4 text-[#181204]" fill="none" stroke="currentColor" strokeWidth="1.4">
                      <rect x="1.5" y="1.5" width="21" height="15" rx="2" />
                      <path d="M8 1.5v15M16 1.5v15M1.5 9h21" />
                    </svg>
                  </div>
                  <span className="text-[9px] font-bold tracking-[0.26em] uppercase text-yellow-300/80">
                    TablePe Pass
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold tracking-[0.2em] text-zinc-300/90 px-2 py-0.5 rounded-full border border-yellow-400/25 bg-black/50">
                  {code}
                </span>
              </div>

              {/* Center wordmark: Sculpted CONNECT US */}
              <div className="my-auto">
                <h1
                  className="text-[30px] sm:text-[36px] font-black tracking-[0.06em] uppercase leading-none"
                  style={{
                    background: "linear-gradient(180deg, #ffffff 0%, #f4f4f5 42%, #facc15 76%, #b45309 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.85))",
                  }}
                >
                  CONNECT US
                </h1>
                <div className="mt-2 h-[1.5px] w-28 bg-gradient-to-r from-yellow-300 via-amber-500 to-transparent" />
              </div>

              {/* Bottom row: Crisp embossed social SVGs */}
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold tracking-[0.24em] uppercase text-zinc-400">
                  Review · Follow · Chat
                </span>
                <div className="flex items-center gap-2">
                  {/* Star */}
                  <span className="w-6 h-6 rounded-full border border-yellow-400/35 bg-white/[0.04] flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-yellow-300" fill="currentColor">
                      <path d="M12 2.5l2.9 6.1 6.7.9-4.9 4.7 1.2 6.6L12 17.6 6.1 20.8l1.2-6.6-4.9-4.7 6.7-.9L12 2.5z" />
                    </svg>
                  </span>
                  {/* Instagram */}
                  <span className="w-6 h-6 rounded-full border border-yellow-400/35 bg-white/[0.04] flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-yellow-300" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                    </svg>
                  </span>
                  {/* Chat */}
                  <span className="w-6 h-6 rounded-full border border-yellow-400/35 bg-white/[0.04] flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-yellow-300" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z" />
                    </svg>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ================= BACK FACE: WELCOME TO SHOP ================= */}
          <div
            className="absolute inset-0 rounded-[22px] overflow-hidden border border-yellow-300/55"
            style={{
              transform: "rotateY(180deg)",
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background:
                "linear-gradient(150deg, #1f1909 0%, #0a0a0d 45%, #050507 100%)",
              boxShadow:
                "0 36px 80px -16px rgba(0,0,0,0.96), 0 0 42px -12px rgba(250,204,21,0.38), inset 0 1px 0 rgba(255,244,196,0.42)",
            }}
          >
            {/* Precision gold sweep glow */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 44%, rgba(250,204,21,0.22) 0%, transparent 62%)",
              }}
            />

            <div className="relative h-full p-5 flex flex-col items-center justify-center text-center gap-2.5">
              {/* Rotating precision gold ring around monogram */}
              <div className="relative w-16 h-16 flex items-center justify-center">
                <div
                  className="absolute inset-0 rounded-full border border-dashed border-yellow-300/70"
                  style={{ animation: "tpRingSpin 7s linear infinite" }}
                />
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-zinc-950 font-black text-base tracking-tight"
                  style={{
                    background: "linear-gradient(135deg, #fef08a 0%, #facc15 50%, #b45309 100%)",
                    boxShadow: "0 10px 26px -6px rgba(250,204,21,0.6), inset 0 1px 1px rgba(255,255,255,0.8)",
                  }}
                >
                  {initial}
                </div>
              </div>

              <p className="text-[9px] font-black tracking-[0.34em] uppercase text-yellow-300/85">
                Welcome To
              </p>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight line-clamp-2 px-2">
                {safeName}
              </h2>
            </div>
          </div>
        </div>

        {/* Soft metallic reflection beneath card */}
        <div
          className="mt-7 w-56 h-3 rounded-full blur-md pointer-events-none transition-opacity duration-500"
          style={{
            background: "radial-gradient(ellipse, rgba(250,204,21,0.38) 0%, transparent 72%)",
            opacity: stage === 0 ? 0 : 0.9,
          }}
        />
      </div>

      {/* Bottom brand bar + thin animated gold progress line */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-56 text-center space-y-2.5">
        <div className="h-[2px] w-full rounded-full bg-zinc-800/80 overflow-hidden">
          <div
            className="h-full origin-left bg-gradient-to-r from-amber-600 via-yellow-400 to-yellow-200"
            style={{ animation: "tpBarFill 3.25s cubic-bezier(0.22,1,0.36,1) forwards" }}
          />
        </div>
        <p className="text-[10px] font-bold tracking-[0.26em] uppercase text-zinc-500">
          Powered by <span className="text-yellow-400">TablePe</span>
        </p>
      </div>

      {/* Skip button */}
      <button
        type="button"
        onClick={onDone}
        className="absolute top-5 right-5 text-[10px] font-bold tracking-[0.2em] uppercase text-zinc-300 hover:text-yellow-300 bg-white/[0.06] backdrop-blur-md border border-white/15 px-3.5 py-1.5 rounded-full transition"
      >
        Skip
      </button>
    </div>
  );
}
