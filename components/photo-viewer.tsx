"use client"

/* eslint-disable @next/next/no-img-element -- Full-bleed photo viewer; next/image's
   layout machinery adds nothing to a single element sized off viewport height. */

/**
 * The fullscreen polaroid. Rendered once in the root layout, so any page that calls
 * `setSelectedCard` gets the same viewer: flip, notes, details, download, favourite.
 */

import React, { useCallback, useEffect, useRef, useState } from "react"
import { CalendarDays, Clock, Download, Heart, MapPin, PenLine, X } from "lucide-react"

import { formatTakenAt, type GalleryPhoto } from "@/lib/gallery-config"
import {
  ACCENT,
  POLAROID_FILTER,
  POLAROID_INK,
  POLAROID_PAPER,
  handleImageError,
  useCard,
} from "@/components/photo-context"

/* =========================
   Card Modal
   ========================= */

/**
 * The opened polaroid. Keyed on card id by the caller, so picking a different photo
 * remounts this and the flip resets to the front without an effect to undo it.
 */
function PolaroidViewer({ card, onClose }: { card: GalleryPhoto; onClose: () => void }) {
  const { favorites, toggleFavorite, notes, writeNote } = useCard()
  const tiltRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [flipped, setFlipped] = useState(false)

  const isFavorited = favorites.has(card.id)
  const note = notes[card.id] ?? ""

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    closeRef.current?.focus()
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  // Pointer tilt, but only on the front — tilting while flipped fights the flip transform.
  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    const el = tiltRef.current
    if (!el || flipped) return
    const rect = el.getBoundingClientRect()
    const rotateX = (e.clientY - rect.top - rect.height / 2) / 30
    const rotateY = (rect.width / 2 - (e.clientX - rect.left)) / 30
    el.style.transition = "none"
    el.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
  }

  const resetTilt = () => {
    const el = tiltRef.current
    if (!el) return
    el.style.transition = "transform 0.5s ease-out"
    el.style.transform = "rotateX(0deg) rotateY(0deg)"
  }

  const handleDownload = async () => {
    const filename =
      card.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "photo"
    try {
      const res = await fetch(card.imageUrl, { mode: "cors" })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${filename}.jpg`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      // Cross-origin host without CORS headers — fall back to opening the image.
      window.open(card.imageUrl, "_blank", "noopener,noreferrer")
    }
  }

  const faceStyle: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
    backgroundColor: POLAROID_PAPER,
    boxShadow: "0 40px 80px rgba(0,0,0,0.55), 0 8px 24px rgba(0,0,0,0.4)",
  }

  return (
    <>
      <button
        ref={closeRef}
        onClick={onClose}
        aria-label="Close"
        className="absolute top-6 right-6 z-10 text-white/80 transition-colors hover:text-white"
      >
        <X className="h-9 w-9" />
      </button>

      {/* Sized off viewport height so the whole polaroid fits, at real 88x107 proportions. */}
      <div style={{ perspective: "1800px" }}>
        <div
          ref={tiltRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
          style={{ transformStyle: "preserve-3d" }}
        >
          <div
            className="relative transition-transform duration-500 ease-out"
            style={{
              height: "min(78vh, 780px)",
              // 88/107 is the square polaroid. A narrower picture (a photobooth
              // strip is ~0.3) makes a narrower card rather than a cropped one.
              aspectRatio: `${88 * (card.aspect ?? 1)} / 107`,
              transformStyle: "preserve-3d",
              transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            {/* FRONT */}
            <div style={faceStyle} className="flex min-h-0 flex-col p-[5%]">
              {/*
                shrink-0 plus an absolutely-positioned image. As a flex item in a column,
                this box gets min-height:auto, so a tall photo's intrinsic height wins over
                aspect-ratio and pushes the picture past the bottom of the card — where it
                covered the buttons and swallowed their clicks. Out of flow, it cannot.
              */}
              <div
                className="relative w-full shrink-0 overflow-hidden bg-black"
                style={{ aspectRatio: `${card.aspect ?? 1} / 1` }}
              >
                <img
                  className="absolute inset-0 h-full w-full object-cover"
                  alt={card.alt}
                  src={card.imageUrl}
                  onError={handleImageError}
                  style={{ filter: POLAROID_FILTER }}
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{ boxShadow: "inset 0 0 60px rgba(70, 45, 20, 0.35)" }}
                />
              </div>

              <div className="flex flex-1 flex-col items-center justify-center">
                <h3
                  className="text-center text-4xl leading-none"
                  style={{ fontFamily: "var(--font-caveat)", color: POLAROID_INK }}
                >
                  {card.title}
                </h3>
                {note.trim() && (
                  <p className="mt-2 text-xs opacity-50" style={{ color: POLAROID_INK }}>
                    written on the back
                  </p>
                )}
              </div>
            </div>

            {/* BACK — ruled paper, as if you turned the print over. */}
            <div
              style={{ ...faceStyle, transform: "rotateY(180deg)" }}
              className="flex flex-col p-[7%]"
            >
              <p
                className="text-3xl leading-none"
                style={{ fontFamily: "var(--font-caveat)", color: POLAROID_INK, opacity: 0.55 }}
              >
                {card.title}
              </p>

              {/* Where and when, the way it would be stamped on the back of a print. */}
              <div
                className="mt-2 mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-b pb-3 text-[11px] uppercase tracking-wide"
                style={{ color: POLAROID_INK, opacity: 0.5, borderColor: "rgba(31,31,31,0.18)" }}
              >
                {card.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" strokeWidth={2} />
                    {card.location}
                  </span>
                )}
                {card.takenAt && (
                  <>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" strokeWidth={2} />
                      {formatTakenAt(card.takenAt).date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" strokeWidth={2} />
                      {formatTakenAt(card.takenAt).time}
                    </span>
                  </>
                )}
                {!card.location && !card.takenAt && <span>No details recorded</span>}
              </div>

              <textarea
                value={note}
                onChange={(e) => writeNote(card.id, e.target.value)}
                placeholder="Write something on the back…"
                spellCheck={false}
                className="flex-1 w-full resize-none bg-transparent outline-none placeholder:opacity-35"
                style={{
                  fontFamily: "var(--font-caveat)",
                  color: POLAROID_INK,
                  fontSize: "1.75rem",
                  lineHeight: "2.25rem",
                  // Ruled lines, aligned to the line-height above.
                  backgroundImage:
                    "repeating-linear-gradient(to bottom, transparent 0px, transparent 35px, rgba(31,31,31,0.16) 35px, rgba(31,31,31,0.16) 36px)",
                }}
              />
              <p className="mt-2 text-xs opacity-40" style={{ color: POLAROID_INK }}>
                Saved as you type — on this browser only, until storage is wired up.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls sit outside the flipper so they stay put when the card turns. */}
      <div className="mt-6 flex items-center gap-2">
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-4 text-base font-medium text-white outline-none transition hover:opacity-85 active:scale-[0.97]"
          style={{ backgroundColor: ACCENT }}
        >
          <Download className="h-4 w-4" strokeWidth={1.8} />
          <span>Download</span>
        </button>

        <button
          type="button"
          onClick={() => {
            resetTilt()
            setFlipped((v) => !v)
          }}
          aria-pressed={flipped}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-4 text-base font-medium text-white outline-none transition hover:opacity-85 active:scale-[0.97]"
          style={{ backgroundColor: flipped ? "#6d28d9" : ACCENT }}
        >
          <PenLine className="h-4 w-4" strokeWidth={1.8} />
          <span>{flipped ? "Show photo" : "Write on the back"}</span>
        </button>

        <button
          type="button"
          onClick={() => toggleFavorite(card.id)}
          aria-pressed={isFavorited}
          aria-label={isFavorited ? "Remove from favourites" : "Add to favourites"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white outline-none transition hover:opacity-85 active:scale-[0.97]"
          style={{ backgroundColor: ACCENT }}
        >
          <Heart className="h-4 w-4" strokeWidth={1.8} fill={isFavorited ? "currentColor" : "none"} />
        </button>
      </div>
    </>
  )
}

export function CardModal() {
  const { selectedCard, setSelectedCard } = useCard()
  const handleClose = useCallback(() => setSelectedCard(null), [setSelectedCard])

  if (!selectedCard) return null

  const handleBackdropClick: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (e.target === e.currentTarget) handleClose()
  }

  return (
    <div
      // z-[100] clears the dock's z-50. At z-50 the dock rendered on top of this
      // viewer's buttons (it is a later sibling in the layout) and swallowed their clicks.
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/70 p-6 backdrop-blur-2xl"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label={selectedCard.title}
    >
      <PolaroidViewer key={selectedCard.id} card={selectedCard} onClose={handleClose} />
    </div>
  )
}
