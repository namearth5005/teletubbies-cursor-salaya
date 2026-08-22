"use client";

import {
  EXPORT_SCALE,
  PANEL_PAD_X,
  PANEL_PAD_Y,
  SLOT_GAP,
  SLOT_H,
  SLOT_W,
  STRIP_H,
  STRIP_W,
} from "./constants";
import { FRAMES, type FrameKey } from "./frames";
import type { Personalization } from "@/lib/personalization";

/**
 * Redraws the strip onto a canvas so it can be saved as a real image.
 *
 * The DOM version cannot be reused directly — html-to-image style approaches
 * choke on object URLs and go soft under transforms — so the strip is
 * composited from its source parts and exported as a PNG.
 *
 * Every shared number is imported from ./constants. Nothing here re-declares
 * geometry, because a private copy is how a "save" button quietly starts
 * producing a file that no longer matches the screen.
 */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

/** Draw `img` into a box using object-fit: cover semantics. */
function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

/**
 * next/font mangles family names at build time, so a literal "Italianno" will
 * not resolve in a canvas font string. Read the real family off an element that
 * already uses the token.
 */
function scriptFamily(): string {
  if (typeof document === "undefined") return "cursive";
  const probe = document.createElement("span");
  probe.style.cssText =
    "position:absolute;visibility:hidden;font-family:var(--pb-script)";
  document.body.appendChild(probe);
  const family = getComputedStyle(probe).fontFamily || "cursive";
  probe.remove();
  return family;
}

/** The CSS frame patterns, drawn again with plain fills. Gradients don't port. */
function paintFrame(ctx: CanvasRenderingContext2D, frame: FrameKey) {
  const spec = FRAMES[frame].export;
  ctx.fillStyle = "#fff6ee";
  ctx.fillRect(0, 0, STRIP_W, STRIP_H);
  if (spec.kind === "none") return;

  const c = spec.cell;
  if (spec.kind === "checker") {
    ctx.fillStyle = spec.a;
    for (let y = 0; y < STRIP_H; y += c) {
      for (let x = 0; x < STRIP_W; x += c) {
        if (((x / c) + (y / c)) % 2 === 0) ctx.fillRect(x, y, c, c);
      }
    }
  } else if (spec.kind === "graph") {
    ctx.strokeStyle = spec.a;
    ctx.lineWidth = 1;
    for (let x = 0; x <= STRIP_W; x += c) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, STRIP_H);
      ctx.stroke();
    }
    for (let y = 0; y <= STRIP_H; y += c) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(STRIP_W, y + 0.5);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = spec.a;
    for (let y = c / 2; y < STRIP_H; y += c) {
      for (let x = c / 2; x < STRIP_W; x += c) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export async function compositeStrip({
  photos,
  personalization,
  frame,
  caption,
}: {
  photos: (string | null)[];
  personalization: Personalization;
  frame: FrameKey;
  /** What was written on the back; drawn on the front, as the DOM does. */
  caption?: string;
}): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = STRIP_W * EXPORT_SCALE;
  canvas.height = STRIP_H * EXPORT_SCALE;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.scale(EXPORT_SCALE, EXPORT_SCALE);

  // 1. Outer card: frame pattern, then the ink border on top of it.
  paintFrame(ctx, frame);
  ctx.strokeStyle = "#3d1313";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, STRIP_W - 2, STRIP_H - 2);

  // 2. Inner paper panel, inset by the frame's own padding.
  const pad = parseFloat(FRAMES[frame].stripPad);
  const panelX = pad;
  const panelY = pad;
  const panelW = STRIP_W - pad * 2;
  const panelH = STRIP_H - pad * 2;
  ctx.fillStyle = "#fffaf8";
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = "rgba(61,19,19,0.16)";
  ctx.lineWidth = 1;
  ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);

  // 3. Header row — matches the DOM's mono caps.
  const innerX = panelX + PANEL_PAD_X;
  const innerW = panelW - PANEL_PAD_X * 2;
  let cursorY = panelY + PANEL_PAD_Y;
  ctx.fillStyle = "#ec7777";
  ctx.font = "800 8px ui-monospace, Menlo, monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("NO. 04", innerX, cursorY);
  ctx.fillStyle = "#ff9c9c";
  ctx.beginPath();
  ctx.arc(innerX + innerW - 2.5, cursorY + 4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  cursorY += 8 + SLOT_GAP;

  // 4. The three wells, centred like the flex column that draws them.
  const loaded = await Promise.all(
    photos.slice(0, 3).map((src) => (src ? loadImage(src).catch(() => null) : null)),
  );
  const slotX = panelX + (panelW - SLOT_W) / 2;
  loaded.forEach((img, i) => {
    const y = cursorY + i * (SLOT_H + SLOT_GAP);
    ctx.fillStyle = "#f7f0ec";
    ctx.fillRect(slotX, y, SLOT_W, SLOT_H);
    if (img) drawCover(ctx, img, slotX, y, SLOT_W, SLOT_H);
    ctx.strokeStyle = "rgba(61,19,19,0.1)";
    ctx.lineWidth = 1;
    ctx.strokeRect(slotX + 0.5, y + 0.5, SLOT_W - 1, SLOT_H - 1);
  });

  // 5. Caption, then footer. Both wait on fonts or they draw in the fallback.
  await document.fonts.ready;
  const baseline = panelY + panelH - PANEL_PAD_Y;

  if (caption) {
    ctx.fillStyle = "#3d1313";
    ctx.font = `20px ${scriptFamily()}`;
    ctx.textAlign = "center";
    // Wrap by hand: canvas has no line breaking.
    const words = caption.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (ctx.measureText(next).width > innerW && line) {
        lines.push(line);
        line = w;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    const capBottom = baseline - 26;
    lines.slice(-3).forEach((l, i, arr) => {
      ctx.fillText(l, panelX + panelW / 2, capBottom - (arr.length - 1 - i) * 22);
    });
  }
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#3d1313";
  ctx.font = `26px ${scriptFamily()}`;
  ctx.textAlign = "left";
  ctx.fillText(personalization.to, innerX, baseline);
  ctx.fillStyle = "#ec7777";
  ctx.font = "800 8px ui-monospace, Menlo, monospace";
  ctx.textAlign = "right";
  ctx.fillText(personalization.year, innerX + innerW, baseline);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the strip"))),
      "image/png",
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a beat to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
