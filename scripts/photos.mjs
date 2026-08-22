#!/usr/bin/env node
/**
 * Photo checker for the gallery.
 *
 *   npm run photos
 *
 * Cross-references `public/photos/` against `lib/gallery-config.ts` and reports:
 *   - config entries pointing at a local file that is not there (these render as
 *     the grey placeholder, silently)
 *   - files sitting in public/photos that nothing references
 *   - anything big enough to slow the page down or bloat the repo
 *
 * For unreferenced files it prints a ready-to-paste config entry, so swapping the
 * placeholder set for real photos is copy, run, paste, then fill in the words.
 *
 * No dependencies — plain Node, so it costs nothing at build time.
 */

import { readdirSync, readFileSync, statSync, existsSync } from "node:fs"
import { join, extname, basename } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..")
const PHOTO_DIR = join(ROOT, "public", "photos")
const CONFIG = join(ROOT, "lib", "gallery-config.ts")

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"])

/** Displayed around 520px, at up to 2x pixel density. Anything past this is wasted bytes. */
const IDEAL_WIDTH_NOTE = "resize to ~1400px on the long edge"
const WARN_BYTES = 1_500_000
const TOTAL_WARN_BYTES = 25_000_000

const bold = (s) => `[1m${s}[0m`
const dim = (s) => `[2m${s}[0m`
const red = (s) => `[31m${s}[0m`
const yellow = (s) => `[33m${s}[0m`
const green = (s) => `[32m${s}[0m`

const mb = (bytes) => `${(bytes / 1_000_000).toFixed(2)} MB`

function titleCase(name) {
  return name
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase())
}

// --- read what is on disk ----------------------------------------------------
let files = []
if (existsSync(PHOTO_DIR)) {
  files = readdirSync(PHOTO_DIR)
    .filter((f) => IMAGE_EXT.has(extname(f).toLowerCase()))
    .sort()
    .map((f) => ({ file: f, url: `/photos/${f}`, size: statSync(join(PHOTO_DIR, f)).size }))
}

// --- read what the config references ----------------------------------------
if (!existsSync(CONFIG)) {
  console.error(red(`Cannot find ${CONFIG}`))
  process.exit(1)
}
const configText = readFileSync(CONFIG, "utf8")
const referenced = [...configText.matchAll(/imageUrl:\s*"([^"]+)"/g)].map((m) => m[1])
const localRefs = referenced.filter((u) => u.startsWith("/"))
const remoteRefs = referenced.filter((u) => !u.startsWith("/"))

const ids = [...configText.matchAll(/\{\s*id:\s*"([^"]+)"/g)].map((m) => m[1])
const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i)

// --- report ------------------------------------------------------------------
console.log()
console.log(bold("Photos"))
console.log(`  on disk (public/photos)  ${files.length}`)
console.log(`  referenced by config     ${referenced.length}  ${dim(`(${localRefs.length} local, ${remoteRefs.length} remote)`)}`)

let problems = 0

if (duplicateIds.length) {
  problems++
  console.log()
  console.log(red(`  Duplicate ids: ${[...new Set(duplicateIds)].join(", ")}`))
  console.log(dim("  Ids key favourites and notes, so duplicates share each other's."))
}

const onDisk = new Set(files.map((f) => f.url))
const missing = localRefs.filter((u) => !onDisk.has(u))
if (missing.length) {
  problems++
  console.log()
  console.log(red(`  Missing files (${missing.length}) — these render as the grey placeholder:`))
  missing.forEach((u) => console.log(`    ${u}`))
}

const referencedSet = new Set(referenced)
const unused = files.filter((f) => !referencedSet.has(f.url))

const heavy = files.filter((f) => f.size > WARN_BYTES)
if (heavy.length) {
  console.log()
  console.log(yellow(`  Large files (${heavy.length}) — ${IDEAL_WIDTH_NOTE}:`))
  heavy.forEach((f) => console.log(`    ${f.file}  ${mb(f.size)}`))
}

const total = files.reduce((n, f) => n + f.size, 0)
if (files.length) {
  console.log()
  console.log(`  total  ${mb(total)}${total > TOTAL_WARN_BYTES ? yellow("  (heavy for a git repo)") : ""}`)
}

if (unused.length) {
  console.log()
  console.log(bold(`Not referenced yet (${unused.length}) — paste into GALLERY_PHOTOS in lib/gallery-config.ts:`))
  console.log()
  const startId = ids.length + 1
  unused.forEach((f, i) => {
    const name = titleCase(basename(f.file, extname(f.file)))
    console.log(
      `  { id: "${startId + i}", imageUrl: "${f.url}", alt: "${name}", title: "${name}", location: "", coords: [0, 0], takenAt: "2024-01-01T12:00:00Z" },`
    )
  })
  console.log()
  console.log(dim("  coords are [latitude, longitude] and put the photo on the globe."))
  console.log(dim("  Drop coords to keep a photo out of the globe. takenAt is UTC."))
}

console.log()
if (!problems && files.length && !unused.length) {
  console.log(green("  All referenced photos are present."))
} else if (!files.length) {
  console.log(dim("  public/photos is empty — the gallery is still on Unsplash placeholders."))
}
console.log()

process.exit(problems ? 1 : 0)
