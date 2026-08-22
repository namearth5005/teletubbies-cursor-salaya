"use client";

import type { Personalization } from "@/lib/personalization";

export const NOTE_W = 384;
export const NOTE_H = 263;

/** The kraft note that lands beside the strip. */
export function NoteCard({ p }: { p: Personalization }) {
  return (
    <div
      style={{ width: NOTE_W, height: NOTE_H, background: "var(--pb-kraft)" }}
      className="flex flex-col rounded-[2px] border-[1.5px] border-[rgba(61,19,19,.32)] px-[34px] py-[30px] shadow-[10px_14px_0_rgba(61,19,19,.13)]"
    >
      <Label>to</Label>
      <div style={{ fontFamily: "var(--pb-script)", fontSize: 44 }} className="mt-[2px] leading-[.95] text-[color:var(--pb-ink)]">
        {p.to}
      </div>
      <div style={{ fontFamily: "var(--pb-script)", fontSize: 29 }} className="mt-3 leading-[1.25] text-[color:var(--pb-ink)]">
        {p.note}
      </div>
      <div className="mt-auto flex items-end justify-between">
        <div>
          <Label>from</Label>
          <div style={{ fontFamily: "var(--pb-script)", fontSize: 34 }} className="mt-[2px] leading-[.9] text-[color:var(--pb-ink)]">
            {p.from}
          </div>
        </div>
        <span style={{ font: "800 9px/1 var(--pb-mono)", letterSpacing: ".16em" }} className="text-[rgba(61,19,19,.5)]">
          {p.year}
        </span>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ font: "800 8px/1 var(--pb-mono)", letterSpacing: ".24em" }} className="uppercase text-[rgba(61,19,19,.5)]">
      {children}
    </span>
  );
}
