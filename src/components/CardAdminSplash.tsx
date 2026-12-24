"use client";

import { useEffect, useState } from "react";
import { APP_VERSION } from "@/lib/version";

interface CardAdminSplashProps {
  word1?: string;
  word2?: string;
  word3?: string;
  subtitle?: string;
  onDone?: () => void;
}

export default function CardAdminSplash({
  word1 = "Social",
  word2 = "Medical",
  word3 = "TablePe",
  subtitle,
  onDone,
}: CardAdminSplashProps) {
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
            if (!cancelled) {
              setPhase("done");
              onDone?.();
            }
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
  }, [onDone]);

  if (phase === "done") return null;

  const baseBg = "#070709";
  const playing = phase === "playing";
  const fullGradient =
    "linear-gradient(180deg, #090704 0%, #78350f 18%, #d97706 46%, #facc15 78%, #fef9c3 100%)";
  const ambientGlow =
    "radial-gradient(circle at 50% 50%, rgba(250,204,21,0.32) 0%, rgba(217,119,6,0.16) 36%, rgba(7,7,9,0) 70%)";

  const badgeText = subtitle || `Card Admin • ${APP_VERSION}`;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none pointer-events-none ${playing ? "tp-rift-overlay" : ""}`}
      style={{ backgroundColor: baseBg }}
    >
      {playing && (
        <>
          {/* Shot 1: Social — ultra-smooth zoomed gold letters on obsidian black */}
          <div
            className="tp-rift-s1 absolute inset-0 flex items-center justify-center overflow-hidden"
            style={{ backgroundColor: baseBg }}
          >
            <div className="absolute inset-0" style={{ background: ambientGlow }} />
            <span
              className="tp-rift-wm-premium relative font-black tracking-tighter whitespace-nowrap leading-none px-4"
              style={{ fontSize: "clamp(5.2rem, 23vw, 18rem)" }}
            >
              {word1}
            </span>
          </div>

          {/* Shot 2: Medical — silky full-bleed metallic gold cutout glide (centered for mobile) */}
          <div
            className="tp-rift-s2 absolute inset-0 flex items-center justify-center overflow-hidden"
            style={{ background: fullGradient }}
          >
            <span
              className="tp-rift-s2-pan-smooth font-black tracking-tighter whitespace-nowrap leading-none px-4"
              style={{
                color: baseBg,
                fontSize: "clamp(4.4rem, 19vw, 13.5rem)",
              }}
            >
              {word2}
            </span>
          </div>

          {/* Shot 3: TablePe — clean Black & Gold logo + TablePe wordmark + shop/admin badge */}
          <div
            className="tp-rift-s3 absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-hidden"
            style={{ backgroundColor: baseBg }}
          >
            <div className="tp-rift-glow absolute inset-0" style={{ background: ambientGlow }} />
            <img
              src="/card-admin-logo.png"
              alt="TablePe"
              className="relative w-20 h-20 rounded-2xl object-cover border border-yellow-400/55 shadow-[0_0_46px_-6px_rgba(250,204,21,0.55)]"
            />
            <span
              className="tp-rift-wm-premium relative font-black tracking-tight whitespace-nowrap leading-none"
              style={{ fontSize: "clamp(3.3rem, 13.5vw, 5.8rem)" }}
            >
              {word3}
            </span>
            <span
              className="relative text-[11px] font-extrabold tracking-[0.22em] px-4 py-1 rounded-full uppercase max-w-[85vw] truncate"
              style={{
                color: "#fef08a",
                backgroundColor: "rgba(250,204,21,0.14)",
                border: "1px solid rgba(250,204,21,0.42)",
              }}
            >
              {badgeText}
            </span>
            <div className="tp-rift-sheen absolute inset-0 pointer-events-none" />
          </div>
        </>
      )}
    </div>
  );
}
