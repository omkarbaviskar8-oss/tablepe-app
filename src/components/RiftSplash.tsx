"use client";

import { useEffect, useState } from "react";

interface RiftSplashProps {
  variant?: "hotel" | "diary";
  title?: string;
}

export default function RiftSplash({ variant = "hotel", title }: RiftSplashProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 2600);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  const isDiary = variant === "diary";
  const label = title || (isDiary ? "Diary" : "TablePe");

  // Exact Rift full-bleed vertical gradient matched to each logo's exact theme colors
  const fullGradient = isDiary
    ? "linear-gradient(180deg, #060b18 0%, #065f46 22%, #10b981 55%, #a3e635 86%, #ecfccb 100%)"
    : "linear-gradient(180deg, #060b18 0%, #3730a3 22%, #9333ea 52%, #ec4899 78%, #fde68a 100%)";

  const wordmarkClass = isDiary ? "tp-rift-wm-diary" : "tp-rift-wm-hotel";

  return (
    <div
      aria-hidden="true"
      className="tp-rift-overlay fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none pointer-events-none"
      style={{ backgroundColor: "#060b18" }}
    >
      {/* Shot 1 (0.0s - 0.75s): Massive zoomed gradient letters filling the entire screen height */}
      <div className="tp-rift-s1 absolute inset-0 flex items-center justify-center overflow-hidden">
        <span
          className={`${wordmarkClass} font-black tracking-tighter whitespace-nowrap leading-none`}
          style={{ fontSize: "clamp(16rem, 68vh, 42rem)" }}
        >
          {label}
        </span>
      </div>

      {/* Shot 2 (0.7s - 1.65s): Exact Rift full-screen gradient with massive dark cutout letters panning */}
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

      {/* Shot 3 (1.6s - 2.6s): Pure clean centered wordmark on deep navy */}
      <div className="tp-rift-s3 relative flex items-center justify-center">
        <span
          className={`${wordmarkClass} font-black tracking-tight whitespace-nowrap leading-none`}
          style={{ fontSize: "clamp(3.6rem, 16vw, 6.2rem)" }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
