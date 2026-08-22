/**
 * Personalisation is carried entirely in the query string, so a finished card
 * is a shareable link and the app stays stateless — no database, no session.
 *
 *   /?to=Gena&from=Marisa&note=I%20wish%20you...&year=2024
 */

export type Personalization = {
  /** Recipient. Rendered in the intro name box and the note salutation. */
  to: string;
  /** Sender. Signs the note and appears in the strip caption. */
  from: string;
  /** Handwritten body of the note card. */
  note: string;
  /** Strip caption year. */
  year: string;
  /** Intro headline. */
  title: string;
};

export const DEFAULT_PERSONALIZATION: Personalization = {
  to: "gena",
  from: "Marisa",
  note: "I wish you peace, happiness, and less back pain",
  year: String(new Date().getFullYear()),
  // Typographic apostrophe, matching the Figma. A straight quote reads
  // noticeably cheaper at this size.
  title: "be my valentine’s ?",
};

/** Generous enough for a real message, short enough to stay in a URL. */
const LIMITS: Record<keyof Personalization, number> = {
  to: 24,
  from: 24,
  note: 160,
  year: 4,
  title: 40,
};

function take(
  params: URLSearchParams,
  key: keyof Personalization,
): string | undefined {
  const raw = params.get(key);
  if (raw === null) return undefined;

  // Collapse whitespace so a pasted multi-line note can't break the layout.
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return undefined;

  return cleaned.slice(0, LIMITS[key]);
}

export function readPersonalization(
  params: URLSearchParams | Record<string, string | string[] | undefined>,
): Personalization {
  const search =
    params instanceof URLSearchParams
      ? params
      : new URLSearchParams(
          Object.entries(params).flatMap(([k, v]) =>
            v === undefined
              ? []
              : Array.isArray(v)
                ? v.map((one) => [k, one] as [string, string])
                : [[k, v] as [string, string]],
          ),
        );

  return {
    to: take(search, "to") ?? DEFAULT_PERSONALIZATION.to,
    from: take(search, "from") ?? DEFAULT_PERSONALIZATION.from,
    note: take(search, "note") ?? DEFAULT_PERSONALIZATION.note,
    year: take(search, "year") ?? DEFAULT_PERSONALIZATION.year,
    title: take(search, "title") ?? DEFAULT_PERSONALIZATION.title,
  };
}

/** "Marisa &  Gena" — the double space is in the Figma, and it reads better. */
export function stripCaption(p: Personalization): string {
  return `${p.from} &  ${p.to}`;
}

/**
 * Build a shareable link to the booth, omitting anything left at its default.
 *
 * `frame` and `format` ride along so a received link reopens the booth looking
 * exactly the way the sender left it.
 */
export function buildShareUrl(
  origin: string,
  p: Personalization,
  opts: { frame?: string; format?: string } = {},
): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(
    DEFAULT_PERSONALIZATION,
  ) as (keyof Personalization)[]) {
    if (p[key] !== DEFAULT_PERSONALIZATION[key]) params.set(key, p[key]);
  }
  if (opts.frame && opts.frame !== "checker") params.set("frame", opts.frame);
  if (opts.format && opts.format !== "strip") params.set("format", opts.format);

  const qs = params.toString();
  return qs ? `${origin}/booth?${qs}` : `${origin}/booth`;
}
