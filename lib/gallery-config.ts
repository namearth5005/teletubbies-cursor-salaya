/**
 * ─────────────────────────────────────────────────────────────
 *  EDIT THIS FILE — everything the gallery says and shows.
 *  Nobody needs to touch the 3D code to change copy or photos.
 * ─────────────────────────────────────────────────────────────
 */

export type GalleryPhoto = {
  id: string
  imageUrl: string
  alt: string
  title: string
  /** Shown on the back of the polaroid. */
  location?: string
  /** [latitude, longitude]. A photo with coords gets a pin on the globe page. */
  coords?: [number, number]
  /** ISO 8601, UTC. Formatted for display by `formatTakenAt` below. */
  takenAt?: string
  /**
   * Width / height of the image. Defaults to 1 — a square polaroid.
   *
   * A photobooth strip is roughly 0.3, and cropping it square would throw away
   * two of its three frames. Cards keep a constant photo HEIGHT and take their
   * width from this, so every card in the sphere stays the same height however
   * differently shaped its picture is.
   */
  aspect?: number
}

/**
 * Page title, and the heading on the no-WebGL fallback.
 * The 3D view itself carries no overlay text.
 */
export const GALLERY_TITLE = "Every version of you"

/**
 * Placeholder photos (Unsplash). Swap `imageUrl` for the real ones —
 * either remote URLs, or drop files in `public/photos/` and use "/photos/name.jpg".
 * The gallery lays these out on a sphere, so any count from ~6 to ~40 looks good.
 */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  { id: "1", imageUrl: "/photos/photo-01.png", alt: "Golden hour", title: "Golden hour", location: "Los Angeles, USA", coords: [34.05, -118.24], takenAt: "2024-01-01T00:00:00Z" },
  { id: "2", imageUrl: "/photos/photo-02.png", alt: "Quiet morning", title: "Quiet morning", location: "New York, USA", coords: [40.71, -74.01], takenAt: "2023-04-08T05:11:00Z" },
  { id: "3", imageUrl: "/photos/photo-03.png", alt: "That laugh", title: "That laugh", location: "Paris, France", coords: [48.86, 2.35], takenAt: "2024-11-23T14:26:00Z" },
  { id: "4", imageUrl: "/photos/photo-04.png", alt: "Late summer", title: "Late summer", location: "London, UK", coords: [51.51, -0.13], takenAt: "2023-10-22T15:33:00Z" },
  { id: "5", imageUrl: "/photos/photo-05.png", alt: "Held still", title: "Held still", location: "Milan, Italy", coords: [45.46, 9.19], takenAt: "2024-09-18T05:52:00Z" },
  { id: "6", imageUrl: "/photos/photo-06.png", alt: "Unposed", title: "Unposed", location: "Tokyo, Japan", coords: [35.68, 139.65], takenAt: "2023-04-09T02:55:00Z" },
  { id: "7", imageUrl: "/photos/photo-07.png", alt: "Blue hour", title: "Blue hour", location: "Miami, USA", coords: [25.76, -80.19], takenAt: "2024-07-13T19:18:00Z" },
  { id: "8", imageUrl: "/photos/photo-08.png", alt: "Somewhere warm", title: "Somewhere warm", location: "Las Vegas, USA", coords: [36.17, -115.14], takenAt: "2023-10-23T12:17:00Z" },
  { id: "9", imageUrl: "/photos/photo-09.png", alt: "Straight on", title: "Straight on", location: "Houston, USA", coords: [29.76, -95.37], takenAt: "2024-05-08T10:44:00Z" },
  { id: "10", imageUrl: "/photos/photo-10.png", alt: "Wind in it", title: "Wind in it", location: "Chicago, USA", coords: [41.88, -87.63], takenAt: "2023-04-10T22:39:00Z" },
  { id: "11", imageUrl: "/photos/photo-11.png", alt: "Mid-thought", title: "Mid-thought", location: "Cannes, France", coords: [43.55, 7.02], takenAt: "2024-03-03T01:10:00Z" },
  { id: "12", imageUrl: "/photos/photo-12.png", alt: "No colour needed", title: "No colour needed", location: "Venice, Italy", coords: [45.44, 12.32], takenAt: "2023-10-24T09:01:00Z" },
  { id: "13", imageUrl: "/photos/photo-13.png", alt: "Last light", title: "Last light", location: "Dubai, UAE", coords: [25.2, 55.27], takenAt: "2024-01-25T15:36:00Z" },
  { id: "14", imageUrl: "/photos/photo-14.png", alt: "Window seat", title: "Window seat", location: "Seoul, South Korea", coords: [37.57, 126.98], takenAt: "2023-04-11T19:23:00Z" },
  { id: "15", imageUrl: "/photos/photo-15.png", alt: "On the way out", title: "On the way out", location: "Sydney, Australia", coords: [-33.87, 151.21], takenAt: "2024-11-20T06:02:00Z" },
  { id: "16", imageUrl: "/photos/photo-16.png", alt: "Somewhere green", title: "Somewhere green", location: "Rio de Janeiro, Brazil", coords: [-22.91, -43.17], takenAt: "2023-10-25T06:45:00Z" },
  { id: "17", imageUrl: "/photos/photo-17.png", alt: "City evening", title: "City evening", location: "Cape Town, South Africa", coords: [-33.92, 18.42], takenAt: "2024-09-15T20:28:00Z" },
  { id: "18", imageUrl: "/photos/photo-18.png", alt: "Off duty", title: "Off duty", location: "Bangkok, Thailand", coords: [13.76, 100.5], takenAt: "2023-04-12T16:07:00Z" },
  { id: "19", imageUrl: "/photos/photo-19.png", alt: "Wide open", title: "Wide open", location: "Berlin, Germany", coords: [52.52, 13.4], takenAt: "2024-07-10T11:54:00Z" },
  { id: "20", imageUrl: "/photos/photo-20.png", alt: "Halfway through", title: "Halfway through", location: "Toronto, Canada", coords: [43.65, -79.38], takenAt: "2023-10-26T03:29:00Z" },
  { id: "21", imageUrl: "/photos/photo-21.png", alt: "Front row", title: "Front row", location: "Mexico City, Mexico", coords: [19.43, -99.13], takenAt: "2024-05-05T02:20:00Z" },
  { id: "22", imageUrl: "/photos/photo-22.png", alt: "Long weekend", title: "Long weekend", location: "Lisbon, Portugal", coords: [38.72, -9.14], takenAt: "2023-04-13T13:51:00Z" },
  { id: "23", imageUrl: "/photos/photo-23.png", alt: "First snow", title: "First snow", location: "Reykjavik, Iceland", coords: [64.15, -21.94], takenAt: "2024-03-27T16:46:00Z" },
  { id: "24", imageUrl: "/photos/photo-24.png", alt: "The long way home", title: "The long way home", location: "Queenstown, New Zealand", coords: [-45.03, 168.66], takenAt: "2023-10-27T00:13:00Z" },
]

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

/**
 * Formatted from UTC parts rather than toLocaleString, so the server and the
 * browser always produce the same string — a locale or timezone difference here
 * would be a hydration mismatch.
 */
export function formatTakenAt(iso: string): { date: string; time: string } {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return { date: "", time: "" }
  const hh = String(d.getUTCHours()).padStart(2, "0")
  const mm = String(d.getUTCMinutes()).padStart(2, "0")
  return {
    date: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
    time: `${hh}:${mm}`,
  }
}
