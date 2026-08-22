"use client";

import { useSyncExternalStore } from "react";
import type { GalleryPhoto } from "@/lib/gallery-config";

/**
 * Strips printed by the booth, kept so they show up in the galaxy.
 *
 * Read through `useSyncExternalStore` rather than hydrated with setState in an
 * effect — that keeps the server and client snapshots consistent and keeps two
 * open tabs in sync via the `storage` event. Same shape the gallery already
 * uses for favourites and notes.
 */
const CREATIONS_KEY = "teletubbies:creations";

/**
 * A 2× strip PNG is measured in megabytes and localStorage caps out around 5MB,
 * so what gets STORED is a downscaled JPEG. The full-resolution PNG is only
 * ever handed straight to a download.
 */
export const THUMB_MAX_PX = 720;
export const THUMB_QUALITY = 0.82;

/** Oldest fall off the end; the sphere reads best under ~40 cards total. */
const MAX_CREATIONS = 12;

export type Creation = GalleryPhoto & { createdAt: number };

const EMPTY: readonly Creation[] = [];

let cache: readonly Creation[] | null = null;
const listeners = new Set<() => void>();

/** Must return a referentially stable value between changes, or React loops. */
function getCreations(): readonly Creation[] {
  if (cache) return cache;
  let stored: Creation[] = [];
  try {
    const raw = window.localStorage.getItem(CREATIONS_KEY);
    if (raw) stored = JSON.parse(raw) as Creation[];
  } catch {
    /* localStorage blocked (private mode, cookie settings) — show none. */
  }
  cache = stored;
  return cache;
}

/** Nothing exists during prerender; the real list arrives on the first client read. */
function getServerCreations(): readonly Creation[] {
  return EMPTY;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== CREATIONS_KEY) return;
    cache = null;
    listeners.forEach((l) => l());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * @returns false when the write failed — a full or blocked localStorage. The
 * caller is expected to say so rather than pretend the strip was kept.
 */
export function addCreation(entry: Omit<Creation, "createdAt">): boolean {
  const next = [{ ...entry, createdAt: Date.now() }, ...getCreations()].slice(
    0,
    MAX_CREATIONS,
  );
  try {
    window.localStorage.setItem(CREATIONS_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  cache = next;
  listeners.forEach((l) => l());
  return true;
}

export function useCreations(): readonly Creation[] {
  return useSyncExternalStore(subscribe, getCreations, getServerCreations);
}

/** Shrink a full-size blob to something localStorage can actually hold. */
export function toThumbnailDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, THUMB_MAX_PX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("Canvas 2D unavailable"));
        return;
      }
      // JPEG has no alpha, so paint the card stock in first or the transparent
      // border around the strip turns black.
      ctx.fillStyle = "#fff6ee";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", THUMB_QUALITY));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read the strip"));
    };
    img.src = url;
  });
}
