"use client";

import { useEffect, useState } from "react";

interface RiftSplashProps {
  variant?: "hotel" | "diary";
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
          }, 2750);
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
  const label = title || (isDiary ? "Diary" : "TablePe");
  const playing = phase === "playing";

  const fullGradient = isDiary
    ? "linear-gradient(180deg, #060b18 0%, #065f46 20%, #10b981 52%, #a3e635 84%, #ecfccb 100%)"
    : "linear-gradient(180deg, #060b18 0%, #3730a3 20%, #9333ea 50%, #ec4899 78%, #fde68a 100%)";

  const ambientGlow = isDiary
    ? "radial-gradient(circle at 50% 50%, rgba(132,204,22,0.22) 0%, rgba(16,185,129,0.10) 35%, rgba(6,11,24,0) 70%)"
    : "radial-gradient(circle at 50% 50%, rgba(236,72,153,0.24) 0%, rgba(139,92,246,0.12) 38%, rgba(6,11,24,0) 72%)";

  const wordmarkClass = isDiary ? "tp-rift-wm-diary" : "tp-rift-wm-hotel";

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none pointer-events-none ${playing ? "tp-rift-overlay" : ""}`}
      style={{ backgroundColor: "#060b18" }}
    >
      {playing && (
        <>
          {/* Shot 1 (0.0s – 0.8s): Giant zoomed gradient letters with soft ambient glow */}
          <div
            className="tp-rift-s1 absolute inset-0 flex items-center justify-center overflow-hidden"
            style={{ backgroundColor: "#060b18" }}
          >
            <div className="absolute inset-0" style={{ background: ambientGlow }} />
            <span
              className={`${wordmarkClass} relative font-black tracking-tighter whitespace-nowrap leading-none`}
              style={{ fontSize: "clamp(16rem, 68vh, 42rem)" }}
            >
              {label}
            </span>
          </div>

          {/* Shot 2 (0.7s – 1.8s): Ultra-smooth full-bleed gradient cutout glide */}
          <div
            className="tp-rift-s2 absolute inset-0 flex items-center justify-center overflow-hidden"
            style={{ background: fullGradient }}
          >
            <span
              className="tp-rift-s2-pan font-black tracking-tighter whitespace-nowrap leading-none"
              style={{
                color: "#060b18",
                fontSize: "clamp(11rem, 42vh, 26rem)",
              }}
            >
              {label}
            </span>
          </div>

          {/* Shot 3 (1.7s – 2.7s): Silky centered wordmark + subtle diagonal sheen sweep */}
          <div
            className="tp-rift-s3 absolute inset-0 flex items-center justify-center overflow-hidden"
            style={{ backgroundColor: "#060b18" }}
          >
            <div className="tp-rift-glow absolute inset-0" style={{ background: ambientGlow }} />
            <span
              className={`${wordmarkClass} relative font-black tracking-tight whitespace-nowrap leading-none`}
              style={{ fontSize: "clamp(3.7rem, 16vw, 6.4rem)" }}
            >
              {label}
            </span>
            <div className="tp-rift-sheen absolute inset-0 pointer-events-none" />
          </div>
        </>
      )}
    </div>
  );
}
