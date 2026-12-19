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
      // Wait 2 painted frames so Android Chrome's OS splash has completely cleared before t=0
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          if (cancelled) return;
          setPhase("playing");
          endTimer = setTimeout(() => {
            if (!cancelled) setPhase("done");
          }, 2950);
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
    ? "linear-gradient(180deg, #060b18 0%, #065f46 22%, #10b981 55%, #a3e635 86%, #ecfccb 100%)"
    : "linear-gradient(180deg, #060b18 0%, #3730a3 22%, #9333ea 52%, #ec4899 78%, #fde68a 100%)";

  const wordmarkClass = isDiary ? "tp-rift-wm-diary" : "tp-rift-wm-hotel";

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none pointer-events-none ${playing ? "tp-rift-overlay" : ""}`}
      style={{ backgroundColor: "#060b18" }}
    >
      {/* Shot 1: Starts cleanly at t=0 right after OS splash clears */}
      {playing && (
        <>
          <div className="tp-rift-s1 absolute inset-0 flex items-center justify-center overflow-hidden" style={{ backgroundColor: "#060b18" }}>
            <span
              className={`${wordmarkClass} font-black tracking-tighter whitespace-nowrap leading-none`}
              style={{ fontSize: "clamp(16rem, 68vh, 42rem)" }}
            >
              {label}
            </span>
          </div>

          {/* Shot 2: Full-screen gradient with massive dark cutout letters panning */}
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

          {/* Shot 3: Solid dark navy + crisp centered wordmark */}
          <div className="tp-rift-s3 absolute inset-0 flex items-center justify-center" style={{ backgroundColor: "#060b18" }}>
            <span
              className={`${wordmarkClass} font-black tracking-tight whitespace-nowrap leading-none`}
              style={{ fontSize: "clamp(3.6rem, 16vw, 6.2rem)" }}
            >
              {label}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
