"use client";

import { useEffect, useState } from "react";

interface CountUpProps {
  value: number;
  prefix?: string;
  duration?: number;
}

export default function CountUp({ value, prefix = "₹", duration = 700 }: CountUpProps) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Number(value || 0);
    if (!Number.isFinite(target) || target === 0) {
      setDisplay(0);
      return;
    }
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else setDisplay(target);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{`${prefix}${display.toLocaleString("en-IN")}`}</>;
}
