/**
 * The four frame styles, transcribed verbatim from the Claude design.
 *
 * A frame wraps the WHOLE strip rather than each photo — that is the pattern
 * real photobooth apps use, and it means the decoration is one background on
 * one element instead of three that have to stay in step.
 *
 * Every value is a CSS gradient. No bitmaps, so a frame costs nothing to ship
 * and scales to any size without going soft.
 */

export type FrameKey = "classic" | "checker" | "graph" | "beads";

export type Frame = {
  label: string;
  /** Padding between the outer card edge and the inner paper panel. */
  stripPad: string;
  /** Background painted on the outer card. */
  deco: string;
  decoSize: string;
  /** The same treatment shrunk down for the picker chip. */
  miniDeco: string;
  miniPad: string;
  miniSize: string;
  /** Flat colours the canvas exporter draws with — CSS gradients don't port. */
  export: { kind: "none" } | { kind: "checker" | "graph" | "beads"; a: string; b: string; cell: number };
};

export const FRAMES: Record<FrameKey, Frame> = {
  classic: {
    label: "classic",
    stripPad: "11px",
    deco: "none",
    decoSize: "auto",
    miniDeco: "none",
    miniPad: "6px",
    miniSize: "auto",
    export: { kind: "none" },
  },
  checker: {
    label: "checker",
    stripPad: "10px",
    deco: "repeating-conic-gradient(#ffc7c9 0% 25%,#fff6ee 0% 50%)",
    decoSize: "10px 10px",
    miniDeco: "repeating-conic-gradient(#ffc7c9 0% 25%,#fff6ee 0% 50%)",
    miniPad: "6px",
    miniSize: "6px 6px",
    export: { kind: "checker", a: "#ffc7c9", b: "#fff6ee", cell: 5 },
  },
  graph: {
    label: "graph",
    stripPad: "10px",
    deco: "linear-gradient(rgba(240,112,112,.6) 1px,transparent 1px),linear-gradient(90deg,rgba(240,112,112,.6) 1px,transparent 1px)",
    decoSize: "10px 10px,10px 10px",
    miniDeco:
      "linear-gradient(rgba(240,112,112,.9) 1px,transparent 1px),linear-gradient(90deg,rgba(240,112,112,.9) 1px,transparent 1px)",
    miniPad: "7px",
    miniSize: "7px 7px,7px 7px",
    export: { kind: "graph", a: "rgba(240,112,112,.6)", b: "#fff6ee", cell: 10 },
  },
  beads: {
    label: "beads",
    stripPad: "12px",
    deco: "radial-gradient(circle 4px,#ff9c9c 96%,transparent 100%)",
    decoSize: "14px 14px",
    miniDeco: "radial-gradient(circle 2.5px,#ff9c9c 96%,transparent 100%)",
    miniPad: "6px",
    miniSize: "9px 9px",
    export: { kind: "beads", a: "#ff9c9c", b: "#fff6ee", cell: 14 },
  },
};

export const FRAME_KEYS = Object.keys(FRAMES) as FrameKey[];

export function isFrameKey(v: string | null | undefined): v is FrameKey {
  return typeof v === "string" && v in FRAMES;
}
