"use client";

import { useEffect, useMemo, useState } from "react";

interface SmartDiaryCalciProps {
  darkMode: boolean;
  voiceLang: "mr-IN" | "hi-IN" | "en-IN";
  onSendAmount: (target: "income" | "expense" | "udhar", amount: number, note: string) => void;
}

function safeEvalMath(raw: string): number {
  const cleaned = raw
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/[^0-9+\-*/.() ]/g, "")
    .trim();
  if (!cleaned) return 0;
  const trimmed = cleaned.replace(/[+\-*/.\s]+$/, "");
  if (!trimmed) return 0;
  try {
    // eslint-disable-next-line no-new-func
    const res = Function(`"use strict"; return (${trimmed})`)();
    if (typeof res === "number" && Number.isFinite(res)) {
      return Math.round(res * 100) / 100;
    }
    return 0;
  } catch {
    return 0;
  }
}

export default function SmartDiaryCalci({ darkMode, voiceLang, onSendAmount }: SmartDiaryCalciProps) {
  const [expr, setExpr] = useState("");
  const [tape, setTape] = useState<{ expr: string; total: number; time: string }[]>([]);
  const [toolMode, setToolMode] = useState<"none" | "change" | "weight">("none");
  const [paidCash, setPaidCash] = useState("");
  const [ratePerKg, setRatePerKg] = useState("");
  const [listening, setListening] = useState(false);

  useEffect(() => {
    try {
      const savedExpr = localStorage.getItem("tp_diary_calci_expr");
      const savedTape = localStorage.getItem("tp_diary_calci_tape");
      if (savedExpr) setExpr(savedExpr);
      if (savedTape) setTape(JSON.parse(savedTape));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("tp_diary_calci_expr", expr);
    } catch {}
  }, [expr]);

  useEffect(() => {
    try {
      localStorage.setItem("tp_diary_calci_tape", JSON.stringify(tape.slice(0, 12)));
    } catch {}
  }, [tape]);

  const liveTotal = useMemo(() => safeEvalMath(expr), [expr]);
  const changeBack = useMemo(() => {
    const p = Number(paidCash || 0);
    return p > 0 ? Math.round((p - liveTotal) * 100) / 100 : 0;
  }, [paidCash, liveTotal]);

  function buzz(ms = 10) {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {}
    }
  }

  function tapKey(k: string) {
    buzz(k === "=" ? 18 : 10);
    if (k === "C") {
      setExpr("");
      return;
    }
    if (k === "⌫") {
      setExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (k === "=") {
      if (!expr.trim()) return;
      const t = safeEvalMath(expr);
      const entry = {
        expr,
        total: t,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setTape((prev) => [entry, ...prev].slice(0, 12));
      setExpr(String(t));
      return;
    }
    setExpr((prev) => prev + k);
  }

  function applyPercent(pct: number, mode: "add" | "sub") {
    buzz(14);
    const base = liveTotal || 0;
    if (base <= 0) return;
    const next = mode === "add" ? base * (1 + pct / 100) : base * (1 - pct / 100);
    const rounded = Math.round(next * 100) / 100;
    const label = `${base} ${mode === "add" ? `+ ${pct}%` : `- ${pct}%`}`;
    setTape((prev) =>
      [
        { expr: label, total: rounded, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
        ...prev,
      ].slice(0, 12)
    );
    setExpr(String(rounded));
  }

  function addWeightPrice(grams: number) {
    buzz(12);
    const rate = Number(ratePerKg || 0);
    if (rate <= 0) return;
    const amt = Math.round(((rate * grams) / 1000) * 100) / 100;
    setExpr((prev) => {
      const p = prev.trim();
      if (!p || /[+\-×÷]$/.test(p)) return `${p}${amt}`;
      return `${p}+${amt}`;
    });
  }

  function startVoiceCalc() {
    if (typeof window === "undefined") return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    try {
      const rec = new SR();
      rec.lang = voiceLang;
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (e: any) => {
        const spoken = String(e.results?.[0]?.[0]?.transcript || "").toLowerCase();
        const mapped = spoken
          .replace(/अधिक|प्लस|plus|add|जमा|आणि/g, "+")
          .replace(/वजा|मायनस|minus|less/g, "-")
          .replace(/गुणिले|गुणा|multiply|into|x/g, "×")
          .replace(/भागिले|भाग|divide/g, "÷")
          .replace(/[^0-9+\-×÷.]/g, "");
        if (mapped) setExpr((prev) => (prev ? `${prev}+${mapped}` : mapped));
        setListening(false);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  }

  const shell = darkMode
    ? "bg-gradient-to-b from-[#0f172a] via-[#0b1220] to-[#060a14] border border-white/[0.09] text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85),0_0_0_1px_rgba(163,230,53,0.08)]"
    : "bg-gradient-to-b from-white via-slate-50/80 to-emerald-50/40 border border-slate-200/90 text-slate-900 shadow-[0_18px_45px_-22px_rgba(15,23,42,0.22)]";

  const screenBg = darkMode
    ? "bg-[#050912]/90 border border-white/[0.08] shadow-[inset_0_2px_18px_rgba(0,0,0,0.75)]"
    : "bg-gradient-to-br from-slate-950 via-slate-900 to-[#0a1a16] text-white border border-slate-800 shadow-[inset_0_2px_14px_rgba(0,0,0,0.5)]";

  const numBtn = darkMode
    ? "bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.07] text-slate-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
    : "bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.9)]";

  const opBtn = darkMode
    ? "bg-lime-400/[0.12] hover:bg-lime-400/[0.2] border border-lime-400/25 text-lime-300 shadow-[inset_0_1px_0_rgba(163,230,53,0.18)]"
    : "bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 shadow-sm";

  const chipBtn = darkMode
    ? "bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-slate-200"
    : "bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-sm";

  const totalText = liveTotal.toLocaleString("en-IN");

  return (
    <div className={`relative overflow-hidden rounded-[28px] p-4 space-y-3 ${shell}`}>
      {/* Ambient top glow */}
      <div
        className="pointer-events-none absolute -top-16 -right-12 h-40 w-40 rounded-full blur-3xl opacity-25"
        style={{ background: "radial-gradient(circle, #a3e635 0%, #10b981 55%, transparent 75%)" }}
      />

      {/* Premium Header */}
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-2xl bg-gradient-to-br from-lime-300 via-lime-400 to-emerald-500 text-slate-950 flex items-center justify-center text-sm font-black shadow-[0_6px_18px_-4px_rgba(163,230,53,0.55)]">
            ∑
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-[13px] font-black tracking-tight leading-none">स्मार्ट कॅल्सी</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-1.5 py-[2px] text-[9px] font-black tracking-wider text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-400 animate-pulse" />
                LIVE
              </span>
            </div>
            <p className={`text-[10px] mt-0.5 ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
              आपोआप बेरीज • GST • सुट्टे • Kg/g
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={startVoiceCalc}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border transition active:scale-95 ${
              listening
                ? "bg-rose-500 text-white border-rose-400 animate-pulse shadow-[0_0_16px_rgba(244,63,94,0.5)]"
                : chipBtn
            }`}
          >
            {listening ? "🎙️ ऐकत आहे" : "🎤 बोलून"}
          </button>
          {tape.length > 0 && (
            <button
              type="button"
              onClick={() => {
                buzz(10);
                setTape([]);
              }}
              className={`px-2 py-1.5 rounded-xl text-[10px] font-bold transition ${
                darkMode ? "text-slate-400 hover:text-white hover:bg-white/10" : "text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
              }`}
            >
              साफ
            </button>
          )}
        </div>
      </div>

      {/* Recessed Obsidian Display + Scrollable Bill Tape */}
      <div className={`relative rounded-[22px] px-3.5 py-3 space-y-2 ${screenBg}`}>
        {tape.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {tape.slice(0, 6).map((t, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  buzz(8);
                  setExpr(String(t.total));
                }}
                className="shrink-0 flex items-center gap-1 text-[10px] font-mono bg-white/[0.06] hover:bg-white/[0.12] text-emerald-200/90 px-2 py-1 rounded-lg border border-white/[0.08] transition"
              >
                <span className="text-slate-400">{t.time}</span>
                <span>{t.expr}</span>
                <span className="text-lime-300 font-bold">= ₹{t.total}</span>
              </button>
            ))}
          </div>
        )}

        <div className="text-right font-mono text-xs text-slate-400 min-h-[16px] tracking-wide truncate">
          {expr || "रक्कम टाका किंवा बोला..."}
        </div>

        <div className="flex items-end justify-between gap-2 pt-0.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 pb-1">
            एकूण
          </span>
          <div
            className="text-right font-black tabular-nums tracking-tight leading-none bg-gradient-to-r from-white via-lime-200 to-emerald-300 bg-clip-text text-transparent"
            style={{ fontSize: totalText.length > 9 ? "1.65rem" : "2.25rem" }}
          >
            ₹{totalText}
          </div>
        </div>
      </div>

      {/* Quick Utility Chips */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {[
          { label: "+5% GST", fn: () => applyPercent(5, "add") },
          { label: "+12% GST", fn: () => applyPercent(12, "add") },
          { label: "+18% GST", fn: () => applyPercent(18, "add") },
          { label: "-10% सूट", fn: () => applyPercent(10, "sub") },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={p.fn}
            className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-black border active:scale-95 transition ${chipBtn}`}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            buzz(10);
            setToolMode((m) => (m === "change" ? "none" : "change"));
          }}
          className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-black border active:scale-95 transition ${
            toolMode === "change"
              ? "bg-amber-400 text-slate-950 border-amber-300 shadow-[0_4px_14px_-4px_rgba(251,191,36,0.6)]"
              : chipBtn
          }`}
        >
          💵 सुट्टे पैसे
        </button>
        <button
          type="button"
          onClick={() => {
            buzz(10);
            setToolMode((m) => (m === "weight" ? "none" : "weight"));
          }}
          className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-black border active:scale-95 transition ${
            toolMode === "weight"
              ? "bg-sky-400 text-slate-950 border-sky-300 shadow-[0_4px_14px_-4px_rgba(56,189,248,0.6)]"
              : chipBtn
          }`}
        >
          ⚖️ Kg/g
        </button>
      </div>

      {/* Inline Change Back Drawer */}
      {toolMode === "change" && (
        <div
          className={`rounded-2xl p-3 border space-y-2 text-xs ${
            darkMode ? "bg-amber-500/[0.06] border-amber-400/25" : "bg-amber-50 border-amber-200"
          }`}
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`font-bold text-[11px] ${darkMode ? "text-amber-200" : "text-amber-900"}`}>
              ग्राहकाने दिले:
            </span>
            {[100, 200, 500, 2000].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  buzz(10);
                  setPaidCash(String(v));
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] active:scale-95 transition"
              >
                ₹{v}
              </button>
            ))}
            <input
              type="number"
              value={paidCash}
              onChange={(e) => setPaidCash(e.target.value)}
              placeholder="इतर ₹"
              className="w-20 rounded-lg px-2 py-1 text-xs font-black bg-white text-slate-900 border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          {Number(paidCash || 0) > 0 && (
            <div
              className={`text-center font-black py-2 rounded-xl text-sm border ${
                changeBack >= 0
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                  : "bg-rose-500/15 text-rose-400 border-rose-500/30"
              }`}
            >
              {changeBack >= 0
                ? `✅ ₹${changeBack.toLocaleString("en-IN")} सुट्टे परत द्या`
                : `⚠️ अजून ₹${Math.abs(changeBack).toLocaleString("en-IN")} कमी आहेत`}
            </div>
          )}
        </div>
      )}

      {/* Inline Weight (Kg -> g) Drawer */}
      {toolMode === "weight" && (
        <div
          className={`rounded-2xl p-3 border space-y-2 text-xs ${
            darkMode ? "bg-sky-500/[0.06] border-sky-400/25" : "bg-sky-50 border-sky-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className={`font-bold text-[11px] shrink-0 ${darkMode ? "text-sky-200" : "text-sky-900"}`}>
              ₹/Kg दर:
            </span>
            <input
              type="number"
              value={ratePerKg}
              onChange={(e) => setRatePerKg(e.target.value)}
              placeholder="उदा. 80"
              className="flex-1 rounded-lg px-2.5 py-1.5 text-xs font-black bg-white text-slate-900 border border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { g: 100, label: "100g" },
              { g: 250, label: "250g" },
              { g: 500, label: "500g" },
              { g: 750, label: "750g" },
            ].map((w) => (
              <button
                key={w.g}
                type="button"
                onClick={() => addWeightPrice(w.g)}
                className="py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-[11px] active:scale-95 transition"
              >
                +{w.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Precision Tactile Keypad */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { k: "C", cls: darkMode ? "bg-rose-500/15 hover:bg-rose-500/25 border-rose-400/25 text-rose-300" : "bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-600" },
          { k: "⌫", cls: darkMode ? "bg-amber-500/12 hover:bg-amber-500/20 border-amber-400/25 text-amber-300" : "bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-700" },
          { k: "÷", cls: opBtn },
          { k: "×", cls: opBtn },
          { k: "7", cls: numBtn },
          { k: "8", cls: numBtn },
          { k: "9", cls: numBtn },
          { k: "-", cls: opBtn },
          { k: "4", cls: numBtn },
          { k: "5", cls: numBtn },
          { k: "6", cls: numBtn },
          { k: "+", cls: opBtn },
          { k: "1", cls: numBtn },
          { k: "2", cls: numBtn },
          { k: "3", cls: numBtn },
          { k: "=", cls: "bg-gradient-to-br from-lime-300 via-lime-400 to-emerald-500 hover:brightness-105 text-slate-950 border-lime-200/70 shadow-[0_8px_20px_-6px_rgba(163,230,53,0.65)]" },
          { k: "0", cls: `${numBtn} col-span-2` },
          { k: "00", cls: numBtn },
          { k: ".", cls: numBtn },
        ].map((btn) => (
          <button
            key={btn.k}
            type="button"
            onClick={() => tapKey(btn.k)}
            className={`h-11 rounded-2xl text-[17px] font-black border transition-all duration-100 active:scale-[0.94] ${btn.cls}`}
          >
            {btn.k}
          </button>
        ))}
      </div>

      {/* 1-Tap Direct Send Action Bar */}
      <div className="grid grid-cols-3 gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            if (liveTotal <= 0) return;
            buzz(16);
            onSendAmount("income", liveTotal, expr ? `कॅल्सी (${expr})` : "कॅल्सी विक्री");
          }}
          className={`py-2.5 rounded-2xl font-black text-xs border transition active:scale-95 ${
            liveTotal > 0
              ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/40 shadow-[0_6px_16px_-6px_rgba(16,185,129,0.65)]"
              : darkMode
              ? "bg-white/[0.04] text-slate-500 border-white/[0.06]"
              : "bg-slate-100 text-slate-400 border-slate-200"
          }`}
        >
          ＋ आवक
        </button>
        <button
          type="button"
          onClick={() => {
            if (liveTotal <= 0) return;
            buzz(16);
            onSendAmount("expense", liveTotal, expr ? `कॅल्सी (${expr})` : "कॅल्सी खर्च");
          }}
          className={`py-2.5 rounded-2xl font-black text-xs border transition active:scale-95 ${
            liveTotal > 0
              ? "bg-rose-600 hover:bg-rose-500 text-white border-rose-400/40 shadow-[0_6px_16px_-6px_rgba(244,63,94,0.6)]"
              : darkMode
              ? "bg-white/[0.04] text-slate-500 border-white/[0.06]"
              : "bg-slate-100 text-slate-400 border-slate-200"
          }`}
        >
          － खर्च
        </button>
        <button
          type="button"
          onClick={() => {
            if (liveTotal <= 0) return;
            buzz(16);
            onSendAmount("udhar", liveTotal, expr ? `कॅल्सी (${expr})` : "कॅल्सी उधार");
          }}
          className={`py-2.5 rounded-2xl font-black text-xs border transition active:scale-95 ${
            liveTotal > 0
              ? "bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200/70 shadow-[0_6px_16px_-6px_rgba(251,191,36,0.6)]"
              : darkMode
              ? "bg-white/[0.04] text-slate-500 border-white/[0.06]"
              : "bg-slate-100 text-slate-400 border-slate-200"
          }`}
        >
          📒 उधार
        </button>
      </div>
    </div>
  );
}
