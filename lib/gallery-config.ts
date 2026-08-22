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
  { id: "1", imageUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=1400&q=85", alt: "Portrait in soft daylight", title: "Golden hour", location: "San Francisco, USA", coords: [37.78, -122.44], takenAt: "2024-05-18T18:42:00Z" },
  { id: "2", imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1400&q=85", alt: "Portrait against a plain wall", title: "Quiet morning", location: "New York, USA", coords: [40.71, -74.01], takenAt: "2024-02-03T08:15:00Z" },
  { id: "3", imageUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=1400&q=85", alt: "Smiling portrait outdoors", title: "That laugh", location: "Reykjavík, Iceland", coords: [64.15, -21.94], takenAt: "2023-09-27T14:05:00Z" },
  { id: "4", imageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1400&q=85", alt: "Portrait in warm light", title: "Late summer", location: "London, UK", coords: [51.51, -0.13], takenAt: "2024-08-11T17:20:00Z" },
  { id: "5", imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1400&q=85", alt: "Portrait looking to camera", title: "Held still", location: "Paris, France", coords: [48.86, 2.35], takenAt: "2023-11-14T11:48:00Z" },
  { id: "6", imageUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1400&q=85", alt: "Candid portrait", title: "Unposed", location: "Marrakesh, Morocco", coords: [31.63, -7.99], takenAt: "2024-03-22T16:33:00Z" },
  { id: "7", imageUrl: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=1400&q=85", alt: "Portrait in shadow", title: "Blue hour", location: "Cape Town, South Africa", coords: [-33.92, 18.42], takenAt: "2023-12-30T19:10:00Z" },
  { id: "8", imageUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=1400&q=85", alt: "Portrait with soft background", title: "Somewhere warm", location: "Bangkok, Thailand", coords: [13.76, 100.5], takenAt: "2024-01-09T13:25:00Z" },
  { id: "9", imageUrl: "https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?auto=format&fit=crop&w=1400&q=85", alt: "Studio portrait", title: "Straight on", location: "Tokyo, Japan", coords: [35.68, 139.65], takenAt: "2024-04-06T10:02:00Z" },
  { id: "10", imageUrl: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1400&q=85", alt: "Portrait outdoors", title: "Wind in it", location: "Sydney, Australia", coords: [-33.87, 151.21], takenAt: "2023-10-19T09:37:00Z" },
  { id: "11", imageUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1400&q=85", alt: "Thoughtful portrait", title: "Mid-thought", location: "Queenstown, New Zealand", coords: [-45.03, 168.66], takenAt: "2024-06-25T15:14:00Z" },
  { id: "12", imageUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1400&q=85", alt: "Black and white portrait", title: "No colour needed", location: "Rio de Janeiro, Brazil", coords: [-22.91, -43.17], takenAt: "2023-08-02T12:55:00Z" },
  { id: "13", imageUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=1400&q=85", alt: "Portrait at dusk", title: "Last light", location: "Lisbon, Portugal", coords: [38.72, -9.14], takenAt: "2024-07-30T20:05:00Z" },
  { id: "14", imageUrl: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1400&q=85", alt: "Portrait by a window", title: "Window seat", location: "Kyoto, Japan", coords: [35.01, 135.77], takenAt: "2023-04-12T07:48:00Z" },
  { id: "15", imageUrl: "https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&w=1400&q=85", alt: "Portrait in a doorway", title: "On the way out", location: "Mexico City, Mexico", coords: [19.43, -99.13], takenAt: "2024-09-08T18:12:00Z" },
  { id: "16", imageUrl: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=1400&q=85", alt: "Portrait with greenery", title: "Somewhere green", location: "Bali, Indonesia", coords: [-8.34, 115.09], takenAt: "2023-06-17T09:26:00Z" },
  { id: "17", imageUrl: "https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&w=1400&q=85", alt: "Portrait in the city", title: "City evening", location: "Berlin, Germany", coords: [52.52, 13.4], takenAt: "2024-10-02T21:40:00Z" },
  { id: "18", imageUrl: "https://images.unsplash.com/photo-1546525848-3ce03ca516f6?auto=format&fit=crop&w=1400&q=85", alt: "Relaxed portrait", title: "Off duty", location: "Chiang Mai, Thailand", coords: [18.79, 98.98], takenAt: "2024-11-21T16:08:00Z" },
  { id: "19", imageUrl: "https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&w=1400&q=85", alt: "Portrait against the sky", title: "Wide open", location: "Reykjanes, Iceland", coords: [63.88, -22.45], takenAt: "2023-07-05T13:31:00Z" },
  { id: "20", imageUrl: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=1400&q=85", alt: "Portrait in motion", title: "Halfway through", location: "Buenos Aires, Argentina", coords: [-34.6, -58.38], takenAt: "2024-12-14T11:19:00Z" },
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
