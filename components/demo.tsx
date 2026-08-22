import StellarCardGallery from "@/components/ui/3d-image-gallery";

/**
 * Reference usage from the component source. The real homepage is `app/page.tsx`.
 *
 * The gallery also takes overrides, which is how the upload feature will feed it later:
 *   <StellarCardGallery photos={uploadedPhotos} title="..." subtitle="..." />
 */
export default function DemoOne() {
  return <StellarCardGallery />;
}
