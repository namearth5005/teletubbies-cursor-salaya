"use client";

import {
  PANEL_PAD_X,
  PANEL_PAD_Y,
  SLOT_GAP,
  SLOT_H,
  SLOT_W,
  STRIP_H,
  STRIP_W,
} from "@/lib/booth/constants";
import { FRAMES, type FrameKey } from "@/lib/booth/frames";
import type { Personalization } from "@/lib/personalization";

/** The sepia grade the design puts on every photo in the booth. */
export const PHOTO_FILTER = "sepia(.26) contrast(1.06) saturate(.92)";

/**
 * The printed strip: a cream card carrying the chosen frame, wrapped around a
 * paper panel of three wells.
 *
 * Sized in absolute pixels because it is a physical object of a fixed size —
 * callers scale it with a transform rather than reflowing it, so the same
 * component serves the tray, the preview and the final reveal.
 */
export function PhotoStrip({
  photos,
  personalization,
  frame,
  developing = false,
  caption,
}: {
  photos: (string | null)[];
  personalization: Personalization;
  frame: FrameKey;
  /** Runs the chemistry: only the print still coming out of the tray. */
  developing?: boolean;
  /** Whatever was written on the back, shown on the front as it is typed. */
  caption?: string;
}) {
  const f = FRAMES[frame];

  return (
    <div
      style={{
        width: STRIP_W,
        height: STRIP_H,
        background: "var(--pb-cream)",
        border: "2px solid var(--pb-ink)",
        borderRadius: 5,
        padding: f.stripPad,
        backgroundImage: f.deco,
        backgroundSize: f.decoSize,
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "var(--pb-paper)",
          border: "1px solid rgba(61,19,19,.16)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: SLOT_GAP,
          padding: `${PANEL_PAD_Y}px ${PANEL_PAD_X}px`,
        }}
      >
        <div className="flex w-full items-center justify-between">
          <span
            style={{ font: "800 8px/1 var(--pb-mono)", letterSpacing: ".2em" }}
            className="uppercase text-[color:var(--pb-hair)]"
          >
            no. 04
          </span>
          <span className="h-[5px] w-[5px] rounded-full bg-[color:var(--pb-pink)]" />
        </div>

        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: SLOT_W,
              height: SLOT_H,
              background: "var(--pb-film)",
              boxShadow: "inset 0 0 0 1px rgba(61,19,19,.1)",
            }}
            className="relative shrink-0 overflow-hidden"
          >
            {photos[i] && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photos[i] as string}
                  alt={`Shot ${i + 1} of 3`}
                  className="block h-full w-full object-cover"
                  style={
                    developing
                      ? { animation: "pb-bloom 4200ms ease-in forwards" }
                      : { filter: PHOTO_FILTER }
                  }
                />
                {developing && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: "linear-gradient(160deg,#4A5348,#2E3830 60%,#1D241F)",
                      animation: "pb-develop 4200ms ease-in forwards",
                    }}
                  />
                )}
              </>
            )}
          </div>
        ))}

        {caption ? (
          <div
            className="mt-auto w-full break-words text-center leading-[1.1] text-[color:var(--pb-ink)]"
            style={{ fontFamily: "var(--pb-script)", fontSize: 20 }}
          >
            {caption}
          </div>
        ) : null}

        <div className={`${caption ? "mt-2" : "mt-auto"} flex w-full items-baseline justify-between`}>
          <span
            style={{ fontFamily: "var(--pb-script)", fontSize: 26 }}
            className="leading-[.9] text-[color:var(--pb-ink)]"
          >
            {personalization.to}
          </span>
          <span
            style={{ font: "800 8px/1 var(--pb-mono)", letterSpacing: ".16em" }}
            className="text-[color:var(--pb-hair)]"
          >
            {personalization.year}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Reserves a scaled element's real footprint.
 *
 * A bare `transform: scale()` does not affect layout, so a parent would size
 * itself to the unscaled box and blow the composition apart. This wraps the
 * scaled child in a correctly sized shell.
 */
export function Scaled({
  w,
  h,
  scale,
  children,
  className = "",
  style,
}: {
  w: number;
  h: number;
  scale: number;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={className} style={{ width: w * scale, height: h * scale, ...style }}>
      <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  );
}
