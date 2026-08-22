import { GlobePolaroids } from "@/components/ui/cobe-globe-polaroids";
import { GLOBE_MARKERS } from "@/lib/globe-config";

export default function GlobePage() {
  return (
    <main className="flex min-h-screen items-center justify-center overflow-hidden px-8 pb-28">
      <div className="w-full max-w-2xl">
        {/* A slow drift — fast enough to feel alive, slow enough to read the captions. */}
        <GlobePolaroids markers={GLOBE_MARKERS} speed={0.0007} />
      </div>
    </main>
  );
}
