"use client"

/* eslint-disable @next/next/no-img-element -- 60px thumbnails positioned by CSS Anchor
   Positioning against canvas-emitted anchors. next/image's layout machinery does not
   apply, and these are already width-trimmed at the source in lib/globe-config.ts. */

import React, { useEffect, useRef, useCallback } from "react"
import createGlobe from "cobe"

export interface PolaroidMarker {
  id: string
  location: [number, number]
  image: string
  caption: string
  rotate: number
  /** Links the pin back to a photo in gallery-config, so clicking opens the viewer. */
  photoId?: string
}

export interface GlobePolaroidsProps {
  markers?: PolaroidMarker[]
  className?: string
  /** Radians per frame of idle spin. */
  speed?: number
  /** Multiplier on drag distance. 1 is the tuned default. */
  sensitivity?: number
  /** Supplied by the page; makes the polaroids clickable. */
  onSelect?: (marker: PolaroidMarker) => void
}

/**
 * Drag distance is divided by these to get radians. Lower divisor = more sensitive.
 * The vertical figure used to be 1000, which made it almost impossible to tip the
 * globe far enough to see the poles.
 */
const DRAG_DIVISOR = { phi: 140, theta: 300 }

/** Stop the drag just short of the poles, where the projection turns inside out. */
const THETA_LIMIT = 1.35

const defaultMarkers: PolaroidMarker[] = [
  { id: "polaroid-sf", location: [37.78, -122.44], image: "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=240&h=240&fit=crop", caption: "San Francisco", rotate: -5 },
  { id: "polaroid-nyc", location: [40.71, -74.01], image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=240&h=240&fit=crop", caption: "New York", rotate: 4 },
  { id: "polaroid-tokyo", location: [35.68, 139.65], image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=240&h=240&fit=crop", caption: "Tokyo", rotate: -3 },
  { id: "polaroid-sydney", location: [-33.87, 151.21], image: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=240&h=240&fit=crop", caption: "Sydney", rotate: 6 },
  { id: "polaroid-paris", location: [48.86, 2.35], image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=240&h=240&fit=crop", caption: "Paris", rotate: -4 },
  { id: "polaroid-london", location: [51.51, -0.13], image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=240&h=240&fit=crop", caption: "London", rotate: 3 },
]

export function GlobePolaroids({
  markers = defaultMarkers,
  className = "",
  speed = 0.0007,
  sensitivity = 1,
  onSelect,
}: GlobePolaroidsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointerInteracting = useRef<{ x: number; y: number } | null>(null)
  const dragOffset = useRef({ phi: 0, theta: 0 })
  const phiOffsetRef = useRef(0)
  const thetaOffsetRef = useRef(0)
  const isPausedRef = useRef(false)

  // Read inside pointer handlers and the RAF loop, so changing it does not re-init cobe.
  const sensitivityRef = useRef(sensitivity)
  useEffect(() => {
    sensitivityRef.current = sensitivity
  })
  const speedRef = useRef(speed)
  useEffect(() => {
    speedRef.current = speed
  })

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    pointerInteracting.current = { x: e.clientX, y: e.clientY }
    if (canvasRef.current) canvasRef.current.style.cursor = "grabbing"
    isPausedRef.current = true
  }, [])

  // Polaroids sit above the canvas, so a press on one has to start a globe drag too —
  // otherwise the parts of the globe covered by photos would be dead to dragging.
  // It only counts as a click if the pointer barely moved.
  const pressStart = useRef<{ x: number; y: number } | null>(null)

  const handlePolaroidPointerDown = useCallback(
    (e: React.PointerEvent) => {
      pressStart.current = { x: e.clientX, y: e.clientY }
      handlePointerDown(e)
    },
    [handlePointerDown]
  )

  const handlePolaroidClick = useCallback(
    (marker: PolaroidMarker, e: React.MouseEvent) => {
      const start = pressStart.current
      pressStart.current = null
      if (!onSelect) return
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) return
      onSelect(marker)
    },
    [onSelect]
  )

  const handlePointerUp = useCallback(() => {
    if (pointerInteracting.current !== null) {
      // Bank the drag so the globe keeps the rotation you let go at.
      phiOffsetRef.current += dragOffset.current.phi
      thetaOffsetRef.current = Math.max(
        -THETA_LIMIT,
        Math.min(THETA_LIMIT, thetaOffsetRef.current + dragOffset.current.theta)
      )
      dragOffset.current = { phi: 0, theta: 0 }
    }
    pointerInteracting.current = null
    if (canvasRef.current) canvasRef.current.style.cursor = "grab"
    isPausedRef.current = false
  }, [])

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (pointerInteracting.current === null) return
      const s = sensitivityRef.current
      dragOffset.current = {
        phi: ((e.clientX - pointerInteracting.current.x) / DRAG_DIVISOR.phi) * s,
        theta: ((e.clientY - pointerInteracting.current.y) / DRAG_DIVISOR.theta) * s,
      }
    }
    window.addEventListener("pointermove", handlePointerMove, { passive: true })
    window.addEventListener("pointerup", handlePointerUp, { passive: true })
    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
      window.removeEventListener("pointerup", handlePointerUp)
    }
  }, [handlePointerUp])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let globe: ReturnType<typeof createGlobe> | null = null
    let animationId = 0
    let phi = 0
    // Tracked so it is disconnected on unmount even if the canvas never gets a width.
    let resizeObserver: ResizeObserver | null = null

    const animate = () => {
      if (!isPausedRef.current) phi += speedRef.current
      const theta = 0.2 + thetaOffsetRef.current + dragOffset.current.theta
      globe?.update({
        phi: phi + phiOffsetRef.current + dragOffset.current.phi,
        // Clamped live as well as on release, so you cannot drag through the pole.
        theta: Math.max(-THETA_LIMIT, Math.min(THETA_LIMIT, theta)),
      })
      animationId = requestAnimationFrame(animate)
    }

    const init = () => {
      const width = canvas.offsetWidth
      if (width === 0 || globe) return

      globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        width,
        height: width,
        phi: 0,
        theta: 0.2,
        dark: 0,
        diffuse: 1.5,
        mapSamples: 16000,
        mapBrightness: 9,
        // Violet Disco: cream landmass, violet pins.
        baseColor: [0.949, 0.945, 0.902],
        markerColor: [0.659, 0.333, 0.969],
        glowColor: [0.55, 0.35, 0.85],
        markerElevation: 0,
        markers: markers.map((m) => ({ location: m.location, size: 0.025, id: m.id })),
        arcs: [],
        arcColor: [0.659, 0.333, 0.969],
        arcWidth: 0.5,
        arcHeight: 0.25,
        opacity: 0.9,
      })

      animate()
      // Fade in once the first frame is on screen.
      requestAnimationFrame(() => {
        canvas.style.opacity = "1"
      })
    }

    if (canvas.offsetWidth > 0) {
      init()
    } else {
      resizeObserver = new ResizeObserver((entries) => {
        if ((entries[0]?.contentRect.width ?? 0) > 0) {
          resizeObserver?.disconnect()
          resizeObserver = null
          init()
        }
      })
      resizeObserver.observe(canvas)
    }

    return () => {
      if (animationId) cancelAnimationFrame(animationId)
      resizeObserver?.disconnect()
      globe?.destroy()
    }
    // speed and sensitivity are read through refs — they must not re-init cobe.
  }, [markers])

  return (
    <div className={`relative aspect-square select-none ${className}`}>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        style={{
          width: "100%",
          height: "100%",
          cursor: "grab",
          opacity: 0,
          transition: "opacity 1.2s ease",
          borderRadius: "50%",
          touchAction: "none",
        }}
      />
      {markers.map((m) => (
        <div
          key={m.id}
          // cobe publishes an `anchor-name` per marker; the polaroid is tethered to it via
          // CSS Anchor Positioning. `.cobe-polaroid` hides these where that is unsupported
          // (see globals.css) rather than letting them pile up in the corner.
          className="cobe-polaroid"
          role={onSelect ? "button" : undefined}
          tabIndex={onSelect ? 0 : undefined}
          aria-label={onSelect ? `Open ${m.caption}` : undefined}
          title={onSelect ? m.caption : undefined}
          onPointerDown={onSelect ? handlePolaroidPointerDown : undefined}
          onClick={onSelect ? (e) => handlePolaroidClick(m, e) : undefined}
          onKeyDown={
            onSelect
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    onSelect(m)
                  }
                }
              : undefined
          }
          style={
            {
              position: "absolute",
              positionAnchor: `--cobe-${m.id}`,
              bottom: "anchor(top)",
              left: "anchor(center)",
              translate: "-50% 0",
              marginBottom: 8,
              background: "var(--polaroid-paper, #f2f1e6)",
              padding: "6px 6px 24px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 1px 2px rgba(0,0,0,0.2)",
              transform: `rotate(${m.rotate}deg)`,
              pointerEvents: onSelect ? "auto" : "none",
              cursor: onSelect ? "pointer" : "default",
              touchAction: "none",
              opacity: `var(--cobe-visible-${m.id}, 0)`,
              filter: `blur(calc((1 - var(--cobe-visible-${m.id}, 0)) * 8px))`,
              transition: "opacity 0.3s, filter 0.3s",
            } as React.CSSProperties
          }
        >
          <img
            src={m.image}
            alt={m.caption}
            style={{ display: "block", width: 60, height: 60, objectFit: "cover" }}
          />
          <span
            style={{
              position: "absolute",
              bottom: 5,
              left: 0,
              right: 0,
              textAlign: "center",
              fontFamily: "var(--font-caveat), cursive",
              fontSize: "0.7rem",
              color: "var(--polaroid-ink, #1f1f1f)",
              letterSpacing: "0.02em",
            }}
          >
            {m.caption}
          </span>
        </div>
      ))}
    </div>
  )
}

export default GlobePolaroids
