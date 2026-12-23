"use client";

import React, { useMemo, useState } from "react";
import QRCode from "qrcode";
import { supabase } from "@/lib/supabase";

interface HqSocialCardsTabProps {
  cards: any[];
  onRefresh: () => void;
  showToast?: (msg: string) => void;
}

function getTrialDaysLeft(card: any): number | null {
  const cp = card?.settings?.cardPlan || "trial";
  if (cp === "pro" || cp === "basic") return null;
  const end = card?.settings?.trialEndsAt ? new Date(card.settings.trialEndsAt).getTime() : 0;
  if (!end) return 30;
  return Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24));
}

export default function HqSocialCardsTab({ cards, onRefresh, showToast }: HqSocialCardsTabProps) {
  const [prefix, setPrefix] = useState("TP");
  const [qty, setQty] = useState(5);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<"all" | "unclaimed" | "claimed">("all");
  const [q, setQ] = useState("");
  const [localMsg, setLocalMsg] = useState("");
  const [showPrintGuide, setShowPrintGuide] = useState(true);

  function notify(msg: string) {
    if (showToast) showToast(msg);
    setLocalMsg(msg);
    setTimeout(() => setLocalMsg(""), 2600);
  }

  const origin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://tablepe-app.vercel.app";

  const claimedCount = useMemo(() => cards.filter((c) => c.settings?.claimed).length, [cards]);
  const unclaimedCount = cards.length - claimedCount;
  const totalScans = useMemo(
    () => cards.reduce((acc, c) => acc + Number(c.settings?.scans || 0), 0),
    [cards]
  );

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return cards.filter((c) => {
      const isClaimed = !!c.settings?.claimed;
      if (filter === "claimed" && !isClaimed) return false;
      if (filter === "unclaimed" && isClaimed) return false;
      if (!s) return true;
      const code = String(c.settings?.cardCode || c.id || "").toLowerCase();
      const name = String(c.name || "").toLowerCase();
      const pin = String(c.settings?.cardPin || "").toLowerCase();
      return code.includes(s) || name.includes(s) || pin.includes(s);
    });
  }, [cards, filter, q]);

  async function generateCards() {
    const cleanPrefix = (prefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, "") || "TP").slice(0, 6);
    const count = Math.max(1, Math.min(50, Number(qty || 1)));
    setCreating(true);

    let maxNum = 100;
    const regex = new RegExp(`^${cleanPrefix}-(\\d+)$`);
    for (const c of cards) {
      const code = String(c.settings?.cardCode || c.id.replace(/^card-/, "")).toUpperCase();
      const m = code.match(regex);
      if (m) {
        const n = Number(m[1]);
        if (n > maxNum) maxNum = n;
      }
    }

    const rows = Array.from({ length: count }, (_, idx) => {
      const code = `${cleanPrefix}-${maxNum + idx + 1}`;
      return {
        id: `card-${code}`,
        name: code,
        owner_name: "Unclaimed Card",
        pin: `CARD-${code}`,
        plan: "silver",
        theme: "emerald",
        active_by_admin: true,
        settings: {
          portalType: "social_card",
          cardPlan: "trial",
          cardPin: "",
          activationCode: String(Math.floor(1000 + Math.random() * 9000)),
          cardCode: code,
          claimed: false,
          scans: 0,
          trialEndsAt: "",
          tagline: "",
          emoji: "",
          reviewUrl: "",
          instagram: "",
          whatsapp: "",
          upiId: "",
          youtube: "",
          facebook: "",
        },
      };
    });

    const { error } = await supabase.from("hotels").insert(rows);
    setCreating(false);
    if (error) {
      notify(`त्रुटी: ${error?.message || "कार्ड्स तयार झाली नाहीत"}`);
      return;
    }
    notify(`${count} नवीन 3D Gold QR कार्ड्स तयार झाली.`);
    onRefresh();
  }

  async function setCardPlan(card: any, nextPlan: "trial" | "basic" | "pro") {
    const nextSettings = {
      ...(card.settings || {}),
      cardPlan: nextPlan,
      trialEndsAt:
        nextPlan === "trial"
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          : card.settings?.trialEndsAt || "",
    };
    const { error } = await supabase
      .from("hotels")
      .update({ settings: nextSettings })
      .eq("id", card.id);
    if (!error) {
      notify(
        nextPlan === "trial"
          ? "30 दिवसांचा फ्री ट्रायल सुरू"
          : `प्लॅन बदलला: ${nextPlan.toUpperCase()}`
      );
      onRefresh();
    }
  }

  async function updatePayment(card: any, nextPaid: number, activate8MonthWarranty = false) {
    const now = new Date();
    const warrantyEnd = new Date(now.getTime() + 240 * 24 * 60 * 60 * 1000).toISOString();
    const nextSettings: any = {
      ...(card.settings || {}),
      paidAmount: Math.max(0, nextPaid),
      cardPlan: nextPaid >= 1200 ? "pro" : (card.settings?.cardPlan || "trial"),
    };
    if (activate8MonthWarranty || nextPaid >= 1500) {
      nextSettings.warrantyEndsAt = card.settings?.warrantyEndsAt || warrantyEnd;
    } else if (nextPaid === 0) {
      nextSettings.warrantyEndsAt = "";
    }
    const { error } = await supabase
      .from("hotels")
      .update({ settings: nextSettings })
      .eq("id", card.id);
    if (!error) {
      notify(
        nextPaid >= 1500
          ? "₹1,500 पूर्ण — 8 महिने वॉरंटी सुरू"
          : nextPaid >= 1200
          ? "₹1,200 पूर्ण — लाईफटाईम फ्री सुरू"
          : `पेमेंट अपडेट: ₹${nextPaid}`
      );
      onRefresh();
    }
  }

  async function toggleActive(card: any) {
    const next = card.active_by_admin === false ? true : false;
    const { error } = await supabase
      .from("hotels")
      .update({ active_by_admin: next })
      .eq("id", card.id);
    if (!error) {
      notify(next ? "कार्ड सुरू केलं" : "कार्ड तात्पुरतं बंद केलं");
      onRefresh();
    }
  }

  async function downloadStandeePng(card: any) {
    const code = String(card.settings?.cardCode || card.id.replace(/^card-/, "")).toUpperCase();
    const url = `${origin}/c/${code}`;
    try {
      const qrDataUrl = await QRCode.toDataURL(url, {
        width: 560,
        margin: 2,
        color: { dark: "#09090b", light: "#ffffff" },
      });

      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 1000;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Futuristic Obsidian Black background
      const bg = ctx.createLinearGradient(0, 0, 1000, 1000);
      bg.addColorStop(0, "#09090b");
      bg.addColorStop(0.55, "#111113");
      bg.addColorStop(1, "#050506");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1000, 1000);

      // Subtle glowing yellow top accent arc
      const glow = ctx.createRadialGradient(500, 140, 20, 500, 140, 420);
      glow.addColorStop(0, "rgba(250, 204, 21, 0.22)");
      glow.addColorStop(1, "rgba(250, 204, 21, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1000, 420);

      // Outer razor golden frame
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(28, 28, 944, 944, 48);
      ctx.stroke();

      // Inner futuristic hairline border
      ctx.strokeStyle = "rgba(250, 204, 21, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(48, 48, 904, 904, 36);
      ctx.stroke();

      // Tech corner brackets
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 8;
      const b = 36, len = 46;
      // TL
      ctx.beginPath(); ctx.moveTo(b, b + len); ctx.lineTo(b, b); ctx.lineTo(b + len, b); ctx.stroke();
      // TR
      ctx.beginPath(); ctx.moveTo(1000 - b - len, b); ctx.lineTo(1000 - b, b); ctx.lineTo(1000 - b, b + len); ctx.stroke();
      // BL
      ctx.beginPath(); ctx.moveTo(b, 1000 - b - len); ctx.lineTo(b, 1000 - b); ctx.lineTo(b + len, 1000 - b); ctx.stroke();
      // BR
      ctx.beginPath(); ctx.moveTo(1000 - b - len, 1000 - b); ctx.lineTo(1000 - b, 1000 - b); ctx.lineTo(1000 - b, 1000 - b - len); ctx.stroke();

      // Header text (NO shop name - universal bulk-print card!)
      ctx.textAlign = "center";
      ctx.fillStyle = "#facc15";
      ctx.font = "900 30px sans-serif";
      ctx.fillText("CONNECT WITH US ON", 500, 128);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 96px sans-serif";
      ctx.fillText("SOCIALS!", 500, 226);

      // Gold separator beam
      const beam = ctx.createLinearGradient(160, 0, 840, 0);
      beam.addColorStop(0, "rgba(250,204,21,0)");
      beam.addColorStop(0.5, "#facc15");
      beam.addColorStop(1, "rgba(250,204,21,0)");
      ctx.fillStyle = beam;
      ctx.fillRect(160, 256, 680, 5);

      // 4 Social-Media-Only Icon Pills (NO UPI)
      const pills = [
        { label: "Instagram", bg: "#e11d48", fg: "#ffffff" },
        { label: "Google", bg: "#facc15", fg: "#09090b" },
        { label: "WhatsApp", bg: "#16a34a", fg: "#ffffff" },
        { label: "YouTube", bg: "#dc2626", fg: "#ffffff" },
      ];
      pills.forEach((p, i) => {
        const px = 98 + i * 206;
        ctx.fillStyle = p.bg;
        ctx.beginPath();
        ctx.roundRect(px, 294, 186, 64, 32);
        ctx.fill();
        ctx.fillStyle = p.fg;
        ctx.font = "900 26px sans-serif";
        ctx.fillText(p.label, px + 93, 336);
      });

      // Split section: Left = Camera Scan Info, Right = Crisp White QR Plate
      // Vertical divider
      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(410, 420);
      ctx.lineTo(410, 845);
      ctx.stroke();

      // Circular badge on divider
      ctx.fillStyle = "#09090b";
      ctx.beginPath();
      ctx.arc(410, 632, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#facc15";
      ctx.font = "900 22px sans-serif";
      ctx.fillText("→", 410, 640);

      // Left scan reticle icon
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 8;
      const sx = 235, sy = 540, sr = 62, sl = 24;
      ctx.beginPath(); ctx.moveTo(sx-sr, sy-sr+sl); ctx.lineTo(sx-sr, sy-sr); ctx.lineTo(sx-sr+sl, sy-sr); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx+sr-sl, sy-sr); ctx.lineTo(sx+sr, sy-sr); ctx.lineTo(sx+sr, sy-sr+sl); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx-sr, sy+sr-sl); ctx.lineTo(sx-sr, sy+sr); ctx.lineTo(sx-sr+sl, sy+sr); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx+sr-sl, sy+sr); ctx.lineTo(sx+sr, sy+sr); ctx.lineTo(sx+sr, sy+sr-sl); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.roundRect(sx-32, sy-22, 64, 44, 10); ctx.fill();
      ctx.fillStyle = "#09090b";
      ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#facc15";
      ctx.font = "900 32px sans-serif";
      ctx.fillText("SCAN WITH", 235, 658);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("CAMERA", 235, 698);
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "bold 21px sans-serif";
      ctx.fillText("NO APP NEEDED", 235, 738);
      ctx.fillText("INSTANT OPEN", 235, 768);

      // Right QR White Plate
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(470, 412, 438, 438, 34);
      ctx.fill();
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 6;
      ctx.stroke();

      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 495, 437, 388, 388);
        ctx.fillStyle = "#a1a1aa";
        ctx.font = "bold 24px sans-serif";
        ctx.fillText(`Powered by TablePe  •  ${code}`, 500, 922);

        const a = document.createElement("a");
        a.download = `TablePe_SocialCard_1x1_${code}.png`;
        a.href = canvas.toDataURL("image/png");
        a.click();
        notify(`${code} 1:1 QR कार्ड डाउनलोड झालं.`);
      };
      img.src = qrDataUrl;
    } catch {
      notify("QR तयार करताना त्रुटी आली");
    }
  }

  async function resetCard(card: any) {
    const code = String(card.settings?.cardCode || card.id.replace(/^card-/, "")).toUpperCase();
    if (!confirm(`${code} रिसेट करून पुन्हा रिकामा (Unclaimed) करायचं का?`)) return;
    const { error } = await supabase
      .from("hotels")
      .update({
        name: code,
        pin: `CARD-${code}`,
        plan: "silver",
        active_by_admin: true,
        settings: {
          portalType: "social_card",
          cardPlan: "trial",
          cardPin: "",
          activationCode: String(Math.floor(1000 + Math.random() * 9000)),
          cardCode: code,
          claimed: false,
          scans: 0,
          trialEndsAt: "",
          tagline: "",
          emoji: "",
          reviewUrl: "",
          instagram: "",
          whatsapp: "",
          upiId: "",
          youtube: "",
          facebook: "",
        },
      })
      .eq("id", card.id);
    if (!error) {
      notify(`${code} रिसेट झालं`);
      onRefresh();
    }
  }

  async function deleteCard(card: any) {
    const code = String(card.settings?.cardCode || card.id.replace(/^card-/, "")).toUpperCase();
    if (!confirm(`${code} कायमचं डिलीट करायचं का?`)) return;
    const { error } = await supabase.from("hotels").delete().eq("id", card.id);
    if (!error) {
      notify(`${code} डिलीट झालं`);
      onRefresh();
    }
  }

  return (
    <div key="tab-cards" className="tp-tab-enter space-y-3">
      {localMsg && (
        <div className="bg-zinc-950 border border-yellow-400 text-yellow-300 text-xs font-black px-4 py-2 rounded-2xl text-center">
          {localMsg}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-center">
          <div className="text-lg font-black text-yellow-400">{unclaimedCount}</div>
          <div className="text-[10px] font-bold text-zinc-400">रिकामा (Stock)</div>
        </div>
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-center">
          <div className="text-lg font-black text-emerald-400">{claimedCount}</div>
          <div className="text-[10px] font-bold text-zinc-400">Live (Claimed)</div>
        </div>
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 text-center">
          <div className="text-lg font-black text-white">{totalScans}</div>
          <div className="text-[10px] font-bold text-zinc-400">एकूण स्कॅन्स</div>
        </div>
      </div>

      {/* Generator Card (Yellow & Black) */}
      <div className="bg-zinc-950 border border-yellow-400/40 rounded-3xl p-4 space-y-3 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-yellow-400">नवीन 3D Social Cards जनरेट करा</h2>
            <p className="text-[11px] text-zinc-400">
              1 महिना फ्री ट्रायलसह Yellow & Black कार्ड. दुकानदार वेगळ्या <span className="text-yellow-300 font-bold">/card-admin</span> अ‍ॅपवरून कंट्रोल करेल!
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
            <a
              href="/c/DEMO"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-yellow-400/50 text-yellow-300 text-[10px] font-black text-center"
            >
              डेमो पहा
            </a>
            <a
              href="/card-admin"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 rounded-xl bg-yellow-400 text-zinc-950 text-[10px] font-black text-center"
            >
              Admin App ↗
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={prefix}
            onChange={(e) => setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
            placeholder="Prefix"
            className="w-20 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-black text-yellow-400 text-center uppercase outline-none"
          />
          <div className="flex gap-1">
            {[1, 5, 10, 20].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQty(n)}
                className={`px-2.5 py-2 rounded-xl text-xs font-black border transition ${
                  qty === n
                    ? "bg-yellow-400 text-zinc-950 border-yellow-300"
                    : "bg-zinc-900 text-zinc-300 border-zinc-700"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={creating}
            onClick={generateCards}
            className="flex-1 min-w-[140px] py-2 px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 text-xs font-black shadow-lg active:scale-95 transition disabled:opacity-60"
          >
            {creating ? "तयार होत आहे..." : `＋ ${qty} कार्ड्स बनवा`}
          </button>
        </div>
      </div>

      {/* Print & Size Guide (Yellow & Black Reference) */}
      <div className="bg-zinc-950 border border-yellow-400/30 rounded-3xl p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => setShowPrintGuide((v) => !v)}
          className="w-full flex items-center justify-between gap-2 text-left"
        >
          <div>
            <h3 className="text-xs font-black text-yellow-400">प्रिंट व साईझ गाईड (लक्षात ठेवण्यासाठी)</h3>
            <p className="text-[10px] text-zinc-400">प्रिंटिंग दुकानात दाखवा — योग्य साईझ व पेपर येथे सेव्ह आहे.</p>
          </div>
          <span className="text-[10px] font-black px-2.5 py-1 rounded-xl bg-zinc-900 border border-yellow-400/30 text-yellow-300">
            {showPrintGuide ? "▲ बंद" : "▼ पहा"}
          </span>
        </button>

        {showPrintGuide && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-zinc-800 text-[11px]">
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-2.5 space-y-1">
              <div className="font-black text-yellow-300">कार्ड व स्टँडी साईझ</div>
              <p className="text-zinc-300">• <b>काऊंटर स्टँडी (बेस्ट):</b> 4×4, 5×5 किंवा 6×6 इंच (1:1 स्क्वेअर)</p>
              <p className="text-zinc-300">• <b>QR ची साईझ:</b> किमान 4×4 ते 5×5 सेमी मोठी ठेवा</p>
              <p className="text-zinc-400 text-[10px]">डाऊनलोड इमेज साईझ: 1000×1000 px (1:1 स्क्वेअर • Social Only)</p>
            </div>
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-2.5 space-y-1">
              <div className="font-black text-yellow-300">पेपर व लॅमिनेशन</div>
              <p className="text-zinc-300">• <b>पेपर:</b> 300 GSM आर्ट कार्ड / ग्लॉसी फोटो पेपर</p>
              <p className="text-zinc-300">• <b>मजबूत ऑप्शन:</b> 3mm Sunboard + Vinyl Sticker</p>
              <p className="text-zinc-300">• <b>लॅमिनेशन:</b> Matte (कमी चमकणारं) — स्कॅन फास्ट होतो!</p>
            </div>
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-2.5 space-y-1">
              <div className="font-black text-yellow-300">खर्च व विक्री दर (अंदाजे)</div>
              <p className="text-zinc-300">• <b>लॅमिनेटेड कार्ड:</b> खर्च ₹15–₹25 → विक्री ₹199–₹299</p>
              <p className="text-zinc-300">• <b>Acrylic Standee:</b> खर्च ₹50–₹90 → विक्री ₹499–₹799</p>
            </div>
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-2.5 space-y-1">
              <div className="font-black text-yellow-300">कुठे बनवून मिळेल?</div>
              <p className="text-zinc-300">• प्लेन Acrylic Stand: Trophy / Signage / Laser Cutting शॉप</p>
              <p className="text-zinc-300">• प्रिंटिंग: Digital Print / Xerox शॉप (A4 वर 4 कार्ड्स)</p>
              <p className="text-zinc-400 text-[10px]">होलसेल: Crawford Market / Abdul Rehman St. (मुंबई)</p>
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="कार्ड कोड (TP-101) किंवा दुकानाचं नाव शोधा..."
          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-yellow-400"
        />
        <div className="flex gap-1.5">
          {[
            { id: "all", label: "सगळी" },
            { id: "unclaimed", label: "रिकामा" },
            { id: "claimed", label: "Live" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id as any)}
              className={`px-3 py-2 rounded-xl text-[11px] font-black border ${
                filter === t.id
                  ? "bg-yellow-400 text-zinc-950 border-yellow-300"
                  : "bg-zinc-950 text-zinc-300 border-zinc-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards List with Plan, Trial & ON/OFF Controls */}
      {filtered.length === 0 ? (
        <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-8 text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl border border-yellow-400/35 bg-gradient-to-b from-zinc-800 to-zinc-950 flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,235,150,0.2)]"><span className="text-xs font-black tracking-widest text-yellow-400">QR</span></div>
          <p className="text-xs font-bold text-zinc-400">अजून एकही कार्ड बनवलेलं नाही. वरून +5 कार्ड्स बनवा!</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((card) => {
            const code = String(card.settings?.cardCode || card.id.replace(/^card-/, "")).toUpperCase();
            const isClaimed = !!card.settings?.claimed;
            const isPaused = card.active_by_admin === false;
            const url = `${origin}/c/${code}`;
            const scans = Number(card.settings?.scans || 0);
            const trialDays = isClaimed ? getTrialDaysLeft(card) : null;

            return (
              <div
                key={card.id}
                className={`rounded-3xl p-4 border space-y-3 bg-zinc-950 ${
                  isPaused
                    ? "border-rose-500/40"
                    : isClaimed
                    ? "border-yellow-400/35"
                    : "border-zinc-800"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-sm font-black text-yellow-400">{code}</span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          isPaused
                            ? "bg-rose-500/20 text-rose-300"
                            : isClaimed
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {isPaused ? "बंद" : isClaimed ? "Live" : "रिकामा"}
                      </span>
                      <span className="text-[10px] font-bold text-white bg-zinc-900 border border-zinc-700 px-2 py-0.5 rounded-full">
                        {scans} स्कॅन
                      </span>
                      {trialDays !== null && (
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            trialDays <= 0
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-yellow-400 text-zinc-950"
                          }`}
                        >
                          {trialDays <= 0 ? "Trial संपला" : `${trialDays}d बाकी`}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-zinc-200 truncate">
                      {isClaimed ? `${card.name}  •  PIN: ${card.settings?.cardPin || "—"}` : `Setup Code: ${card.settings?.activationCode || "—"} (फक्त दुकानदाराला द्या)`}
                    </p>
                  </div>

                  {/* ON / OFF Switch just like Hotels & Shops */}
                  <button
                    type="button"
                    onClick={() => toggleActive(card)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-[10px] font-black border ${
                      isPaused
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                        : "bg-rose-500/15 text-rose-300 border-rose-500/35"
                    }`}
                  >
                    {isPaused ? "सुरू करा" : "बंद करा"}
                  </button>
                </div>

                {/* Payment Tracker (₹100/mo -> ₹1,200 Free | ₹1,500 + 8-Month Warranty) */}
                {(() => {
                  const paid = Number(card.settings?.paidAmount || 0);
                  const pct = Math.min(100, Math.round((paid / 1200) * 100));
                  const has8m = paid >= 1500 || Boolean(card.settings?.warrantyEndsAt);
                  const c = card.settings?.clicks || {};
                  const totalClicks =
                    Number(c.review || 0) +
                    Number(c.instagram || 0) +
                    Number(c.whatsapp || 0) +
                    Number(c.youtube || 0) +
                    Number(c.facebook || 0);
                  return (
                    <div className="rounded-2xl bg-slate-950/75 border border-yellow-400/20 p-2.5 space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-black">
                        <span className="text-yellow-300">
                          जमा: ₹{paid} / ₹1,200 {has8m ? "• 8M वॉरंटी ON" : ""}
                        </span>
                        <span className="text-slate-300">{totalClicks} क्लिक</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => updatePayment(card, paid + 100)}
                          className="px-2 py-1 rounded-lg bg-zinc-900 border border-yellow-400/35 text-yellow-300 text-[10px] font-black"
                        >
                          + ₹100
                        </button>
                        <button
                          type="button"
                          onClick={() => updatePayment(card, 1200)}
                          className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black"
                        >
                          ₹1,200 Free
                        </button>
                        <button
                          type="button"
                          onClick={() => updatePayment(card, 1500, true)}
                          className="px-2 py-1 rounded-lg bg-yellow-400 text-zinc-950 text-[10px] font-black"
                        >
                          ₹1,500 (8M)
                        </button>
                        {paid > 0 && (
                          <button
                            type="button"
                            onClick={() => updatePayment(card, 0)}
                            className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-400 text-[10px] font-bold"
                          >
                            0 करा
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Plan Selector (1M Trial / Basic / Pro) */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(["trial", "basic", "pro"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setCardPlan(card, p)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border transition ${
                        (card.settings?.cardPlan || "trial") === p
                          ? "bg-yellow-400 text-zinc-950 border-yellow-300"
                          : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white"
                      }`}
                    >
                      {p === "trial" ? "1M Trial" : p}
                    </button>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadStandeePng(card)}
                    className="px-3 py-1.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 text-[11px] font-black active:scale-95 transition"
                  >
                    QR स्टँडी
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(url);
                        notify(`${code} लिंक कॉपी झाली`);
                      } catch {}
                    }}
                    className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-[11px] font-bold"
                  >
                    कॉपी
                  </button>
                  <a
                    href={`/c/${code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-yellow-400/35 text-yellow-300 text-[11px] font-bold"
                  >
                    उघडा
                  </a>
                  {isClaimed && (
                    <button
                      type="button"
                      onClick={() => resetCard(card)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-amber-500/35 text-amber-300 text-[11px] font-bold"
                    >
                      रिसेट
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteCard(card)}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-500/35 text-[11px] font-bold"
                  >
                    डिलीट
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
