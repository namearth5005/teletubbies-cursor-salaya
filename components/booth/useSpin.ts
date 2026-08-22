"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Drag to spin, release to throw, tap to flip.
 *
 * Ported from the booth prototype in photobooth.html. The print is treated as a
 * real object: a drag turns it, letting go keeps the momentum, friction bleeds
 * it off, and once it is slow enough it settles onto the nearest face rather
 * than stopping at whatever angle it happened to reach.
 *
 * Angles live in a ref, not state — this runs at 60fps and a setState per frame
 * would re-render the whole reveal screen for every degree.
 */

const FRICTION_Y = 0.945;
const FRICTION_X = 0.93;
/** Below this the throw is over and the snap takes over. */
const REST = 0.35;
const MAX_TILT = 62;
/** Travel in px above which a press counts as a drag, not a tap. */
const TAP_SLOP = 8;

export function useSpin() {
  const elRef = useRef<HTMLDivElement | null>(null);
  const rot = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const flipTo = useRef<number | null>(null);
  const drag = useRef({ on: false, moved: 0, lastX: 0, lastY: 0, id: -1 });

  /** Mirrors which face is forward, so the back can be hidden from the reader. */
  const [showingBack, setShowingBack] = useState(false);

  const apply = useCallback(() => {
    const el = elRef.current;
    if (!el) return;
    const { x, y } = rot.current;
    el.style.transform = `rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
    const norm = ((y % 360) + 360) % 360;
    setShowingBack(norm > 90 && norm < 270);
  }, []);

  /**
   * The loop lives in an effect so it owns its own frame handle. A pair of
   * useCallbacks referring to each other cannot express "schedule myself again"
   * without one of them capturing a stale copy of the other.
   */
  const kickRef = useRef<() => void>(() => {});

  useEffect(() => {
    let raf: number | null = null;

    const step = () => {
      const r = rot.current;

      if (!drag.current.on) {
        if (flipTo.current !== null) {
          // Ease onto the target face.
          r.y += (flipTo.current - r.y) * 0.16;
          r.x += (0 - r.x) * 0.16;
          if (Math.abs(flipTo.current - r.y) < 0.4) {
            r.y = flipTo.current;
            flipTo.current = null;
          }
        } else {
          r.y += r.vy;
          r.x += r.vx;
          r.vy *= FRICTION_Y;
          r.vx *= FRICTION_X;

          if (Math.abs(r.vy) < REST && Math.abs(r.vx) < REST) {
            r.vy = 0;
            r.vx = 0;
            const snap = Math.round(r.y / 180) * 180;
            r.y += (snap - r.y) * 0.11;
            r.x += (0 - r.x) * 0.11;

            if (Math.abs(snap - r.y) < 0.25 && Math.abs(r.x) < 0.25) {
              // Wrap, or the angle drifts into the thousands over a session.
              r.y = ((snap % 360) + 360) % 360;
              r.x = 0;
              apply();
              raf = null;
              return;
            }
          }
        }
      }

      apply();
      raf = requestAnimationFrame(step);
    };

    kickRef.current = () => {
      if (raf === null) raf = requestAnimationFrame(step);
    };

    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, [apply]);

  const kick = useCallback(() => kickRef.current(), []);

  const flip = useCallback(() => {
    flipTo.current = Math.round(rot.current.y / 180) * 180 + 180;
    kick();
  }, [kick]);

  const handlers = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      drag.current = {
        on: true,
        moved: 0,
        lastX: e.clientX,
        lastY: e.clientY,
        id: e.pointerId,
      };
      rot.current.vx = 0;
      rot.current.vy = 0;
      flipTo.current = null;
      e.currentTarget.setPointerCapture(e.pointerId);
      kick();
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d.on) return;
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.moved += Math.abs(dx) + Math.abs(dy);

      const r = rot.current;
      r.y += dx * 0.55;
      r.x = Math.max(-MAX_TILT, Math.min(MAX_TILT, r.x - dy * 0.42));
      // Velocity is the LAST movement, not an average — that is what makes a
      // flick feel like a flick rather than a shove.
      r.vy = dx * 0.55;
      r.vx = -dy * 0.42;
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      const d = drag.current;
      if (!d.on) return;
      d.on = false;
      if (e.currentTarget.hasPointerCapture(d.id)) {
        e.currentTarget.releasePointerCapture(d.id);
      }
      // A press that never travelled is a tap: turn it over.
      if (d.moved < TAP_SLOP) {
        rot.current.vx = 0;
        rot.current.vy = 0;
        flip();
      }
      kick();
    },
    onPointerCancel: () => {
      drag.current.on = false;
      kick();
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
      const r = rot.current;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        flip();
      } else if (e.key === "ArrowLeft") r.vy -= 6;
      else if (e.key === "ArrowRight") r.vy += 6;
      else if (e.key === "ArrowUp") r.vx += 5;
      else if (e.key === "ArrowDown") r.vx -= 5;
      else return;
      kick();
    },
  };

  return { elRef, handlers, flip, showingBack };
}
