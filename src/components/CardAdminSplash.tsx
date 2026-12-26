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
  word2 = "Media",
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
          }, 4650);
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
      className={`fixed inset-0 z-[9999] overflow-hidden select-none pointer-events-none ${playing ? "tp-erift-root" : ""}`}
      style={{ backgroundColor: baseBg }}
    >
      {playing && (
        <>
          {/* SHOT 1 (0.0s - 1.5s): Full-height giant gold letters sweeping horizontally (Social) */}
          <div className="tp-erift-s1 absolute inset-0 flex items-center overflow-hidden" style={{ backgroundColor: baseBg }}>
            <div className="tp-erift-s1-track flex items-center whitespace-nowrap leading-none font-black uppercase tracking-[-0.04em]">
              <span className="tp-erift-tall-gold">{word1}</span>
            </div>
          </div>

          {/* SHOT 2 (1.45s - 3.1s): Full-bleed 24K gold gradient + highlight slice + black cutout sweep + ghost echo (Media) */}
          <div className="tp-erift-s2 absolute inset-0 flex items-center justify-center overflow-hidden">
            <div className="tp-erift-s2-bg absolute inset-0" />
            <div className="tp-erift-s2-slice absolute inset-y-0 w-[42%]" />
            <div className="tp-erift-s2-ghost absolute flex items-center justify-center whitespace-nowrap leading-none font-black tracking-[-0.03em]">
              {word2}
            </div>
            <div className="tp-erift-s2-word relative flex items-center justify-center whitespace-nowrap leading-none font-black tracking-[-0.03em]">
              {word2}
            </div>
          </div>

          {/* SHOT 3 (3.05s - 4.6s): Obsidian snap + horizontal wipe reveal of TablePe + new T logo */}
          <div className="tp-erift-s3 absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-hidden" style={{ backgroundColor: baseBg }}>
            <img
              src="/card-admin-logo.png"
              alt="TablePe"
              className="tp-erift-s3-logo relative w-20 h-20 object-contain"
            />
            <div className="tp-erift-s3-mask relative overflow-hidden px-3 py-1">
              <span
                className="tp-erift-s3-text block font-black tracking-tight whitespace-nowrap leading-none"
                style={{ fontSize: "clamp(3.3rem, 13.5vw, 5.6rem)" }}
              >
                {word3}
              </span>
            </div>
            <span className="tp-erift-s3-badge relative text-[11px] font-extrabold tracking-[0.22em] px-4 py-1 rounded-full uppercase max-w-[85vw] truncate">
              {badgeText}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
