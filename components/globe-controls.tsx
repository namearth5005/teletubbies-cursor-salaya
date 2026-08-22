"use client"

import React, { useState, useSyncExternalStore } from "react"
import { Orbit, RotateCcw, X } from "lucide-react"

import {
  GLOBE_LIMITS,
  getGlobeSettings,
  getServerGlobeSettings,
  resetGlobe,
  subscribeGlobe,
  updateGlobe,
} from "@/lib/globe-store"

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  display: string
  onChange: (value: number) => void
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between text-xs">
        <span className="text-white/70">{label}</span>
        <span className="tabular-nums text-white/45">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/20 accent-[#a855f7]"
      />
    </label>
  )
}

/** Seconds for one full rotation, or "Paused" at zero. */
function rotationLabel(speed: number) {
  if (speed <= 0) return "Paused"
  const seconds = (2 * Math.PI) / (speed * 60)
  if (seconds >= 90) return `${Math.round(seconds / 60)} min / turn`
  return `${Math.round(seconds)} s / turn`
}

export default function GlobeControls() {
  const [open, setOpen] = useState(false)
  const settings = useSyncExternalStore(
    subscribeGlobe,
    getGlobeSettings,
    getServerGlobeSettings
  )

  // Sits left of the background button so the two panels never overlap.
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Globe motion"
        title="Globe motion"
        className="fixed bottom-6 right-20 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/80 backdrop-blur-md transition hover:text-white"
      >
        <Orbit className="h-5 w-5" strokeWidth={1.75} />
      </button>
    )
  }

  return (
    <div className="fixed bottom-6 right-20 z-50 w-72 rounded-2xl border border-white/15 bg-black/70 p-4 text-white backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-medium">Globe motion</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={resetGlobe}
            aria-label="Reset globe motion"
            title="Reset globe motion"
            className="flex h-7 w-7 items-center justify-center rounded-md text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close globe controls"
            className="flex h-7 w-7 items-center justify-center rounded-md text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <Slider
          label="Spin speed"
          value={settings.speed}
          min={GLOBE_LIMITS.speed.min}
          max={GLOBE_LIMITS.speed.max}
          step={GLOBE_LIMITS.speed.step}
          display={rotationLabel(settings.speed)}
          onChange={(speed) => updateGlobe({ speed })}
        />
        <Slider
          label="Drag sensitivity"
          value={settings.sensitivity}
          min={GLOBE_LIMITS.sensitivity.min}
          max={GLOBE_LIMITS.sensitivity.max}
          step={GLOBE_LIMITS.sensitivity.step}
          display={`${settings.sensitivity.toFixed(2)}x`}
          onChange={(sensitivity) => updateGlobe({ sensitivity })}
        />
      </div>

      <p className="mt-3 text-[11px] leading-snug text-white/40">
        Saved on this browser. Drag anywhere — including on a photo — to turn the globe;
        a click without moving opens that photo.
      </p>
    </div>
  )
}
