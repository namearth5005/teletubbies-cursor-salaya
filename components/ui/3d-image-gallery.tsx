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
import { Download, Heart, X } from "lucide-react"

import {
  GALLERY_PHOTOS,
  GALLERY_SUBTITLE,
  GALLERY_TITLE,
  type GalleryPhoto,
} from "@/lib/gallery-config"

const ACCENT = "#31b8c6"
const FAVORITES_KEY = "teletubbies:favorites"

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
   Card Context
   ========================= */

type CardContextType = {
  selectedCard: GalleryPhoto | null
  setSelectedCard: (card: GalleryPhoto | null) => void
  cards: GalleryPhoto[]
  favorites: ReadonlySet<string>
  toggleFavorite: (id: string) => void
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

  const value = useMemo(
    () => ({ selectedCard, setSelectedCard, cards, favorites, toggleFavorite }),
    [selectedCard, cards, favorites, toggleFavorite]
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

      <Html
        transform
        distanceFactor={10}
        position={[0, 0, 0.01]}
        style={{
          transition: "transform 0.3s ease",
          transform: hovered ? "scale(1.15)" : "scale(1)",
          pointerEvents: "none",
        }}
      >
        <div
          className="w-40 h-52 rounded-lg overflow-hidden shadow-2xl bg-[#1F2121] p-3 select-none"
          style={{
            boxShadow: hovered
              ? "0 25px 50px rgba(49, 184, 198, 0.5), 0 0 30px rgba(49, 184, 198, 0.3)"
              : "0 15px 30px rgba(0, 0, 0, 0.6)",
            border: hovered
              ? "2px solid rgba(49, 184, 198, 0.5)"
              : "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          <div className="relative">
            <img
              src={card.imageUrl}
              alt={card.alt}
              className="w-full h-40 object-cover rounded-md"
              loading="lazy"
              draggable={false}
              onError={handleImageError}
            />
            {isFavorited && (
              <Heart
                className="absolute top-1.5 right-1.5 h-4 w-4 drop-shadow"
                style={{ color: ACCENT }}
                fill="currentColor"
                strokeWidth={1.8}
              />
            )}
          </div>
          <div className="mt-1 text-center">
            <p className="text-white text-xs font-medium truncate">{card.title}</p>
          </div>
        </div>
      </Html>
    </group>
  )
}

/* =========================
   Card Modal
   ========================= */

function CardModal() {
  const { selectedCard, setSelectedCard, favorites, toggleFavorite } = useCard()
  const cardRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  const handleClose = useCallback(() => setSelectedCard(null), [setSelectedCard])

  // Close on Escape, and move focus to the close button when the modal opens.
  useEffect(() => {
    if (!selectedCard) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose()
    }
    window.addEventListener("keydown", onKeyDown)
    closeRef.current?.focus()
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [selectedCard, handleClose])

  if (!selectedCard) return null

  const isFavorited = favorites.has(selectedCard.id)

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const rotateX = (e.clientY - rect.top - rect.height / 2) / 15
    const rotateY = (rect.width / 2 - (e.clientX - rect.left)) / 15
    // Clear the ease-out set on leave, otherwise the tilt lags behind the pointer.
    el.style.transition = "none"
    el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
  }

  const handleMouseLeave = () => {
    const el = cardRef.current
    if (!el) return
    el.style.transition = "transform 0.5s ease-out"
    el.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)"
  }

  const handleBackdropClick: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (e.target === e.currentTarget) handleClose()
  }

  const handleDownload = async () => {
    const filename =
      selectedCard.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") ||
      "photo"
    try {
      const res = await fetch(selectedCard.imageUrl, { mode: "cors" })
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
      window.open(selectedCard.imageUrl, "_blank", "noopener,noreferrer")
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label={selectedCard.title}
    >
      <div className="relative w-full max-w-md">
        <button
          ref={closeRef}
          onClick={handleClose}
          aria-label="Close"
          className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors z-10"
        >
          <X className="w-8 h-8" />
        </button>

        <div style={{ perspective: "1000px" }} className="w-full">
          <div
            ref={cardRef}
            className="relative rounded-[16px] bg-[#1F2121] p-4 w-full"
            style={{
              transformStyle: "preserve-3d",
              boxShadow:
                "rgba(0, 0, 0, 0.01) 0px 520px 146px 0px, rgba(0, 0, 0, 0.04) 0px 333px 133px 0px, rgba(0, 0, 0, 0.26) 0px 83px 83px 0px, rgba(0, 0, 0, 0.29) 0px 21px 46px 0px",
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <div className="relative w-full mb-4" style={{ aspectRatio: "3 / 4" }}>
              <img
                loading="lazy"
                className="absolute inset-0 h-full w-full rounded-[16px] bg-black object-cover"
                alt={selectedCard.alt}
                src={selectedCard.imageUrl}
                onError={handleImageError}
                style={{ boxShadow: "rgba(0, 0, 0, 0.05) 0px 5px 6px 0px" }}
              />
            </div>

            <h3 className="text-white text-lg font-semibold mb-4 text-center">
              {selectedCard.title}
            </h3>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex h-9 flex-1 items-center justify-center rounded-lg text-base font-medium text-black outline-none transition duration-300 ease-out hover:opacity-80 active:scale-[0.97]"
                style={{ backgroundColor: ACCENT }}
              >
                <div className="flex items-center gap-1.5">
                  <Download className="h-4 w-4" strokeWidth={1.8} />
                  <span>Download</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(selectedCard.id)}
                aria-pressed={isFavorited}
                aria-label={isFavorited ? "Remove from favourites" : "Add to favourites"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-black outline-none transition duration-300 ease-out hover:opacity-80 active:scale-[0.97]"
                style={{ backgroundColor: ACCENT }}
              >
                <Heart
                  className="h-4 w-4"
                  strokeWidth={1.8}
                  fill={isFavorited ? "currentColor" : "none"}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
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
  title?: string
  subtitle?: string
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

      <div className="mt-8 grid grid-cols-5 gap-4">
        {photos.map((photo) => (
          <figure key={photo.id} className="rounded-lg bg-[#1F2121] p-3">
            <img
              src={photo.imageUrl}
              alt={photo.alt}
              onError={handleImageError}
              className="w-full rounded-md object-cover"
              style={{ aspectRatio: "3 / 4" }}
            />
            <figcaption className="mt-2 truncate text-center text-xs font-medium">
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
  subtitle = GALLERY_SUBTITLE,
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

        <div className="absolute top-4 left-4 z-20 text-white pointer-events-none">
          <h1 className="text-2xl font-bold mb-2">{title}</h1>
          <p className="text-sm opacity-70">{subtitle}</p>
        </div>
      </div>
    </CardProvider>
  )
}
