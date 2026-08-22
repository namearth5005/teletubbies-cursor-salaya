/**
 * Geometry shared by the DOM strip and the canvas exporter.
 *
 * These two renderers draw the same object twice — once in HTML, once on a
 * canvas — so every number they both depend on lives HERE and nowhere else.
 * Duplicating them is the classic way a "save" button quietly starts producing
 * a file that no longer matches what was on screen.
 */

/** Outer card, straight from the design. */
export const STRIP_W = 199;
export const STRIP_H = 656;

/** One photo well. */
export const SLOT_W = 140;
export const SLOT_H = 160;

/** Inner paper panel padding and the gap between wells. */
export const PANEL_PAD_X = 10;
export const PANEL_PAD_Y = 12;
export const SLOT_GAP = 12;

/** Polaroid: square-ish window, deep chin for the caption. */
export const POLA_W = 200;
export const POLA_H = 240;
export const POLA_PAD = 14;
export const POLA_CHIN = 56;

/** Export at 2× so the saved file survives a retina screen. */
export const EXPORT_SCALE = 2;

export type OutputFormat = "strip" | "polaroid";

export const FORMATS: { key: OutputFormat; label: string; hint: string }[] = [
  { key: "strip", label: "photobooth", hint: "three shots, one strip" },
  { key: "polaroid", label: "polaroid", hint: "three separate frames" },
];

export function isFormat(v: string | null | undefined): v is OutputFormat {
  return v === "strip" || v === "polaroid";
}
