"use client"

/**
 * Photo state shared by every page: which photo is open, favourites, and the notes
 * written on the back of each one.
 *
 * This lives outside the 3D gallery so the globe can open the same viewer against the
 * same data — add a photo once and it appears in both places.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react"

import type { GalleryPhoto } from "@/lib/gallery-config"

/** Violet Disco primary. Mirrors --primary in globals.css, for the WebGL side that cannot read CSS vars. */
export const ACCENT = "#a855f7"
const FAVORITES_KEY = "teletubbies:favorites"
const NOTES_KEY = "teletubbies:notes"

/** Warm, slightly faded Kodak instant-film grade. Applied to every photo in the app. */
export const POLAROID_FILTER =
  "sepia(0.32) saturate(1.35) contrast(0.92) brightness(1.06) hue-rotate(-6deg)"

/** Instant film falls off at the corners. */
export const POLAROID_VIGNETTE = "inset 0 0 22px rgba(70, 45, 20, 0.35)"

/** Instant-film stock, from the theme's cream background. */
export const POLAROID_PAPER = "#f2f1e6"
export const POLAROID_INK = "#1f1f1f"

/** Drawn in place of a photo whose URL fails to load, so one dead link never shows a broken icon. */
export const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400">` +
      `<rect width="300" height="400" fill="#1F2121"/>` +
      `<circle cx="150" cy="168" r="46" fill="#2c2f2f"/>` +
      `<rect x="70" y="242" width="160" height="14" rx="7" fill="#2c2f2f"/>` +
      `</svg>`
  )

export function handleImageError(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget
  if (img.src !== FALLBACK_IMAGE) img.src = FALLBACK_IMAGE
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

export function useCard() {
  const ctx = useContext(CardContext)
  if (!ctx) throw new Error("useCard must be used within CardProvider")
  return ctx
}

export function CardProvider({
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
