"use client"

/* eslint-disable @next/next/no-img-element -- These <img> tags live inside a drei <Html>
   overlay that is projected into the WebGL scene. next/image's sizing and layout machinery
   does not apply to transform-projected DOM, so a plain <img> is correct here. */

import React, {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import * as THREE from "three"
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber"
import { Environment, Html, OrbitControls, Plane, Sphere } from "@react-three/drei"
import { Download, Heart, PenLine, X } from "lucide-react"

import { GALLERY_PHOTOS, GALLERY_TITLE, type GalleryPhoto } from "@/lib/gallery-config"

/** Violet Disco primary. Mirrors --primary in globals.css, for the WebGL side that cannot read CSS vars. */
const ACCENT = "#a855f7"
const FAVORITES_KEY = "teletubbies:favorites"
const NOTES_KEY = "teletubbies:notes"

/** Warm, slightly faded Kodak instant-film grade. Applied to every photo in the app. */
const POLAROID_FILTER =
  "sepia(0.32) saturate(1.35) contrast(0.92) brightness(1.06) hue-rotate(-6deg)"

/** Instant film falls off at the corners. */
const POLAROID_VIGNETTE = "inset 0 0 22px rgba(70, 45, 20, 0.35)"

/** Instant-film stock, from the theme's cream background. */
const POLAROID_PAPER = "#f2f1e6"
const POLAROID_INK = "#1f1f1f"

/** Drawn in place of a photo whose URL fails to load, so one dead link never shows a broken icon. */
const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400">` +
      `<rect width="300" height="400" fill="#1F2121"/>` +
      `<circle cx="150" cy="168" r="46" fill="#2c2f2f"/>` +
      `<rect x="70" y="242" width="160" height="14" rx="7" fill="#2c2f2f"/>` +
      `</svg>`
  )

function handleImageError(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget
  if (img.src !== FALLBACK_IMAGE) img.src = FALLBACK_IMAGE
}

/* =========================
   WebGL capability

   Browsers with graphics acceleration switched off cannot create a WebGL context at all.
   Constructing THREE.WebGLRenderer there throws, which would take the whole page down —
   so the capability is checked once up front and the gallery falls back to a plain grid.
   ========================= */

type WebGLState = "unknown" | "available" | "unavailable"

let webglState: WebGLState | null = null

function getWebGLSupport(): WebGLState {
  if (webglState !== null) return webglState
  try {
    const canvas = document.createElement("canvas")
    webglState =
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
        ? "available"
        : "unavailable"
  } catch {
    webglState = "unavailable"
  }
  return webglState
}

/**
 * "unknown" rather than a guess. There is no canvas on the server, and guessing "available"
 * would mount the whole 3D tree for the hydration pass — long enough for THREE.WebGLRenderer
 * to throw on a machine without WebGL before React could swap in the fallback.
 */
function getServerWebGLSupport(): WebGLState {
  return "unknown"
}

/** Capability never changes for the life of the document, so there is nothing to subscribe to. */
function subscribeWebGL() {
  return () => {}
}

/* =========================
   Favourites store

   localStorage is an external store, so it is read through useSyncExternalStore rather
   than hydrated with setState in an effect. That keeps the server and client snapshots
   consistent and keeps two open tabs in sync via the `storage` event.
   ========================= */

const EMPTY_FAVORITES: ReadonlySet<string> = new Set()

let favoritesCache: ReadonlySet<string> | null = null
const favoritesListeners = new Set<() => void>()

/** Must return a referentially stable value between changes, or React re-renders forever. */
function getFavorites(): ReadonlySet<string> {
  if (favoritesCache) return favoritesCache
  let stored: string[] = []
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY)
    if (raw) stored = JSON.parse(raw) as string[]
  } catch {
    /* localStorage blocked (private mode, cookie settings) — fall back to empty. */
  }
  favoritesCache = new Set(stored)
  return favoritesCache
}

/** Nothing is favourited during prerender; the real set arrives on the first client read. */
function getServerFavorites(): ReadonlySet<string> {
  return EMPTY_FAVORITES
}

function subscribeFavorites(listener: () => void) {
  favoritesListeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== FAVORITES_KEY) return
    favoritesCache = null
    listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    favoritesListeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

function toggleFavoriteId(id: string) {
  const next = new Set(getFavorites())
  if (next.has(id)) next.delete(id)
  else next.add(id)
  favoritesCache = next
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...next]))
  } catch {
    /* ignore — favourites stay in memory for this session */
  }
  favoritesListeners.forEach((listener) => listener())
}

/* =========================
   Notes store

   What gets written on the back of each polaroid, keyed by photo id.
   Same external-store treatment as favourites.

   NOTE: this is per-browser. Once storage is wired up these move to the backend,
   otherwise the two of you will not see each other's notes.
   ========================= */

type NotesMap = Readonly<Record<string, string>>

const EMPTY_NOTES: NotesMap = {}

let notesCache: NotesMap | null = null
const notesListeners = new Set<() => void>()

function getNotes(): NotesMap {
  if (notesCache) return notesCache
  let stored: Record<string, string> = {}
  try {
    const raw = window.localStorage.getItem(NOTES_KEY)
    if (raw) stored = JSON.parse(raw) as Record<string, string>
  } catch {
    /* localStorage blocked — notes stay in memory for this session. */
  }
  notesCache = stored
  return notesCache
}

function getServerNotes(): NotesMap {
  return EMPTY_NOTES
}

function subscribeNotes(listener: () => void) {
  notesListeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== NOTES_KEY) return
    notesCache = null
    listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    notesListeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

function setNote(id: string, text: string) {
  const next = { ...getNotes(), [id]: text }
  notesCache = next
  try {
    window.localStorage.setItem(NOTES_KEY, JSON.stringify(next))
  } catch {
    /* ignore — in-memory only */
  }
  notesListeners.forEach((listener) => listener())
}

/* =========================
   Card Context
   ========================= */

type CardContextType = {
  selectedCard: GalleryPhoto | null
  setSelectedCard: (card: GalleryPhoto | null) => void
  cards: GalleryPhoto[]
  favorites: ReadonlySet<string>
  toggleFavorite: (id: string) => void
  notes: NotesMap
  writeNote: (id: string, text: string) => void
}

const CardContext = createContext<CardContextType | undefined>(undefined)

function useCard() {
  const ctx = useContext(CardContext)
  if (!ctx) throw new Error("useCard must be used within CardProvider")
  return ctx
}

function CardProvider({
  children,
  cards,
}: {
  children: React.ReactNode
  cards: GalleryPhoto[]
}) {
  const [selectedCard, setSelectedCard] = useState<GalleryPhoto | null>(null)
  const favorites = useSyncExternalStore(subscribeFavorites, getFavorites, getServerFavorites)
  const toggleFavorite = useCallback((id: string) => toggleFavoriteId(id), [])

  const notes = useSyncExternalStore(subscribeNotes, getNotes, getServerNotes)
  const writeNote = useCallback((id: string, text: string) => setNote(id, text), [])

  const value = useMemo(
    () => ({ selectedCard, setSelectedCard, cards, favorites, toggleFavorite, notes, writeNote }),
    [selectedCard, cards, favorites, toggleFavorite, notes, writeNote]
  )

  return <CardContext.Provider value={value}>{children}</CardContext.Provider>
}

/* =========================
   Starfield Background
   ========================= */

function StarfieldBackground() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      2000
    )
    // Guarded as well as gated: context creation can still fail after the capability check
    // (GPU process crash, driver reset) and an uncaught throw here would blank the page.
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch (err) {
      console.warn("Starfield disabled — could not create a WebGL context.", err)
      return
    }
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 1)
    mount.appendChild(renderer.domElement)

    const starsGeometry = new THREE.BufferGeometry()
    const starsCount = 10000
    const positions = new Float32Array(starsCount * 3)
    for (let i = 0; i < starsCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2000
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2000
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2000
    }
    starsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
    const starsMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.7,
      sizeAttenuation: true,
    })
    const stars = new THREE.Points(starsGeometry, starsMaterial)
    scene.add(stars)

    camera.position.z = 10

    let animationId = 0
    const animate = () => {
      animationId = requestAnimationFrame(animate)
      stars.rotation.y += 0.0001
      stars.rotation.x += 0.00005
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
      cancelAnimationFrame(animationId)
      // `mount` is captured above; reading mountRef.current here would be null after unmount.
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement)
      }
      renderer.dispose()
      starsGeometry.dispose()
      starsMaterial.dispose()
    }
  }, [])

  return <div ref={mountRef} className="fixed top-0 left-0 w-full h-full z-0 bg-black" />
}

/* =========================
   Floating Card
   ========================= */

type CardPosition = { x: number; y: number; z: number }

function FloatingCard({ card, position }: { card: GalleryPhoto; position: CardPosition }) {
  const groupRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const { setSelectedCard, favorites } = useCard()
  const isFavorited = favorites.has(card.id)

  // Billboard the card so it always faces the camera as you orbit.
  useFrame(({ camera }) => {
    groupRef.current?.lookAt(camera.position)
  })

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    setSelectedCard(card)
  }
  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setHovered(true)
    document.body.style.cursor = "pointer"
  }
  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setHovered(false)
    document.body.style.cursor = "auto"
  }

  // Reset the cursor if this card unmounts while hovered.
  useEffect(() => () => {
    document.body.style.cursor = "auto"
  }, [])

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      {/* Invisible hit target. depthWrite=false so it never occludes the scene behind it. */}
      <Plane
        args={[4.5, 6]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </Plane>

      {/*
        The card is laid out at 2x and scaled back down by halving distanceFactor
        (apparent size is DOM size x distanceFactor, so 320px @ 5 matches 160px @ 10).
        Same size on screen, twice the pixels — which is what stops it going soft
        when you zoom the camera in.
      */}
      <Html
        transform
        distanceFactor={5}
        position={[0, 0, 0.01]}
        style={{
          transition: "transform 0.3s ease",
          transform: hovered ? "scale(1.15)" : "scale(1)",
          pointerEvents: "none",
        }}
      >
        {/* Polaroid: square photo, even margins, deep chin for the caption. Square corners. */}
        <div
          className="w-80 select-none px-5 pt-5 pb-16"
          style={{
            backgroundColor: POLAROID_PAPER,
            boxShadow: hovered
              ? "0 50px 100px rgba(168, 85, 247, 0.45), 0 0 60px rgba(168, 85, 247, 0.3)"
              : "0 30px 60px rgba(0, 0, 0, 0.6)",
            border: hovered
              ? "4px solid rgba(168, 85, 247, 0.55)"
              : "2px solid rgba(0, 0, 0, 0.18)",
          }}
        >
          <div className="relative bg-black">
            <img
              src={card.imageUrl}
              alt={card.alt}
              className="block aspect-square w-full object-cover"
              style={{ filter: POLAROID_FILTER }}
              loading="lazy"
              draggable={false}
              onError={handleImageError}
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{ boxShadow: "inset 0 0 44px rgba(70, 45, 20, 0.35)" }}
            />
            {isFavorited && (
              <Heart
                className="absolute top-3 right-3 h-8 w-8 drop-shadow"
                style={{ color: ACCENT }}
                fill="currentColor"
                strokeWidth={1.8}
              />
            )}
          </div>
          <p
            className="mt-4 truncate text-center text-[30px] leading-none"
            style={{ fontFamily: "var(--font-caveat)", color: POLAROID_INK }}
          >
            {card.title}
          </p>
        </div>
      </Html>
    </group>
  )
}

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
              aspectRatio: "88 / 107",
              transformStyle: "preserve-3d",
              transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            {/* FRONT */}
            <div style={faceStyle} className="flex flex-col p-[5%]">
              <div className="relative w-full bg-black" style={{ aspectRatio: "1 / 1" }}>
                <img
                  className="block h-full w-full object-cover"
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
                className="mb-2 text-3xl leading-none"
                style={{ fontFamily: "var(--font-caveat)", color: POLAROID_INK, opacity: 0.55 }}
              >
                {card.title}
              </p>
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

function CardModal() {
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

/* =========================
   Environment, isolated
   ========================= */

/**
 * drei's <Environment preset> pulls an HDRI off a CDN. If that request fails the whole
 * Canvas subtree would unmount, taking the gallery with it — so it gets its own boundary.
 * The ambient and point lights below carry the scene on their own if it never arrives.
 */
class EnvironmentBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

/* =========================
   Card Galaxy
   ========================= */

function CardGalaxy() {
  const { cards } = useCard()

  // Fibonacci sphere: spreads any number of cards evenly over a sphere, in 3 depth layers.
  const cardPositions = useMemo<CardPosition[]>(() => {
    const numCards = cards.length
    const goldenRatio = (1 + Math.sqrt(5)) / 2

    return Array.from({ length: numCards }, (_, i) => {
      const y = numCards === 1 ? 0 : 1 - (i / (numCards - 1)) * 2
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y))
      const theta = (2 * Math.PI * i) / goldenRatio
      const layerRadius = 12 + (i % 3) * 4

      return {
        x: Math.cos(theta) * radiusAtY * layerRadius,
        y: y * layerRadius,
        z: Math.sin(theta) * radiusAtY * layerRadius,
      }
    })
  }, [cards.length])

  return (
    <>
      <Sphere args={[2, 32, 32]}>
        <meshStandardMaterial color="#1a1a2e" transparent opacity={0.15} wireframe />
      </Sphere>
      <Sphere args={[12, 32, 32]}>
        <meshStandardMaterial color={ACCENT} transparent opacity={0.05} wireframe />
      </Sphere>
      <Sphere args={[16, 32, 32]}>
        <meshStandardMaterial color={ACCENT} transparent opacity={0.03} wireframe />
      </Sphere>
      <Sphere args={[20, 32, 32]}>
        <meshStandardMaterial color={ACCENT} transparent opacity={0.02} wireframe />
      </Sphere>

      {cards.map((card, i) => (
        <FloatingCard key={card.id} card={card} position={cardPositions[i]} />
      ))}
    </>
  )
}

/* =========================
   Export
   ========================= */

export type StellarCardGalleryProps = {
  /** Photos to show. Defaults to the placeholder set in `lib/gallery-config.ts`. */
  photos?: GalleryPhoto[]
  /** Only surfaces in the no-WebGL fallback; the 3D view carries no overlay text. */
  title?: string
}

/** Shown when the browser has no WebGL. Still lets you see every photo. */
function WebGLUnavailable({ photos, title }: { photos: GalleryPhoto[]; title: string }) {
  return (
    <div className="w-full min-h-screen bg-black text-white px-10 py-10">
      <h1 className="text-2xl font-bold">{title}</h1>

      <div className="mt-4 max-w-3xl rounded-lg border border-white/15 bg-white/5 p-4 text-sm">
        <p className="font-medium" style={{ color: ACCENT }}>
          The 3D view needs WebGL, and this browser has graphics acceleration switched off.
        </p>
        <p className="mt-2 opacity-80 leading-relaxed">
          In Chrome, open <code className="text-white">chrome://settings/system</code> and turn on{" "}
          <strong className="text-white">Use graphics acceleration when available</strong>, then fully
          quit and reopen the browser. You can confirm it took effect at{" "}
          <code className="text-white">chrome://gpu</code>. Every photo is below in the meantime.
        </p>
      </div>

      {/* pb-32 keeps the last row clear of the dock. */}
      <div className="mt-8 grid grid-cols-5 gap-6 pb-32">
        {photos.map((photo) => (
          <figure
            key={photo.id}
            className="px-3 pt-3 pb-7 shadow-lg"
            style={{ backgroundColor: POLAROID_PAPER }}
          >
            <div className="relative bg-black">
              <img
                src={photo.imageUrl}
                alt={photo.alt}
                onError={handleImageError}
                className="block aspect-square w-full object-cover"
                style={{ filter: POLAROID_FILTER }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{ boxShadow: POLAROID_VIGNETTE }}
              />
            </div>
            <figcaption
              className="mt-2 truncate text-center text-lg leading-none"
              style={{ fontFamily: "var(--font-caveat)", color: POLAROID_INK }}
            >
              {photo.title}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

export default function StellarCardGallery({
  photos = GALLERY_PHOTOS,
  title = GALLERY_TITLE,
}: StellarCardGalleryProps) {
  const webgl = useSyncExternalStore(subscribeWebGL, getWebGLSupport, getServerWebGLSupport)

  // Hydration pass: capability not yet known. The page is black either way, so hold a black
  // frame for the one render rather than mounting a renderer that might throw.
  if (webgl === "unknown") return <div className="w-full h-screen bg-black" />
  if (webgl === "unavailable") return <WebGLUnavailable photos={photos} title={title} />

  return (
    <CardProvider cards={photos}>
      <div className="w-full h-screen relative overflow-hidden bg-black">
        <StarfieldBackground />

        <Canvas
          camera={{ position: [0, 0, 15], fov: 60 }}
          dpr={[1, 2]}
          className="absolute inset-0 z-10"
          onCreated={({ gl }) => {
            gl.domElement.style.pointerEvents = "auto"
          }}
        >
          <Suspense fallback={null}>
            <EnvironmentBoundary>
              <Environment preset="night" />
            </EnvironmentBoundary>
            <ambientLight intensity={0.4} />
            <pointLight position={[10, 10, 10]} intensity={0.6} />
            <pointLight position={[-10, -10, -10]} intensity={0.3} />
            <CardGalaxy />
            <OrbitControls
              makeDefault
              enablePan
              enableZoom
              enableRotate
              minDistance={5}
              maxDistance={40}
              autoRotate={false}
              rotateSpeed={0.5}
              zoomSpeed={1.2}
              panSpeed={0.8}
              target={[0, 0, 0]}
            />
          </Suspense>
        </Canvas>

        <CardModal />
      </div>
    </CardProvider>
  )
}
