/**
 * Background appearance, shared by the shader and its controls panel.
 *
 * An external store rather than React state: the shader reads it from inside a
 * requestAnimationFrame loop, and it has to survive route changes without
 * rebuilding the WebGL context.
 */

export type PaletteName = "pink" | "original"

export type BackgroundSettings = {
  palette: PaletteName
  /** Degrees, -180..180. Feeds u_hue (converted to radians). */
  hue: number
  /** 0..2. Feeds u_saturation. */
  saturation: number
  /** 0..1. Black veil over the shader, for content contrast. */
  scrim: number
}

/**
 * Each palette is 8 vec3s (WebGL1 needs the whole array); the first five are used.
 * `original` is the recipe as specified — Paper Shaders "Simplex Noise".
 */
export const PALETTES: Record<PaletteName, Float32Array> = {
  // Light pink: #F7C8DA, #FFFFFF, #FFE7F0, #E9A0C0, #FFD1E0
  pink: new Float32Array([
    0.969, 0.784, 0.855,
    1.0, 1.0, 1.0,
    1.0, 0.906, 0.941,
    0.914, 0.627, 0.753,
    1.0, 0.82, 0.878,
    0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]),
  // #4449CF, #FFFFFF, #FFD36B, #F94446, #FFD1E0
  original: new Float32Array([
    0.267, 0.286, 0.812,
    1.0, 1.0, 1.0,
    1.0, 0.827, 0.42,
    0.976, 0.267, 0.275,
    1.0, 0.82, 0.878,
    0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]),
}

const STORAGE_KEY = "teletubbies:background"

const DEFAULTS: BackgroundSettings = {
  palette: "pink",
  hue: 0,
  saturation: 1,
  // Light by default, since the point of the pink palette is that it stays light.
  scrim: 0.16,
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function normalise(raw: Partial<BackgroundSettings>): BackgroundSettings {
  return {
    palette: raw.palette === "original" ? "original" : "pink",
    hue: clamp(Number(raw.hue ?? DEFAULTS.hue) || 0, -180, 180),
    saturation: clamp(Number(raw.saturation ?? DEFAULTS.saturation) || 0, 0, 2),
    scrim: clamp(Number(raw.scrim ?? DEFAULTS.scrim) || 0, 0, 0.9),
  }
}

let cache: BackgroundSettings | null = null
const listeners = new Set<() => void>()

export function getBackgroundSettings(): BackgroundSettings {
  if (cache) return cache
  let stored: Partial<BackgroundSettings> = {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) stored = JSON.parse(raw) as Partial<BackgroundSettings>
  } catch {
    /* localStorage blocked — fall back to defaults for this session. */
  }
  cache = normalise(stored)
  return cache
}

export function getServerBackgroundSettings(): BackgroundSettings {
  return DEFAULTS
}

export function subscribeBackground(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return
    cache = null
    listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export function updateBackground(patch: Partial<BackgroundSettings>) {
  const next = normalise({ ...getBackgroundSettings(), ...patch })
  cache = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore — in-memory only */
  }
  listeners.forEach((listener) => listener())
}

export function resetBackground() {
  updateBackground(DEFAULTS)
}

export { DEFAULTS as BACKGROUND_DEFAULTS }
