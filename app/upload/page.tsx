import { Plus } from "lucide-react";

export default function UploadPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black px-10 text-white">
      <div className="flex h-20 w-20 items-center justify-center rounded-[23%] bg-gradient-to-b from-[#4fd6e3] to-[#0e7c88]">
        <Plus className="h-10 w-10" strokeWidth={2.5} />
      </div>
      <h1 className="mt-6 text-2xl font-bold">Add a photo</h1>
      <p className="mt-2 max-w-md text-center text-sm opacity-60">
        Nothing here yet. Photos added here will feed the galaxy once storage is wired up.
      </p>
    </main>
  );
}
