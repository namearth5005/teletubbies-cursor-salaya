"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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

/**
 * Photos are held as data URLs, not object URLs.
 *
 * Object URLs need a revoke, and any revoke tied to an effect cleanup breaks
 * under StrictMode: the cleanup fires between the two dev mounts, the memo that
 * created the URLs does not re-run, and the state is left pointing at handles
 * the browser has already released. Data URLs have no lifecycle to get wrong,
 * and they drop straight into a canvas and into localStorage.
 */
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that file"));
    reader.readAsDataURL(file);
  });
}

export function useBoothMachine({
  capture,
}: {
  /** Grab a frame from the live camera, or null when there is no camera. */
  capture?: () => string | null;
} = {}) {
  const [stage, setStage] = useState<BoothStage>("intro");
  const [tick, setTick] = useState(PHOTO_COUNT);
  const [showNote, setShowNote] = useState(false);
  const [photos, setPhotos] = useState<(string | null)[]>(
    Array(PHOTO_COUNT).fill(null),
  );
  const [error, setError] = useState<string | null>(null);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  const after = useCallback((ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const setPhotoAt = useCallback((index: number, value: string) => {
    setPhotos((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }, []);

  const setFileAt = useCallback(
    async (index: number, file: File) => {
      if (!file.type.startsWith("image/")) {
        setError("That wasn't an image — try another file.");
        return;
      }
      try {
        setPhotoAt(index, await readAsDataUrl(file));
        setError(null);
      } catch {
        setError("That file wouldn't open.");
      }
    },
    [setPhotoAt],
  );

  const clearAll = useCallback(
    () => setPhotos(Array(PHOTO_COUNT).fill(null)),
    [],
  );

  /**
   * @param live when true, a frame is grabbed at each countdown beat instead of
   *   using photos loaded ahead of time — the actual photobooth experience.
   */
  const shoot = useCallback(
    (live = false) => {
      clearTimers();
      setShowNote(false);
      setTick(PHOTO_COUNT);
      setStage("count");
      if (live) clearAll();

      const { countdownTick: t, black, printing, settle, note } = TIMING;

      for (let i = 0; i < PHOTO_COUNT; i += 1) {
        // Fire just before the beat ends, so the shutter lands on the numeral
        // rather than after it has already flipped.
        if (live) {
          after((i + 1) * t - 120, () => {
            const frame = capture?.();
            if (frame) setPhotoAt(i, frame);
          });
        }
        if (i > 0) after(i * t, () => setTick(PHOTO_COUNT - i));
      }

      after(PHOTO_COUNT * t, () => setStage("black"));
      after(PHOTO_COUNT * t + black, () => setStage("printing"));
      after(PHOTO_COUNT * t + black + printing + settle, () => setStage("reveal"));
      after(PHOTO_COUNT * t + black + printing + settle + note, () =>
        setShowNote(true),
      );
    },
    [after, capture, clearAll, clearTimers, setPhotoAt],
  );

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
    error,
    revealNote: () => setShowNote(true),
    filled: photos.filter(Boolean).length,
    hasAll: photos.every(Boolean),
    setFileAt,
    setPhotoAt,
    clearAll,
    shoot,
    restart,
    toPick: go("pick"),
    toIntro: go("intro"),
    skip: go("reveal"),
  };
}

export type BoothMachine = ReturnType<typeof useBoothMachine>;
