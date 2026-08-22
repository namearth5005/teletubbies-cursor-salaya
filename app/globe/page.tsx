import { GlobePolaroids } from "@/components/ui/cobe-globe-polaroids";
import { GLOBE_MARKERS } from "@/lib/globe-config";

export default function GlobePage() {
  return (
    <main className="flex min-h-screen items-center justify-center overflow-hidden bg-black px-8 pb-28">
      <div className="w-full max-w-2xl">
        <GlobePolaroids markers={GLOBE_MARKERS} />
      </div>
    </main>
  );
}
