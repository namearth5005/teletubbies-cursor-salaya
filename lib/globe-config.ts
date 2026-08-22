import { GALLERY_PHOTOS } from "./gallery-config"
import type { PolaroidMarker } from "@/components/ui/cobe-globe-polaroids"

/**
 * Where each photo was taken. Edit this list to move pins around the globe —
 * the photos themselves come from `gallery-config.ts`, so a photo added there
 * shows up here automatically once it has a place.
 */
const PLACES: { name: string; location: [number, number] }[] = [
  { name: "San Francisco", location: [37.78, -122.44] },
  { name: "New York", location: [40.71, -74.01] },
  { name: "Reykjavík", location: [64.15, -21.94] },
  { name: "London", location: [51.51, -0.13] },
  { name: "Paris", location: [48.86, 2.35] },
  { name: "Marrakesh", location: [31.63, -7.99] },
  { name: "Cape Town", location: [-33.92, 18.42] },
  { name: "Bangkok", location: [13.76, 100.5] },
  { name: "Tokyo", location: [35.68, 139.65] },
  { name: "Sydney", location: [-33.87, 151.21] },
  { name: "Queenstown", location: [-45.03, 168.66] },
  { name: "Rio de Janeiro", location: [-22.91, -43.17] },
]

/**
 * These render at 60px. Unsplash serves whatever width you ask for, so trim the
 * request rather than pulling a full-size photo for a thumbnail. Local paths
 * (`/photos/...`) have no width param and pass through untouched.
 */
function thumbnail(url: string): string {
  return url.includes("images.unsplash.com")
    ? url.replace(/([?&])w=\d+/, "$1w=240").replace(/([?&])h=\d+/, "$1h=240")
    : url
}

export const GLOBE_MARKERS: PolaroidMarker[] = PLACES.map((place, i) => {
  const photo = GALLERY_PHOTOS[i % GALLERY_PHOTOS.length]
  return {
    id: `spot-${i}`,
    location: place.location,
    image: thumbnail(photo.imageUrl),
    caption: place.name,
    // Alternating tilt so a cluster of pins does not look rubber-stamped.
    rotate: [-5, 4, -3, 6, -4, 3][i % 6],
  }
})
