"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** The booth runs one linear, timed sequence. Each stage is a screen. */
export type BoothStage =
  | "intro"
  | "pick"
  | "count"
  | "black"
  | "printing"
  | "reveal";

export const PHOTO_COUNT = 3;

/**
 * Timings from the design. `printing` is load-bearing: it is also the duration
 * of the pb-feed keyframe, so the strip finishes sliding out of the tray at the
 * exact moment the stage advances. Change one and you must change both.
 */
export const TIMING = {
  countdownTick: 1000,
  black: 800,
  printing: 4200,
  settle: 400,
  /** How long after the strip lands before the note flips up on its own. */
  note: 1500,
} as const;

export function useBoothMachine() {
  const [stage, setStage] = useState<BoothStage>("intro");
  const [tick, setTick] = useState(PHOTO_COUNT);
  const [showNote, setShowNote] = useState(false);
  const [slots, setSlots] = useState<(File | null)[]>(
    Array(PHOTO_COUNT).fill(null),
  );

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  const after = useCallback((ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  /**
   * Object URLs are DERIVED from the files rather than stored beside them.
   * Deriving means there is exactly one place a URL is created and one cleanup
   * path — storing both invites the classic leak where a replaced photo's URL
   * is overwritten before it is ever revoked.
   */
  const photos = useMemo(
    () => slots.map((f) => (f ? URL.createObjectURL(f) : null)),
    [slots],
  );

  useEffect(
    () => () => photos.forEach((url) => url && URL.revokeObjectURL(url)),
    [photos],
  );
  useEffect(() => clearTimers, [clearTimers]);

  const setPhotoAt = useCallback((index: number, file: File) => {
    setSlots((prev) => {
      const next = [...prev];
      next[index] = file;
      return next;
    });
  }, []);

  const shoot = useCallback(() => {
    clearTimers();
    setShowNote(false);
    setTick(PHOTO_COUNT);
    setStage("count");

    const { countdownTick: t, black, printing, settle, note } = TIMING;
    for (let i = 1; i < PHOTO_COUNT; i += 1) {
      after(i * t, () => setTick(PHOTO_COUNT - i));
    }
    after(PHOTO_COUNT * t, () => setStage("black"));
    after(PHOTO_COUNT * t + black, () => setStage("printing"));
    after(PHOTO_COUNT * t + black + printing + settle, () => setStage("reveal"));
    after(PHOTO_COUNT * t + black + printing + settle + note, () =>
      setShowNote(true),
    );
  }, [after, clearTimers]);

  const go = useCallback(
    (next: BoothStage) => () => {
      clearTimers();
      setStage(next);
    },
    [clearTimers],
  );

  const restart = useCallback(() => {
    clearTimers();
    setShowNote(false);
    setStage("intro");
  }, [clearTimers]);

  return {
    stage,
    tick,
    photos,
    showNote,
    revealNote: () => setShowNote(true),
    filled: photos.filter(Boolean).length,
    hasAll: photos.every(Boolean),
    setPhotoAt,
    shoot,
    restart,
    toPick: go("pick"),
    toIntro: go("intro"),
    skip: go("reveal"),
  };
}

export type BoothMachine = ReturnType<typeof useBoothMachine>;
