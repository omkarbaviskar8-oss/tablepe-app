"use client";

import { useEffect, useState } from "react";
import { APP_VERSION } from "@/lib/version";

interface RiftSplashProps {
  variant?: "hotel" | "diary" | "premium";
  title?: string;
}

export default function RiftSplash({ variant = "hotel", title }: RiftSplashProps) {
  const [phase, setPhase] = useState<"waiting" | "playing" | "done">("waiting");

  useEffect(() => {
    let cancelled = false;
    let endTimer: ReturnType<typeof setTimeout> | null = null;
    let raf1 = 0;
    let raf2 = 0;

    const startNow = () => {
      if (cancelled) return;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          if (cancelled) return;
          setPhase("playing");
          endTimer = setTimeout(() => {
            if (!cancelled) setPhase("done");
          }, 4250);
        });
      });
    };

    if (document.visibilityState === "visible") {
      startNow();
    } else {
      const onVis = () => {
        if (document.visibilityState === "visible") {
          document.removeEventListener("visibilitychange", onVis);
          startNow();
        }
      };
      document.addEventListener("visibilitychange", onVis);
      return () => {
        cancelled = true;
        document.removeEventListener("visibilitychange", onVis);
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        if (endTimer) clearTimeout(endTimer);
      };
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (endTimer) clearTimeout(endTimer);
    };
  }, []);

  if (phase === "done") return null;

  const isDiary = variant === "diary";
  const isPremium = variant === "premium";
  const label = title || (isPremium ? "Premium" : isDiary ? "Diary" : "TablePe");
  const baseBg = isPremium ? "#090704" : "#060b18";
  const playing = phase === "playing";

  const fullGradient = isPremium
    ? "linear-gradient(180deg, #090704 0%, #78350f 18%, #d97706 46%, #facc15 78%, #fef9c3 100%)"
    : isDiary
    ? "linear-gradient(180deg, #060b18 0%, #065f46 18%, #10b981 52%, #a3e635 84%, #ecfccb 100%)"
    : "linear-gradient(180deg, #060b18 0%, #3730a3 18%, #9333ea 50%, #ec4899 78%, #fde68a 100%)";

  const ambientGlow = isPremium
    ? "radial-gradient(circle at 50% 50%, rgba(250,204,21,0.28) 0%, rgba(217,119,6,0.14) 38%, rgba(9,7,4,0) 72%)"
    : isDiary
    ? "radial-gradient(circle at 50% 50%, rgba(132,204,22,0.26) 0%, rgba(16,185,129,0.12) 38%, rgba(6,11,24,0) 72%)"
    : "radial-gradient(circle at 50% 50%, rgba(236,72,153,0.26) 0%, rgba(139,92,246,0.14) 38%, rgba(6,11,24,0) 72%)";

  const wordmarkClass = isPremium
    ? "tp-rift-wm-premium"
    : isDiary
    ? "tp-rift-wm-diary"
    : "tp-rift-wm-hotel";

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none pointer-events-none ${playing ? "tp-rift-overlay" : ""}`}
      style={{ backgroundColor: baseBg }}
    >
      {playing && (
        <>
          {/* Shot 1 (0.0s – 1.25s): Clear readable zoomed gradient letters with soft ambient glow */}
          <div
            className="tp-rift-s1 absolute inset-0 flex items-center justify-center overflow-hidden"
            style={{ backgroundColor: baseBg }}
          >
            <div className="absolute inset-0" style={{ background: ambientGlow }} />
            <span
              className={`${wordmarkClass} relative font-black tracking-tighter whitespace-nowrap leading-none`}
              style={{ fontSize: "clamp(10rem, 42vh, 26rem)" }}
            >
              {label}
            </span>
          </div>

          {/* Shot 2 (1.15s – 2.75s): Slow, readable full-bleed gradient cutout glide */}
          <div
            className="tp-rift-s2 absolute inset-0 flex items-center justify-center overflow-hidden"
            style={{ background: fullGradient }}
          >
            <span
              className="tp-rift-s2-pan font-black tracking-tighter whitespace-nowrap leading-none"
              style={{
                color: baseBg,
                fontSize: "clamp(6.8rem, 26vh, 15rem)",
              }}
            >
              {label}
            </span>
          </div>

          {/* Shot 3 (2.65s – 4.2s): Holds clearly so text & version shine, diagonal sheen, silky fade */}
          <div
            className="tp-rift-s3 absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-hidden"
            style={{ backgroundColor: baseBg }}
          >
            <div className="tp-rift-glow absolute inset-0" style={{ background: ambientGlow }} />
            <span
              className={`${wordmarkClass} relative font-black tracking-tight whitespace-nowrap leading-none`}
              style={{ fontSize: "clamp(3.6rem, 15vw, 6.2rem)" }}
            >
              {label}
            </span>
            <span
              className="relative text-[11px] font-extrabold tracking-[0.28em] px-3 py-0.5 rounded-full"
              style={{
                color: isPremium ? "#fef08a" : isDiary ? "#bef264" : "#fed7aa",
                backgroundColor: isPremium
                  ? "rgba(250,204,21,0.14)"
                  : isDiary
                  ? "rgba(132,204,22,0.14)"
                  : "rgba(236,72,153,0.16)",
                border: isPremium
                  ? "1px solid rgba(250,204,21,0.42)"
                  : isDiary
                  ? "1px solid rgba(163,230,53,0.35)"
                  : "1px solid rgba(244,114,182,0.35)",
              }}
            >
              {isPremium ? `👑 VIP • ${APP_VERSION}` : APP_VERSION}
            </span>
            <div className="tp-rift-sheen absolute inset-0 pointer-events-none" />
          </div>
        </>
      )}
    </div>
  );
}
