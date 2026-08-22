"use client"

/* eslint-disable @next/next/no-img-element -- These <img> tags live inside a drei <Html>
   overlay that is projected into the WebGL scene. next/image's sizing and layout machinery
   does not apply to transform-projected DOM, so a plain <img> is correct here. */

import React, {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import * as THREE from "three"
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber"
import { Environment, Html, OrbitControls, Plane } from "@react-three/drei"
import { Heart } from "lucide-react"

import { GALLERY_PHOTOS, GALLERY_TITLE, type GalleryPhoto } from "@/lib/gallery-config"
import {
  ACCENT,
  POLAROID_FILTER,
  POLAROID_INK,
  POLAROID_PAPER,
  POLAROID_VIGNETTE,
  handleImageError,
  useCard,
} from "@/components/photo-context"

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

  // One photo height for every card, whatever the picture's shape; the width
  // follows from its aspect. Keeps a strip and a square the same size on the
  // sphere, with identical chrome.
  const aspect = card.aspect ?? 1
  const photoH = 280
  const photoW = Math.round(photoH * aspect)
  const cardW = photoW + 40

  return (
    <group ref={groupRef} position={[position.x, position.y, position.z]}>
      {/* Invisible hit target. depthWrite=false so it never occludes the scene behind it. */}
      <Plane
        args={[4.5 * (cardW / 320), 6]}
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
          className="select-none px-5 pt-5 pb-16"
          style={{
            width: cardW,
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
              className="block w-full object-cover"
              style={{ height: photoH, filter: POLAROID_FILTER }}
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
=======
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
      {/* No wireframe spheres. They were scaffolding tuned for a black starfield and
          read as scratches over the shader background — the layout maths below does
          not depend on them, so the photos simply float on their own. */}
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
    <div className="w-full min-h-screen text-white px-10 py-10">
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
                className="block w-full object-cover"
                style={{ aspectRatio: `${photo.aspect ?? 1} / 1`, filter: POLAROID_FILTER }}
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
    <>
      {/* No background of its own — the shader in the root layout shows through.
          The provider and the photo viewer live in the root layout, so the globe
          page opens the same viewer against the same photos. */}
      <div className="w-full h-screen relative overflow-hidden">
        <Canvas
          camera={{ position: [0, 0, 15], fov: 60 }}
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true }}
          className="absolute inset-0 z-10"
          onCreated={({ gl }) => {
            gl.domElement.style.pointerEvents = "auto"
            // Transparent clear, so the shader background is visible behind the cards.
            gl.setClearAlpha(0)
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
      </div>
    </>
  )
}
