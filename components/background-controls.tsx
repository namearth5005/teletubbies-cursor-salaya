"use client"

import React, { useState, useSyncExternalStore } from "react"
import { Palette, RotateCcw, X } from "lucide-react"

import {
  getBackgroundSettings,
  getServerBackgroundSettings,
  resetBackground,
  subscribeBackground,
  updateBackground,
  type PaletteName,
} from "@/lib/background-store"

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

const PALETTE_OPTIONS: { id: PaletteName; label: string; swatch: string }[] = [
  { id: "pink", label: "Light pink", swatch: "linear-gradient(135deg,#F7C8DA,#FFE7F0,#E9A0C0)" },
  { id: "original", label: "Original", swatch: "linear-gradient(135deg,#4449CF,#FFD36B,#F94446)" },
]

export default function BackgroundControls() {
  const [open, setOpen] = useState(false)
  const settings = useSyncExternalStore(
    subscribeBackground,
    getBackgroundSettings,
    getServerBackgroundSettings
  )

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Background colour"
        title="Background colour"
        className="fixed bottom-6 right-6 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/80 backdrop-blur-md transition hover:text-white"
      >
        <Palette className="h-5 w-5" strokeWidth={1.75} />
      </button>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-72 rounded-2xl border border-white/15 bg-black/70 p-4 text-white backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-medium">Background</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={resetBackground}
            aria-label="Reset to defaults"
            title="Reset to defaults"
            className="flex h-7 w-7 items-center justify-center rounded-md text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close background controls"
            className="flex h-7 w-7 items-center justify-center rounded-md text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2">
        {PALETTE_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => updateBackground({ palette: option.id })}
            aria-pressed={settings.palette === option.id}
            className={`rounded-lg border p-2 text-left text-xs transition ${
              settings.palette === option.id
                ? "border-[#a855f7] bg-white/10"
                : "border-white/15 hover:bg-white/5"
            }`}
          >
            <span
              aria-hidden="true"
              className="mb-1.5 block h-6 w-full rounded"
              style={{ backgroundImage: option.swatch }}
            />
            {option.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <Slider
          label="Hue"
          value={settings.hue}
          min={-180}
          max={180}
          step={1}
          display={`${settings.hue > 0 ? "+" : ""}${settings.hue}°`}
          onChange={(hue) => updateBackground({ hue })}
        />
        <Slider
          label="Saturation"
          value={settings.saturation}
          min={0}
          max={2}
          step={0.01}
          display={`${Math.round(settings.saturation * 100)}%`}
          onChange={(saturation) => updateBackground({ saturation })}
        />
        <Slider
          label="Darken"
          value={settings.scrim}
          min={0}
          max={0.9}
          step={0.01}
          display={`${Math.round(settings.scrim * 100)}%`}
          onChange={(scrim) => updateBackground({ scrim })}
        />
      </div>

      <p className="mt-3 text-[11px] leading-snug text-white/40">
        Saved on this browser. Hue rotates the whole palette, so any colour is reachable
        from either starting point.
      </p>
    </div>
  )
}
