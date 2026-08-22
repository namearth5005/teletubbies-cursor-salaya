"use client"

import React, { useSyncExternalStore } from "react"

import GlobeControls from "@/components/globe-controls"
import { useCard } from "@/components/photo-context"
import GlobePolaroids, { type PolaroidMarker } from "@/components/ui/cobe-globe-polaroids"
import { GLOBE_MARKERS } from "@/lib/globe-config"
import { getGlobeSettings, getServerGlobeSettings, subscribeGlobe } from "@/lib/globe-store"

export default function GlobeView() {
  const { cards, setSelectedCard } = useCard()
  const { speed, sensitivity } = useSyncExternalStore(
    subscribeGlobe,
    getGlobeSettings,
    getServerGlobeSettings
  )

  // Clicking a pin opens the same viewer the galaxy uses, against the same photo —
  // so notes, favourites and details are shared between the two pages.
  const handleSelect = (marker: PolaroidMarker) => {
    const photo = cards.find((c) => c.id === marker.photoId)
    if (photo) setSelectedCard(photo)
  }

  return (
    <main className="flex min-h-screen items-center justify-center overflow-hidden px-8 pb-28">
      <div className="w-full max-w-2xl">
        <GlobePolaroids
          markers={GLOBE_MARKERS}
          speed={speed}
          sensitivity={sensitivity}
          onSelect={handleSelect}
        />
      </div>
      <GlobeControls />
    </main>
  )
}
