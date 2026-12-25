import QRCode from "qrcode";

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerR);
  ctx.closePath();
}

function drawGoogleGLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  ctx.translate(cx, cy);

  const outerR = radius;
  const thick = radius * 0.38;
  const midR = outerR - thick / 2;

  ctx.lineWidth = thick;
  ctx.lineCap = "butt";

  // Blue arc (right + crossbar)
  ctx.strokeStyle = "#4285F4";
  ctx.beginPath();
  ctx.arc(0, 0, midR, -Math.PI * 0.14, Math.PI * 0.25);
  ctx.stroke();

  // Horizontal blue bar
  ctx.fillStyle = "#4285F4";
  ctx.fillRect(0, -thick * 0.44, outerR * 0.99, thick * 0.92);

  // Green arc (bottom)
  ctx.strokeStyle = "#34A853";
  ctx.beginPath();
  ctx.arc(0, 0, midR, Math.PI * 0.24, Math.PI * 0.80);
  ctx.stroke();

  // Yellow arc (left)
  ctx.strokeStyle = "#FBBC05";
  ctx.beginPath();
  ctx.arc(0, 0, midR, Math.PI * 0.78, Math.PI * 1.24);
  ctx.stroke();

  // Red arc (top)
  ctx.strokeStyle = "#EA4335";
  ctx.beginPath();
  ctx.arc(0, 0, midR, Math.PI * 1.22, Math.PI * 1.78);
  ctx.stroke();

  ctx.restore();
}

function drawInstagramLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const half = size / 2;
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.2)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;

  const grad = ctx.createLinearGradient(cx - half, cy + half, cx + half, cy - half);
  grad.addColorStop(0, "#feda75");
  grad.addColorStop(0.28, "#fa7e1e");
  grad.addColorStop(0.55, "#d62976");
  grad.addColorStop(0.8, "#962fbf");
  grad.addColorStop(1, "#4f5bd5");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(cx - half, cy - half, size, size, size * 0.26);
  ctx.fill();
  ctx.restore();

  // White camera glyph
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = size * 0.075;
  const r = size * 0.62;
  ctx.beginPath();
  ctx.roundRect(cx - r / 2, cy - r / 2, r, r, size * 0.16);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx + size * 0.19, cy - size * 0.19, size * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWhatsAppLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.2)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;

  // White rim
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.78, cy + radius * 0.56);
  ctx.lineTo(cx - radius - 3, cy + radius + 3);
  ctx.lineTo(cx - radius * 0.22, cy + radius * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Green bubble
  ctx.save();
  const wg = ctx.createLinearGradient(cx, cy - radius, cx, cy + radius);
  wg.addColorStop(0, "#4ade80");
  wg.addColorStop(1, "#16a34a");
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.65, cy + radius * 0.52);
  ctx.lineTo(cx - radius * 0.88, cy + radius * 0.88);
  ctx.lineTo(cx - radius * 0.2, cy + radius * 0.82);
  ctx.closePath();
  ctx.fill();

  // Clean phone handset glyph
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = radius * 0.16;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx + 2, cy - 2, radius * 0.42, Math.PI * 0.62, Math.PI * 1.48);
  ctx.stroke();
  ctx.restore();
}

export async function downloadTablePeSocialCardPng(code: string, url: string): Promise<void> {
  const safeCode = (code || "TP-101").toUpperCase();
  const qrDataUrl = await QRCode.toDataURL(url, {
    width: 640,
    margin: 1,
    color: { dark: "#0b1224", light: "#ffffff" },
  });

  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Clip rounded square 1000x1000
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, 1000, 1000, 48);
  ctx.clip();

  // 1. Clean crisp pure white lower half
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1000, 1000);

  // 2. Top curved section — Royal Sapphire-Navy -> Deep Royal Violet
  const topGrad = ctx.createLinearGradient(0, 0, 1000, 420);
  topGrad.addColorStop(0, "#0b2265");
  topGrad.addColorStop(0.52, "#1e1b6e");
  topGrad.addColorStop(1, "#5b21b6");
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(1000, 0);
  ctx.lineTo(1000, 392);
  ctx.bezierCurveTo(760, 465, 650, 325, 500, 355);
  ctx.bezierCurveTo(350, 385, 210, 315, 0, 405);
  ctx.closePath();
  ctx.fill();

  // 3. Brushed metallic gold wave ribbon accent edge
  const goldGrad = ctx.createLinearGradient(0, 350, 1000, 430);
  goldGrad.addColorStop(0, "#ca8a04");
  goldGrad.addColorStop(0.35, "#fde047");
  goldGrad.addColorStop(0.65, "#eab308");
  goldGrad.addColorStop(1, "#facc15");
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(-10, 412);
  ctx.bezierCurveTo(210, 322, 350, 392, 500, 362);
  ctx.bezierCurveTo(650, 332, 760, 472, 1010, 398);
  ctx.stroke();

  // Re-clip bottom white edge slightly crisp under gold wave
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-10, 424);
  ctx.bezierCurveTo(210, 334, 350, 404, 500, 374);
  ctx.bezierCurveTo(650, 344, 760, 484, 1010, 410);
  ctx.lineTo(1010, 1010);
  ctx.lineTo(-10, 1010);
  ctx.closePath();
  ctx.fill();

  // 4. Five bright golden stars at top
  const starXs = [350, 425, 500, 575, 650];
  starXs.forEach((sx) => {
    ctx.save();
    ctx.shadowColor = "rgba(250, 204, 21, 0.5)";
    ctx.shadowBlur = 12;
    const sg = ctx.createLinearGradient(sx, 68, sx, 122);
    sg.addColorStop(0, "#fef08a");
    sg.addColorStop(0.55, "#facc15");
    sg.addColorStop(1, "#d97706");
    ctx.fillStyle = sg;
    drawStar(ctx, sx, 96, 5, 29, 13);
    ctx.fill();
    ctx.restore();
  });

  // 5. Bold clean white 2-line title
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 72px system-ui, -apple-system, sans-serif";
  ctx.fillText("Review Us &", 500, 206);
  ctx.font = "900 76px system-ui, -apple-system, sans-serif";
  ctx.fillText("Stay Connected!", 500, 290);

  // 6. Center white circle + Google Maps pin + Instagram (left) + WhatsApp (right)
  drawInstagramLogo(ctx, 240, 405, 118);
  drawWhatsAppLogo(ctx, 760, 425, 58);

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.16)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(500, 412, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(203, 213, 225, 0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(500, 412, 108, 0, Math.PI * 2);
  ctx.stroke();

  drawGoogleGLogo(ctx, 500, 412, 72);

  // 7. LEFT COLUMN: Minimal dark-navy smartphone camera-scan icon (zero NFC!)
  const lx = 265, ly = 655;
  ctx.save();
  ctx.strokeStyle = "#0f1e45";
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Smartphone body
  ctx.beginPath();
  ctx.roundRect(lx - 58, ly - 102, 116, 204, 22);
  ctx.stroke();
  // Camera notch
  ctx.beginPath();
  ctx.moveTo(lx - 18, ly - 84);
  ctx.lineTo(lx + 18, ly - 84);
  ctx.stroke();
  // Inner scan brackets (NO NFC waves)
  const br = 28, bl = 12;
  ctx.strokeStyle = "#1d4ed8";
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(lx - br, ly - br + bl); ctx.lineTo(lx - br, ly - br); ctx.lineTo(lx - br + bl, ly - br); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx + br - bl, ly - br); ctx.lineTo(lx + br, ly - br); ctx.lineTo(lx + br, ly - br + bl); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx - br, ly + br - bl); ctx.lineTo(lx - br, ly + br); ctx.lineTo(lx - br + bl, ly + br); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx + br - bl, ly + br); ctx.lineTo(lx + br, ly + br); ctx.lineTo(lx + br, ly + br - bl); ctx.stroke();
  // Gold scan laser line
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(lx - 20, ly); ctx.lineTo(lx + 20, ly); ctx.stroke();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#0b1a3d";
  ctx.font = "900 58px system-ui, -apple-system, sans-serif";
  ctx.fillText("SCAN", lx, 838);
  ctx.fillStyle = "#475569";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.fillText("to connect with us", lx, 874);

  // 8. RIGHT COLUMN: Larger crisp real scannable QR code with dark navy frame
  const rx = 710, qrSize = 292, qrY = 492;
  const qrImg = new Image();
  await new Promise<void>((resolve, reject) => {
    qrImg.onload = () => resolve();
    qrImg.onerror = () => reject(new Error("QR load failed"));
    qrImg.src = qrDataUrl;
  });

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#0b1944";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(rx - qrSize / 2 - 12, qrY - 12, qrSize + 24, qrSize + 24, 18);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(qrImg, rx - qrSize / 2, qrY, qrSize, qrSize);

  ctx.fillStyle = "#0b1a3d";
  ctx.font = "900 52px system-ui, -apple-system, sans-serif";
  ctx.fillText("SCAN", rx, 846);
  ctx.fillStyle = "#475569";
  ctx.font = "600 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("to share your experience", rx, 878);

  // 9. Bottom Powered by TablePe + Gmail
  ctx.textAlign = "center";
  ctx.font = "800 30px system-ui, -apple-system, sans-serif";
  const prefix = "Powered by ";
  const brand = "TablePe";
  const pw = ctx.measureText(prefix).width;
  const bw = ctx.measureText(brand).width;
  const startX = 500 - (pw + bw) / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = "#0b2265";
  ctx.fillText(prefix, startX, 944);
  ctx.fillStyle = "#b88414";
  ctx.fillText(brand, startX + pw, 944);

  ctx.textAlign = "center";
  ctx.fillStyle = "#475569";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("tabelpe@gmail.com", 500, 978);

  ctx.restore();

  const a = document.createElement("a");
  a.download = `TablePe_SocialCard_${safeCode}.png`;
  a.href = canvas.toDataURL("image/png");
  a.click();
}
