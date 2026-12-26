"use client";

import React, { useEffect, useRef, useState } from "react";

interface TablePePlansModalProps {
  variant: "card" | "hotel";
  isPremium: boolean;
  storageKeyPrefix: string;
}

const WHATSAPP_LINK = "https://wa.me/918591188336?s=t";

function getTimeSlot(date: Date): "morning" | "afternoon" | "night" {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "afternoon";
  return "night";
}

function getSlotStorageKey(prefix: string, date: Date): string {
  const day = date.toISOString().slice(0, 10);
  const slot = getTimeSlot(date);
  return `tp_promo_${prefix}_${day}_${slot}`;
}

export default function TablePePlansModal({
  variant,
  isPremium,
  storageKeyPrefix,
}: TablePePlansModalProps) {
  const [open, setOpen] = useState(false);
  const [couponApplied, setCouponApplied] = useState(false);
  const [cardPlan, setCardPlan] = useState<"basic" | "pro">("pro");
  const [hotelPlan, setHotelPlan] = useState<"silver" | "gold" | "diamond">("diamond");
  const openRef = useRef(false);

  // Keep ref in sync so timers/re-renders never accidentally close the modal
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    if (isPremium || typeof window === "undefined") {
      return;
    }

    const checkAndShow = () => {
      if (openRef.current) return;
      try {
        const key = getSlotStorageKey(storageKeyPrefix, new Date());
        if (!localStorage.getItem(key)) {
          setOpen(true);
        }
      } catch {}
    };

    // Wait briefly so initial splash finishes smoothly before showing overlay
    const initialTimer = setTimeout(checkAndShow, 4200);
    // Also check every minute while the user is actively working in the app
    const interval = setInterval(checkAndShow, 60000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [isPremium, storageKeyPrefix]);

  function handleExplicitClose() {
    // Only record slot as seen when the user EXPLICITLY taps Back (<) or Cut (X)
    try {
      const key = getSlotStorageKey(storageKeyPrefix, new Date());
      localStorage.setItem(key, "1");
    } catch {}
    openRef.current = false;
    setOpen(false);
  }

  if (!open || isPremium) return null;

  const isCard = variant === "card";

  const cardRows: [string, string, string][] =
    cardPlan === "pro"
      ? [
          ["Unlimited AI Review Drafts", "No", "Yes"],
          ["Digital Stamp Loyalty Card", "No", "Yes"],
          ["Live Analytics & Peak Hour", "No", "Yes"],
          ["1-Click Monthly WA Report", "No", "Yes"],
          ["Shop Photo & Festive Themes", "Basic", "Full"],
        ]
      : [
          ["QR Social Card Profile", "Trial", "Yes"],
          ["Smart Review Redirect", "Trial", "Yes"],
          ["Instagram / WA / YT / FB", "Trial", "Yes"],
          ["4-Digit PIN Admin Access", "Trial", "Yes"],
          ["Shop Photo Branding", "No", "Basic"],
        ];

  const hotelRows: [string, string, string][] =
    hotelPlan === "diamond"
      ? [
          ["Time Menu & Coupons", "No", "Yes"],
          ["Marathi Voice Order Alerts", "No", "Yes"],
          ["Thermal Bluetooth Printer", "No", "Yes"],
          ["Spice Level & Waiter Log", "No", "Yes"],
          ["Festival Ambience Themes", "No", "Full"],
        ]
      : hotelPlan === "gold"
      ? [
          ["Time-based Menu", "No", "Yes"],
          ["Discount Coupon Codes", "No", "Yes"],
          ["Quick 1-Tap Extras", "No", "Yes"],
          ["Marathi Voice Alerts", "No", "Yes"],
          ["Staff / Waiter Log", "No", "Yes"],
        ]
      : [
          ["QR Digital Table Menu", "Basic", "Yes"],
          ["Water & Service Buttons", "Basic", "Yes"],
          ["Cooking Note Box", "Basic", "Yes"],
          ["UPI App Payment Link", "Basic", "Yes"],
          ["Google Review Link", "Basic", "Yes"],
        ];

  const rows = isCard ? cardRows : hotelRows;
  const colLeft = isCard ? (cardPlan === "pro" ? "Basic" : "Trial") : "Silver";
  const colRight = isCard
    ? cardPlan === "pro"
      ? "Pro"
      : "Basic"
    : hotelPlan === "diamond"
    ? "Diamond"
    : hotelPlan === "gold"
    ? "Gold"
    : "Silver";

  return (
    <div
      className={`fixed inset-0 z-[9990] flex flex-col overflow-y-auto overflow-x-hidden ${
        isCard ? "bg-[#070709] text-slate-100" : "bg-[#f2fbf6] text-slate-900"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="TablePe Upgrade Plans"
    >
      {/* Smooth Flowing Animated Ambient Aura Background (Pure GPU) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className={`tp-aura-a absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl ${
            isCard ? "bg-yellow-500/22" : "bg-emerald-400/28"
          }`}
        />
        <div
          className={`tp-aura-b absolute top-1/3 -right-24 w-96 h-96 rounded-full blur-3xl ${
            isCard ? "bg-amber-400/16" : "bg-yellow-300/24"
          }`}
        />
        <div
          className={`tp-aura-a absolute -bottom-24 left-1/4 w-80 h-80 rounded-full blur-3xl ${
            isCard ? "bg-yellow-300/14" : "bg-teal-300/28"
          }`}
        />
      </div>

      {/* Main Content — stays open until user explicitly taps Back (<) or Cut (X) */}
      <div className="relative z-10 w-full max-w-md mx-auto flex-1 flex flex-col px-5 pt-5 pb-7">
        {/* Top Bar: Back (<) and Cut (X) buttons only */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleExplicitClose}
            aria-label="Back"
            className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition shadow-sm ${
              isCard
                ? "bg-white/10 border border-yellow-400/35 text-yellow-300"
                : "bg-white border border-emerald-200 text-emerald-800"
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleExplicitClose}
            aria-label="Close"
            className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-90 transition shadow-sm ${
              isCard
                ? "bg-white/10 border border-yellow-400/35 text-yellow-300"
                : "bg-white border border-emerald-200 text-emerald-800"
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Crown Emblem */}
        <div
          className={`mx-auto mt-3 mb-3 w-20 h-20 rounded-full flex items-center justify-center border ${
            isCard
              ? "bg-yellow-400/15 border-yellow-400/40 shadow-[0_0_36px_-8px_rgba(250,204,21,0.5)]"
              : "bg-emerald-500/15 border-emerald-300 shadow-[0_0_32px_-8px_rgba(16,185,129,0.35)]"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className={`w-11 h-11 ${isCard ? "text-yellow-400" : "text-emerald-600"}`}
            fill="currentColor"
          >
            <path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18zm1 2h16v2H4v-2z" />
          </svg>
        </div>

        {/* Headline */}
        <h2 className="text-center text-[26px] font-black tracking-tight mb-5">
          Get TablePe{" "}
          <span className={isCard ? "text-yellow-400" : "text-emerald-600"}>
            {isCard ? (cardPlan === "pro" ? "Pro" : "Basic") : hotelPlan === "diamond" ? "Diamond" : hotelPlan === "gold" ? "Gold" : "Silver"}
          </span>
        </h2>

        {/* Plan Selector Toggle */}
        <div className="relative mb-5">
          <span
            className={`absolute -top-3 right-6 z-10 text-[10px] font-black px-2.5 py-0.5 rounded-full ${
              isCard ? "bg-yellow-400 text-zinc-950" : "bg-emerald-800 text-white"
            }`}
          >
            Most picked
          </span>
          <div
            className={`flex gap-1 p-1 rounded-2xl border ${
              isCard ? "bg-white/[0.06] border-white/10" : "bg-white/75 border-emerald-200"
            }`}
          >
            {isCard
              ? (["basic", "pro"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCardPlan(p)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                      cardPlan === p
                        ? "bg-zinc-900 text-yellow-300 border border-yellow-400"
                        : "text-zinc-400"
                    }`}
                  >
                    {p}
                  </button>
                ))
              : (["silver", "gold", "diamond"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setHotelPlan(p)}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                      hotelPlan === p
                        ? "bg-white text-emerald-800 border border-emerald-500 shadow-sm"
                        : "text-slate-500"
                    }`}
                  >
                    {p}
                  </button>
                ))}
          </div>
        </div>

        {/* Comparison Table Card */}
        <div
          className={`rounded-3xl p-4 mb-5 border ${
            isCard
              ? "bg-[#121216]/92 border-yellow-400/25"
              : "bg-white/92 border-emerald-100 shadow-[0_12px_28px_rgba(6,95,70,0.06)]"
          }`}
        >
          <div
            className={`flex items-center justify-between text-[11px] font-black pb-2.5 mb-2 border-b ${
              isCard ? "border-white/10 text-zinc-200" : "border-emerald-100 text-slate-700"
            }`}
          >
            <span>What you get</span>
            <div className="flex gap-2 shrink-0">
              <span className="w-12 text-center opacity-55">{colLeft}</span>
              <span className={`w-14 text-center ${isCard ? "text-yellow-400" : "text-emerald-600"}`}>
                {colRight}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {rows.map(([label, leftVal, rightVal]) => (
              <div key={label} className="flex items-center justify-between text-xs gap-2">
                <span className={isCard ? "text-zinc-200" : "text-slate-700"}>{label}</span>
                <div className="flex gap-2 shrink-0 font-extrabold">
                  <span className="w-12 text-center opacity-45">{leftVal}</span>
                  <span className={`w-14 text-center ${isCard ? "text-yellow-400" : "text-emerald-600"}`}>
                    {rightVal}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notched 25% OFF Coupon Ticket */}
        <div
          className={`relative rounded-2xl p-4 border mb-6 ${
            isCard
              ? "bg-gradient-to-br from-[#27200e] via-[#171308] to-[#30250c] border-yellow-400/55"
              : "bg-gradient-to-br from-emerald-50 via-emerald-100 to-yellow-50 border-emerald-500"
          }`}
        >
          <span
            className={`absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border ${
              isCard ? "bg-[#070709] border-yellow-400/55" : "bg-[#f2fbf6] border-emerald-500"
            }`}
          />
          <span
            className={`absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full border ${
              isCard ? "bg-[#070709] border-yellow-400/55" : "bg-[#f2fbf6] border-emerald-500"
            }`}
          />
          <div
            className={`flex items-center justify-between pb-2.5 mb-2.5 border-b border-dashed ${
              isCard ? "border-yellow-400/35" : "border-emerald-700/25"
            }`}
          >
            <div>
              <div className={`text-sm font-black tracking-wider ${isCard ? "text-yellow-300" : "text-emerald-900"}`}>
                TABLEPE25
              </div>
              <div className={`text-[11px] ${isCard ? "text-zinc-300" : "text-slate-600"}`}>
                Get 25% off on your full payment
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCouponApplied((v) => !v)}
              className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider active:scale-95 transition ${
                isCard
                  ? couponApplied
                    ? "bg-emerald-500 text-zinc-950"
                    : "bg-yellow-400/20 text-yellow-300 border border-yellow-400/45"
                  : couponApplied
                  ? "bg-emerald-600 text-white"
                  : "bg-emerald-900 text-white"
              }`}
            >
              {couponApplied ? "APPLIED" : "APPLY"}
            </button>
          </div>
          <div className={`text-center text-lg font-black ${isCard ? "text-yellow-400" : "text-emerald-900"}`}>
            25% OFF on Full Payment
          </div>
        </div>

        {/* Bottom CTA & Clickable TablePe Brand Link */}
        <div className="mt-auto pt-2 space-y-3">
          <a
            href={WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className={`block w-full py-4 rounded-full text-center text-sm font-black tracking-wide active:scale-[0.98] transition ${
              isCard
                ? "bg-gradient-to-b from-yellow-300 to-amber-500 text-zinc-950 shadow-[0_14px_30px_-8px_rgba(250,204,21,0.5)]"
                : "bg-gradient-to-b from-emerald-600 to-emerald-800 text-white shadow-[0_14px_30px_-8px_rgba(5,150,105,0.4)]"
            }`}
          >
            Experience Pro &gt;
          </a>

          <p className={`text-center text-[11px] font-bold ${isCard ? "text-zinc-400" : "text-slate-600"}`}>
            Powered by{" "}
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className={`underline underline-offset-4 ${isCard ? "text-yellow-300" : "text-emerald-700"}`}
            >
              TablePe
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
