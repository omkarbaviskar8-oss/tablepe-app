"use client";

import { useEffect, useState } from "react";

interface RiftSplashProps {
  variant?: "hotel" | "diary";
  title?: string;
}

export default function RiftSplash({ variant = "hotel", title }: RiftSplashProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 2350);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  const isDiary = variant === "diary";
  const label = title || (isDiary ? "Diary" : "TablePe");
  const subLabel = isDiary ? "TABLEPE DIARY" : "TABLEPE";

  const gradientBg = isDiary
    ? "linear-gradient(135deg, #0ea5e9 0%, #10b981 35%, #84cc16 70%, #bef264 100%)"
    : "linear-gradient(135deg, #6366f1 0%, #a855f7 32%, #ec4899 66%, #fb923c 100%)";

  const textGradClass = isDiary ? "tp-rift-text-diary" : "tp-rift-text-hotel";

  return (
    <div
      aria-hidden="true"
      className="tp-rift-overlay fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none pointer-events-none"
      style={{ backgroundColor: "#060b18" }}
    >
      {/* Phase 1: Giant zoomed-in gradient letters */}
      <div className="tp-rift-phase1 absolute inset-0 flex items-center justify-center">
        <span
          className={`${textGradClass} font-black tracking-tighter whitespace-nowrap leading-none`}
          style={{ fontSize: "clamp(6rem, 32vw, 18rem)" }}
        >
          {label}
        </span>
      </div>

      {/* Phase 2: Signature Rift Inverted Gradient Sweep with Dark Cutout Letters */}
      <div
        className="tp-rift-phase2 absolute inset-0 flex items-center justify-center"
        style={{ background: gradientBg }}
      >
        <span
          className="tp-rift-pan font-black tracking-tighter whitespace-nowrap leading-none"
          style={{
            color: "#060b18",
            fontSize: "clamp(7rem, 40vw, 22rem)",
          }}
        >
          {label}
        </span>
      </div>

      {/* Phase 3: Crisp Centered Gradient Wordmark Reveal */}
      <div className="tp-rift-phase3 relative flex flex-col items-center justify-center gap-2">
        <span
          className={`${textGradClass} font-black tracking-tight leading-none`}
          style={{ fontSize: "clamp(3rem, 13vw, 5.5rem)" }}
        >
          {label}
        </span>
        <span
          className="text-[11px] font-extrabold tracking-[0.38em] uppercase"
          style={{ color: isDiary ? "rgba(190,242,100,0.72)" : "rgba(251,146,60,0.78)" }}
        >
          {subLabel}
        </span>
      </div>
    </div>
  );
}
