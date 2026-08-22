"use client";

import StellarCardGallery from "@/components/ui/3d-image-gallery";
import { GALLERY_PHOTOS } from "@/lib/gallery-config";
import { useCreations } from "@/lib/creations";
import { useMemo } from "react";

export default function Home() {
  const creations = useCreations();

  // Strips the booth printed sit at the FRONT, so a photo you just made is the
  // first thing the sphere lays out rather than the twenty-first.
  const photos = useMemo(
    () => [...creations, ...GALLERY_PHOTOS],
    [creations],
  );

  return <StellarCardGallery photos={photos} />;
}
