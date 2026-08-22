import { BoothFlow } from "@/components/booth/BoothFlow";
import { isFrameKey } from "@/lib/booth/frames";
import { readPersonalization } from "@/lib/personalization";

export const metadata = {
  title: "Vintage Photobooth",
  description: "Three photos, one strip, and a note beside it.",
};

/**
 * Personalisation is read on the SERVER so the first paint already carries the
 * right names — a received link never flashes the defaults before correcting
 * itself.
 */
export default async function BoothPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const frameParam = Array.isArray(sp.frame) ? sp.frame[0] : sp.frame;

  return (
    <BoothFlow
      personalization={readPersonalization(sp)}
      initialFrame={isFrameKey(frameParam) ? frameParam : "checker"}
    />
  );
}
