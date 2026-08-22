import Link from "next/link";
import StellarCardGallery from "@/components/ui/3d-image-gallery";

export default function Home() {
  return (
    <>
      <StellarCardGallery />

      {/* The way into the booth. Sits above the canvas, which owns pointer
          events for orbiting — so this needs its own stacking context. */}
      <Link
        href="/booth"
        className="fixed bottom-8 left-1/2 z-30 -translate-x-1/2 rounded-full border-2 border-[#3d1313] bg-[#ff9c9c] px-8 py-4 text-[12px] font-black uppercase tracking-[.2em] text-[#3d1313] shadow-[5px_5px_0_#3d1313] transition-[transform,box-shadow] duration-150 hover:translate-x-[calc(-50%+2px)] hover:translate-y-[2px] hover:shadow-[3px_3px_0_#3d1313] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        open the photobooth
      </Link>
    </>
  );
}
