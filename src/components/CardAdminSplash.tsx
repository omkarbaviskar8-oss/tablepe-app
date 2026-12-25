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
          }, 3950);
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
  const badgeText = subtitle || `Card Admin • ${APP_VERSION}`;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] overflow-hidden select-none pointer-events-none ${playing ? "tp-smooth-root" : ""}`}
      style={{ backgroundColor: baseBg }}
    >
      {playing && (
        <>
          {/* BEAT 1 (0.0s - 1.3s): Smooth full-word golden rise on Obsidian Black */}
          <div className="tp-smooth-s1 absolute inset-0 flex items-center justify-center overflow-hidden px-6" style={{ backgroundColor: baseBg }}>
            <div className="tp-smooth-glow absolute inset-0" />
            <span
              className="tp-smooth-w1 relative font-black tracking-[-0.03em] leading-none text-center whitespace-nowrap"
              style={{ fontSize: "clamp(3.2rem, 15vw, 6.2rem)" }}
            >
              {word1}
            </span>
          </div>

          {/* BEAT 2 (1.2s - 2.55s): Smooth luxury gold silk backdrop + full-word jet-black glide */}
          <div className="tp-smooth-s2 absolute inset-0 flex items-center justify-center overflow-hidden px-6">
            <div className="tp-smooth-s2-bg absolute inset-0" />
            <span
              className="tp-smooth-w2 relative font-black tracking-[-0.03em] leading-none text-center whitespace-nowrap"
              style={{ fontSize: "clamp(3.2rem, 15vw, 6.2rem)" }}
            >
              {word2}
            </span>
          </div>

          {/* BEAT 3 (2.45s - 3.95s): Clean Obsidian snap + new T logo + smooth TablePe reveal + badge */}
          <div className="tp-smooth-s3 absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-hidden px-6" style={{ backgroundColor: baseBg }}>
            <div className="tp-smooth-glow-final absolute inset-0" />
            <img
              src="/card-admin-logo.png"
              alt="TablePe"
              className="tp-smooth-logo relative w-20 h-20 object-contain"
            />
            <div className="tp-smooth-mask relative overflow-hidden px-2 py-1">
              <span
                className="tp-smooth-w3 block font-black tracking-[-0.03em] whitespace-nowrap leading-none"
                style={{ fontSize: "clamp(3.1rem, 13.5vw, 5.4rem)" }}
              >
                {word3}
              </span>
            </div>
            <span className="tp-smooth-badge relative text-[11px] font-extrabold tracking-[0.22em] px-4 py-1 rounded-full uppercase max-w-[85vw] truncate">
              {badgeText}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
