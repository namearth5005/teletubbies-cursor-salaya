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
/**
 * A real booth counts you in before EVERY frame, not once for the set. Three
 * beats, a flash, then a beat to see what you got — then it starts again. The
 * whole run is about nine seconds, which is roughly how long a booth takes.
 */
export const TIMING = {
  /** One beat of the 3·2·1. */
  countdownTick: 700,
  /** Shutter: white-out while the frame is grabbed. */
  flash: 260,
  /** Long enough to see the shot you just took before the next count starts. */
  review: 800,
  black: 800,
  printing: 4200,
  settle: 400,
  /** How long after the strip lands before the note turns over on its own. */
  note: 1500,
} as const;

/** Beats counted before each shot. */
export const COUNT_FROM = 3;

/** What the countdown screen is doing right now. */
export type CountPhase = "counting" | "flash" | "review";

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
  const [tick, setTick] = useState(COUNT_FROM);
  const [shotIndex, setShotIndex] = useState(0);
  const [phase, setPhase] = useState<CountPhase>("counting");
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

  /** Fill empty bays left to right; a full set is replaced wholesale. */
  const addFiles = useCallback(
    async (files: File[]) => {
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (images.length === 0) {
        setError("Those weren't images — try again.");
        return;
      }
      try {
        const urls = await Promise.all(images.slice(0, PHOTO_COUNT).map(readAsDataUrl));
        setPhotos((prev) => {
          const next = [...prev];
          let cursor = 0;
          for (let i = 0; i < next.length && cursor < urls.length; i += 1) {
            if (next[i] === null) {
              next[i] = urls[cursor];
              cursor += 1;
            }
          }
          // Every bay was already full: treat the pick as a fresh set.
          if (cursor === 0) {
            for (let i = 0; i < next.length && i < urls.length; i += 1) next[i] = urls[i];
          }
          return next;
        });
        setError(null);
      } catch {
        setError("Those files wouldn't open.");
      }
    },
    [],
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
      setTick(COUNT_FROM);
      setShotIndex(0);
      setPhase("counting");
      setStage("count");
      if (live) clearAll();

      const { countdownTick, flash, review, black, printing, settle, note } = TIMING;
      let t = 0;

      for (let shot = 0; shot < PHOTO_COUNT; shot += 1) {
        for (let n = COUNT_FROM; n >= 1; n -= 1) {
          after(t, () => {
            setShotIndex(shot);
            setTick(n);
            setPhase("counting");
          });
          t += countdownTick;
        }

        // Shutter. The frame is grabbed as the white-out starts, so what lands
        // on the strip is the moment the visitor saw the flash.
        after(t, () => {
          setPhase("flash");
          if (live) {
            const frame = capture?.();
            if (frame) setPhotoAt(shot, frame);
          }
        });
        t += flash;

        after(t, () => setPhase("review"));
        t += review;
      }

      after(t, () => setStage("black"));
      after(t + black, () => setStage("printing"));
      after(t + black + printing + settle, () => setStage("reveal"));
      after(t + black + printing + settle + note, () => setShowNote(true));
    },
    [after, capture, clearAll, clearTimers, setPhotoAt],
  );

  /**
   * Photos that were chosen rather than taken go straight to the print.
   *
   * A countdown exists to give someone time to pose. Counting a visitor in to
   * photograph three files they already picked is theatre with nothing behind
   * it — so the booth skips to the part that is actually about their photos.
   */
  const printNow = useCallback(() => {
    clearTimers();
    setShowNote(false);
    setStage("printing");

    const { printing, settle, note } = TIMING;
    after(printing + settle, () => setStage("reveal"));
    after(printing + settle + note, () => setShowNote(true));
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
    shotIndex,
    phase,
    photos,
    showNote,
    error,
    revealNote: () => setShowNote(true),
    filled: photos.filter(Boolean).length,
    hasAll: photos.every(Boolean),
    setFileAt,
    addFiles,
    setPhotoAt,
    clearAll,
    shoot,
    printNow,
    restart,
    toPick: go("pick"),
    toIntro: go("intro"),
    skip: go("reveal"),
  };
}

export type BoothMachine = ReturnType<typeof useBoothMachine>;
