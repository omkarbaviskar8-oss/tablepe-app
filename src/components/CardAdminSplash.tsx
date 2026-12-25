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
          }, 4850);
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
          {/* SHOT 1 (0.0s - 1.75s): True Rift giant vertical outline -> 3-band prism-refracted full-height gold sweep */}
          <div className="tp-erift-s1 absolute inset-0 overflow-hidden" style={{ backgroundColor: baseBg }}>
            {/* Base subtle dark-to-warm vignette */}
            <div className="tp-erift-s1-ambient absolute inset-0" />

            {/* Phase 1A: Thin luminous outline stroke letters appearing across full screen height */}
            <div className="tp-erift-s1-outline-wrap absolute inset-0 flex items-center overflow-hidden">
              <div className="tp-erift-s1-outline-track whitespace-nowrap leading-none font-black uppercase">
                <span className="tp-erift-tall-outline">{word1}</span>
              </div>
            </div>

            {/* Phase 1B: 3-pane vertical glass-prism refraction bands filled with rich 24K vertical gold gradient */}
            <div className="tp-erift-s1-fill-wrap absolute inset-0 flex">
              <div className="tp-erift-pane tp-erift-pane-l relative h-full w-[34%] overflow-hidden">
                <div className="tp-erift-s1-band-track tp-erift-band-l flex items-center h-full whitespace-nowrap leading-none font-black uppercase">
                  <span className="tp-erift-tall-gold">{word1}</span>
                </div>
              </div>
              <div className="tp-erift-pane tp-erift-pane-c relative h-full w-[34%] overflow-hidden">
                <div className="tp-erift-s1-band-track tp-erift-band-c flex items-center h-full whitespace-nowrap leading-none font-black uppercase">
                  <span className="tp-erift-tall-gold-bright">{word1}</span>
                </div>
              </div>
              <div className="tp-erift-pane tp-erift-pane-r relative h-full w-[32%] overflow-hidden">
                <div className="tp-erift-s1-band-track tp-erift-band-r flex items-center h-full whitespace-nowrap leading-none font-black uppercase">
                  <span className="tp-erift-tall-gold-ivory">{word1}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SHOT 2 (1.70s - 3.45s): True Rift 3-pane full-bleed vertical gradient with prism-displaced jet-black cutout word */}
          <div className="tp-erift-s2 absolute inset-0 overflow-hidden">
            {/* Pane 1 (left 0-34%) */}
            <div className="tp-erift-s2-pane tp-erift-s2-p1 absolute inset-y-0 left-0 w-[34.2%] overflow-hidden flex items-center">
              <div className="tp-erift-s2-bg-1 absolute inset-0" />
              <span className="tp-erift-s2-word tp-erift-s2-w1 relative whitespace-nowrap leading-none font-black tracking-[-0.03em]">
                {word2}
              </span>
            </div>

            {/* Pane 2 (center 34-68%) — shifted brightness + slight prism horizontal lag */}
            <div className="tp-erift-s2-pane tp-erift-s2-p2 absolute inset-y-0 left-[34%] w-[34.2%] overflow-hidden flex items-center">
              <div className="tp-erift-s2-bg-2 absolute inset-0" />
              <span className="tp-erift-s2-word tp-erift-s2-w2 relative whitespace-nowrap leading-none font-black tracking-[-0.03em]">
                {word2}
              </span>
            </div>

            {/* Pane 3 (right 68-100%) — brightest champagne-gold shift + prism offset */}
            <div className="tp-erift-s2-pane tp-erift-s2-p3 absolute inset-y-0 left-[68%] w-[32%] overflow-hidden flex items-center">
              <div className="tp-erift-s2-bg-3 absolute inset-0" />
              <span className="tp-erift-s2-word tp-erift-s2-w3 relative whitespace-nowrap leading-none font-black tracking-[-0.03em]">
                {word2}
              </span>
            </div>

            {/* Crisp hairline vertical glass seams */}
            <div className="tp-erift-seam absolute inset-y-0 left-[34%] w-px" />
            <div className="tp-erift-seam absolute inset-y-0 left-[68%] w-px" />
          </div>

          {/* SHOT 3 (3.40s - 4.85s): Crisp jet-black snap + tight horizontal wipe reveal of TablePe + new seamless logo */}
          <div className="tp-erift-s3 absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-hidden" style={{ backgroundColor: baseBg }}>
            <img
              src="/card-admin-logo.png"
              alt="TablePe"
              className="tp-erift-s3-logo relative w-20 h-20 object-contain"
            />
            <div className="tp-erift-s3-mask relative overflow-hidden px-3 py-1">
              <span
                className="tp-erift-s3-text block font-black tracking-[-0.03em] whitespace-nowrap leading-none"
                style={{ fontSize: "clamp(3.3rem, 13.5vw, 5.4rem)" }}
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
