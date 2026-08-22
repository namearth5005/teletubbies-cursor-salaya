/**
 * Globe motion settings, persisted per browser.
 *
 * An external store rather than React state: the globe reads these from inside its
 * requestAnimationFrame loop and from pointer handlers, and must not re-create the
 * cobe instance every time a slider moves.
 */

export type GlobeSettings = {
  /** Radians per frame of idle spin. 0 stops it. */
  speed: number
  /** Multiplier on drag distance. 1 is the tuned default. */
  sensitivity: number
}

const STORAGE_KEY = "teletubbies:globe"

const DEFAULTS: GlobeSettings = {
  speed: 0.0007,
  sensitivity: 1,
}

export const GLOBE_LIMITS = {
  speed: { min: 0, max: 0.004, step: 0.0001 },
  sensitivity: { min: 0.25, max: 3, step: 0.05 },
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function normalise(raw: Partial<GlobeSettings>): GlobeSettings {
  return {
    speed: clamp(Number(raw.speed ?? DEFAULTS.speed) || 0, GLOBE_LIMITS.speed.min, GLOBE_LIMITS.speed.max),
    sensitivity: clamp(
      Number(raw.sensitivity ?? DEFAULTS.sensitivity) || DEFAULTS.sensitivity,
      GLOBE_LIMITS.sensitivity.min,
      GLOBE_LIMITS.sensitivity.max
    ),
  }
}

let cache: GlobeSettings | null = null
const listeners = new Set<() => void>()

export function getGlobeSettings(): GlobeSettings {
  if (cache) return cache
  let stored: Partial<GlobeSettings> = {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) stored = JSON.parse(raw) as Partial<GlobeSettings>
  } catch {
    /* localStorage blocked — defaults for this session. */
  }
  cache = normalise(stored)
  return cache
}

export function getServerGlobeSettings(): GlobeSettings {
  return DEFAULTS
}

export function subscribeGlobe(listener: () => void) {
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

export function updateGlobe(patch: Partial<GlobeSettings>) {
  const next = normalise({ ...getGlobeSettings(), ...patch })
  cache = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore — in-memory only */
  }
  listeners.forEach((listener) => listener())
}

export function resetGlobe() {
  updateGlobe(DEFAULTS)
}

export { DEFAULTS as GLOBE_DEFAULTS }
