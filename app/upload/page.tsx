import { Plus } from "lucide-react";

export default function UploadPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-10">
      {/* Panelled rather than bare text: the background is user-recolourable and can
          be light, which plain white type would disappear into. */}
      <div className="flex flex-col items-center rounded-2xl border border-white/15 bg-black/55 px-10 py-8 text-white backdrop-blur-md">
        <div className="flex h-20 w-20 items-center justify-center rounded-[23%] bg-gradient-to-b from-[#36ff9b] to-[#0b7a49]">
          <Plus className="h-10 w-10 text-black" strokeWidth={2.75} />
        </div>
        <h1 className="mt-6 text-2xl font-bold">Add a photo</h1>
        <p className="mt-2 max-w-md text-center text-sm opacity-60">
          Nothing here yet. Photos added here will feed the galaxy once storage is wired up.
        </p>
      </div>
    </main>
  );
}
