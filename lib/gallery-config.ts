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
}

/** Headline shown in the top-left of the homepage. */
export const GALLERY_TITLE = "Every version of you"

/** One line under the headline. Keep it short — it sits over the stars. */
export const GALLERY_SUBTITLE = "Drag to look around · Scroll to zoom · Click a photo to open it"

/**
 * Placeholder photos (Unsplash). Swap `imageUrl` for the real ones —
 * either remote URLs, or drop files in `public/photos/` and use "/photos/name.jpg".
 * The gallery lays these out on a sphere, so any count from ~6 to ~40 looks good.
 */
export const GALLERY_PHOTOS: GalleryPhoto[] = [
  { id: "1", imageUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&q=80", alt: "Portrait in soft daylight", title: "Golden hour" },
  { id: "2", imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80", alt: "Portrait against a plain wall", title: "Quiet morning" },
  { id: "3", imageUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=600&q=80", alt: "Smiling portrait outdoors", title: "That laugh" },
  { id: "4", imageUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80", alt: "Portrait in warm light", title: "Late summer" },
  { id: "5", imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80", alt: "Portrait looking to camera", title: "Held still" },
  { id: "6", imageUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80", alt: "Candid portrait", title: "Unposed" },
  { id: "7", imageUrl: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=600&q=80", alt: "Portrait in shadow", title: "Blue hour" },
  { id: "8", imageUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80", alt: "Portrait with soft background", title: "Somewhere warm" },
  { id: "9", imageUrl: "https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?auto=format&fit=crop&w=600&q=80", alt: "Studio portrait", title: "Straight on" },
  { id: "10", imageUrl: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=600&q=80", alt: "Portrait outdoors", title: "Wind in it" },
  { id: "11", imageUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80", alt: "Thoughtful portrait", title: "Mid-thought" },
  { id: "12", imageUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80", alt: "Black and white portrait", title: "No colour needed" },
  { id: "13", imageUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=600&q=80", alt: "Portrait at dusk", title: "Last light" },
  { id: "14", imageUrl: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=600&q=80", alt: "Portrait by a window", title: "Window seat" },
  { id: "15", imageUrl: "https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&w=600&q=80", alt: "Portrait in a doorway", title: "On the way out" },
  { id: "16", imageUrl: "https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=600&q=80", alt: "Portrait with greenery", title: "Somewhere green" },
  { id: "17", imageUrl: "https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&w=600&q=80", alt: "Portrait in the city", title: "City evening" },
  { id: "18", imageUrl: "https://images.unsplash.com/photo-1546525848-3ce03ca516f6?auto=format&fit=crop&w=600&q=80", alt: "Relaxed portrait", title: "Off duty" },
  { id: "19", imageUrl: "https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&w=600&q=80", alt: "Portrait against the sky", title: "Wide open" },
  { id: "20", imageUrl: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=600&q=80", alt: "Portrait in motion", title: "Halfway through" },
]
