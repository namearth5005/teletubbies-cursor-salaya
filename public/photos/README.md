# Photos

Drop the real photos in this folder. Anything here is served by Vercel at
`/photos/<filename>` with no backend, no env vars and no upload flow.

## Swapping the placeholders out

1. **Resize first.** The gallery shows each photo at about 520px square, at up to
   2x pixel density — so ~1400px on the long edge is plenty. A folder of
   untouched phone photos is ~100 MB and will sit in git history forever.

   ```bash
   # macOS
   sips -Z 1400 *.jpg

   # ImageMagick, anywhere
   magick mogrify -resize 1400x1400\> -quality 82 *.jpg
   ```

2. **Use plain filenames.** Lowercase, no spaces — `bangkok-rooftop.jpg`, not
   `IMG_0421 (1).JPG`. The filename becomes the default title.

3. **Run the checker:**

   ```bash
   npm run photos
   ```

   It prints a ready-to-paste config entry for every photo here that the gallery
   does not know about yet, and flags anything referenced but missing.

4. **Paste those entries into `GALLERY_PHOTOS`** in `lib/gallery-config.ts`,
   replacing the Unsplash placeholders, then fill in the words:

   ```ts
   {
     id: "1",
     imageUrl: "/photos/bangkok-rooftop.jpg",
     alt: "On the roof, the evening it rained",
     title: "The evening it rained",
     location: "Bangkok, Thailand",
     coords: [13.76, 100.5],        // [lat, lon] — this pins it on the globe
     takenAt: "2024-01-09T13:25:00Z" // UTC
   }
   ```

   `coords` is optional. A photo without it stays in the galaxy but does not
   appear on the globe.

5. `npm run photos` again — it should report all referenced photos present.

## A word on privacy

Whatever is in this folder is published with the site, and committed to the
repo. **Check the repo is private before adding personal photos.** A private
Vercel deployment also needs Deployment Protection turned on, otherwise the URL
is public even if the repo is not.
