import { GALLERY_PHOTOS } from "./gallery-config"
import type { PolaroidMarker } from "@/components/ui/cobe-globe-polaroids"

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

/**
 * Pins come straight from the photos — give a photo `coords` in gallery-config
 * and it appears on the globe. There is no separate list to keep in sync.
 */
export const GLOBE_MARKERS: PolaroidMarker[] = GALLERY_PHOTOS.filter((p) => p.coords).map(
  (photo, i) => ({
    id: `spot-${photo.id}`,
    photoId: photo.id,
    location: photo.coords as [number, number],
    image: thumbnail(photo.imageUrl),
    caption: photo.location?.split(",")[0] ?? photo.title,
    // Alternating tilt so a cluster of pins does not look rubber-stamped.
    rotate: [-5, 4, -3, 6, -4, 3][i % 6],
  })
)
