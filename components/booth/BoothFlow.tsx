"use client";

import { useEffect, useRef, useState } from "react";
import { PHOTO_FILTER, PhotoStrip, Scaled } from "./PhotoStrip";
import { useBoothMachine } from "./useBoothMachine";
import { CameraView, useCamera } from "./useCamera";
import { useSpin } from "./useSpin";
import { STRIP_H, STRIP_W } from "@/lib/booth/constants";
import { FRAMES, FRAME_KEYS, type FrameKey } from "@/lib/booth/frames";
import { buildShareUrl, type Personalization } from "@/lib/personalization";
import { compositeStrip, downloadBlob } from "@/lib/booth/composite";
import { addCreation, toThumbnailDataUrl } from "@/lib/creations";
import Link from "next/link";

const MONO = "800 9px/1 var(--pb-mono)";

export function BoothFlow({
  personalization: p,
  initialFrame,
}: {
  personalization: Personalization;
  initialFrame: FrameKey;
}) {
  const camera = useCamera();
  const m = useBoothMachine({ capture: camera.capture });
  const [frame, setFrame] = useState<FrameKey>(initialFrame);

  // Which way the last run was shot, so the countdown knows whether to show the
  // live feed or the photo that was loaded for that beat.
  const [live, setLive] = useState(false);

  const run = (isLive: boolean) => {
    setLive(isLive);
    // Only a live shot needs counting in; chosen photos go straight to print.
    if (isLive) m.shoot(true);
    else m.printNow();
  };

  // The camera is only needed while choosing and shooting; release it as soon
  // as the strip is printing so the hardware light goes out.
  useEffect(() => {
    if (m.stage === "printing" || m.stage === "reveal" || m.stage === "intro") {
      camera.stop();
    }
    // `camera.stop` is stable; re-running on stage alone is the intent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.stage]);

  return (
    <div
      className="relative min-h-dvh w-full overflow-x-hidden"
      style={{
        // The shader in the root layout IS the page background. Painting an
        // opaque colour here would hide the palette the visitor chose.
        background: "transparent",
        fontFamily: "var(--pb-rounded)",
        color: "var(--pb-ink)",
      }}
    >
      {m.stage === "intro" && <Intro p={p} frame={frame} onStart={m.toPick} />}
      {m.stage === "pick" && (
        <Pick m={m} p={p} frame={frame} setFrame={setFrame} camera={camera} onRun={run} />
      )}
      {m.stage === "count" && <Count m={m} camera={camera} live={live} />}
      {m.stage === "black" && <div className="fixed inset-0 bg-black" />}
      {m.stage === "printing" && <Printing m={m} p={p} frame={frame} />}
      {m.stage === "reveal" && <Reveal m={m} p={p} frame={frame} />}
    </div>
  );
}

/* ---------------------------------------------------------------- shared -- */

function Grid() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        backgroundImage:
          "linear-gradient(rgba(240,112,112,.13) 1px,transparent 1px),linear-gradient(90deg,rgba(240,112,112,.13) 1px,transparent 1px)",
        backgroundSize: "30px 30px",
      }}
    />
  );
}

function Pill({
  children,
  onClick,
  variant = "primary",
  tone = "ink",
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost";
  /** Ghost pills sit on two different grounds: the cream panel, and the dark
      room. One outline colour cannot serve both. */
  tone?: "ink" | "light";
  disabled?: boolean;
}) {
  const primary = variant === "primary";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex cursor-pointer items-center gap-3 rounded-full px-8 py-4 text-[12px] font-black uppercase tracking-[.2em] transition-[transform,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--pb-ink)] disabled:cursor-not-allowed disabled:opacity-45 ${
        primary
          ? "border-2 border-[color:var(--pb-ink)] bg-[color:var(--pb-pink)] text-[color:var(--pb-ink)] shadow-[5px_5px_0_var(--pb-ink)] enabled:hover:translate-x-[2px] enabled:hover:translate-y-[2px] enabled:hover:shadow-[3px_3px_0_var(--pb-ink)]"
          : tone === "light"
            ? "border-2 border-[rgba(246,233,230,.28)] text-[color:var(--pb-on-ground-dim)] hover:border-[color:var(--pb-pink)] hover:text-[color:var(--pb-on-ground)]"
            : "border-2 border-[rgba(61,19,19,.2)] text-[rgba(61,19,19,.6)] hover:border-[color:var(--pb-ink)] hover:text-[color:var(--pb-ink)]"
      }`}
    >
      {primary && (
        <span className="h-[9px] w-[9px] rounded-full bg-[color:var(--pb-cream)] shadow-[0_0_0_1.5px_var(--pb-ink)]" />
      )}
      {children}
    </button>
  );
}

function Outlined({
  children,
  className = "",
  size = "hero",
}: {
  children: React.ReactNode;
  className?: string;
  size?: "hero" | "section";
}) {
  return (
    <h1
      className={`font-black uppercase leading-[.94] tracking-[-.02em] text-[color:var(--pb-cream)] ${className}`}
      style={{ textShadow: size === "hero" ? "var(--pb-outline)" : "var(--pb-outline-sm)" }}
    >
      {children}
    </h1>
  );
}

/* ----------------------------------------------------------------- intro -- */

function Intro({ p, frame, onStart }: { p: Personalization; frame: FrameKey; onStart: () => void }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-20 sm:px-14">
      <Grid />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse 66% 54% at 52% 46%,rgba(255,246,238,.9),rgba(255,246,238,0) 72%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-6 border-b-[1.5px] border-[color:var(--pb-ink)]"
        style={{ background: "repeating-conic-gradient(var(--pb-cream) 0% 25%,var(--pb-tray) 0% 50%) 0 0/24px 24px" }}
      />

      <div className="relative flex w-full max-w-[1120px] flex-wrap items-center justify-center gap-14">
        <div className="flex max-w-[540px] flex-1 basis-[400px] flex-col items-start">
          <div className="flex -rotate-2 items-center gap-[9px] rounded-full border-[1.5px] border-[color:var(--pb-ink)] bg-[color:var(--pb-cream)] px-4 py-2 shadow-[3px_3px_0_var(--pb-hair)]">
            <span className="h-[7px] w-[7px] rounded-full bg-[color:var(--pb-marker)] shadow-[0_0_6px_var(--pb-marker)] [animation:pb-blink_1.15s_steps(1,end)_infinite]" />
            <span style={{ font: "800 9px/1 var(--pb-mono)", letterSpacing: ".24em" }} className="uppercase">
              vintage photobooth · no. 04
            </span>
          </div>

          <Outlined className="mt-6 text-[clamp(46px,5.4vw,78px)]">
            three photos.
            <br />
            one strip.
          </Outlined>

          <div
            className="mt-[18px] -rotate-[2.5deg] leading-[.85] text-[color:var(--pb-pink)]"
            style={{ fontFamily: "var(--pb-script)", fontSize: 72, textShadow: "var(--pb-glow)" }}
          >
            {p.title}
          </div>

          <p className="mt-7 max-w-[398px] text-[15px] leading-[1.7] text-[rgba(61,19,19,.76)]">
            Load three photos, hit the shutter, and the booth prints a strip with your note beside
            it. What comes out is a link you can send.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <NameChip label="to" value={p.to} />
            <NameChip label="from" value={p.from} />
          </div>

          <div className="mt-10">
            <Pill onClick={onStart}>start the booth</Pill>
          </div>
        </div>

        {/* Two strips bobbing out of phase, so the pair never reads as one rigid block. */}
        <div className="relative hidden h-[604px] w-[372px] shrink-0 lg:block">
          <div className="absolute left-0 top-[92px] [animation:pb-bob-a_8s_ease-in-out_infinite]">
            <div className="-rotate-[9deg]">
              <Scaled w={STRIP_W} h={STRIP_H} scale={0.658}>
                <PhotoStrip photos={[null, null, null]} personalization={p} frame="classic" />
              </Scaled>
            </div>
          </div>
          <div className="absolute left-[161px] top-[22px] [animation:pb-bob-b_8s_ease-in-out_.9s_infinite]">
            <div className="rotate-[5.5deg]">
              <Scaled w={STRIP_W} h={STRIP_H} scale={0.78}>
                <PhotoStrip photos={[null, null, null]} personalization={p} frame={frame} />
              </Scaled>
            </div>
          </div>
          <div className="absolute -left-5 bottom-0 w-[248px] -rotate-[9deg] rounded-[2px] border-[1.5px] border-[rgba(61,19,19,.3)] bg-[color:var(--pb-kraft)] px-[18px] py-[15px] shadow-[7px_9px_0_rgba(61,19,19,.13)]">
            <div style={{ font: "800 7px/1 var(--pb-mono)", letterSpacing: ".24em" }} className="uppercase text-[rgba(61,19,19,.48)]">
              note
            </div>
            <div style={{ fontFamily: "var(--pb-script)", fontSize: 24 }} className="mt-1 leading-[1.18]">
              {p.note}
            </div>
          </div>
        </div>
      </div>

      <Marquee />
    </div>
  );
}

function NameChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border-[1.5px] border-[color:var(--pb-namebox)] bg-[color:var(--pb-cream)] px-4 py-2 shadow-[3px_3px_0_rgba(240,112,112,.32)]">
      <span style={{ font: "800 9px/1 var(--pb-mono)", letterSpacing: ".22em" }} className="uppercase text-[color:var(--pb-namebox)]">
        {label}
      </span>
      <span style={{ fontFamily: "var(--pb-script)", fontSize: 33 }} className="leading-[.8]">
        {value}
      </span>
    </div>
  );
}

function Marquee() {
  const row = (
    <div
      className="flex flex-[0_0_50%] gap-8 whitespace-nowrap px-4 py-2 uppercase"
      style={{ font: MONO, letterSpacing: ".28em" }}
    >
      {Array.from({ length: 2 }).flatMap((_, r) =>
        ["three shots", "one strip", "a note on the side", "prints to a link"].map((t) => (
          <span key={`${r}-${t}`}>
            {t} <span aria-hidden>·</span>
          </span>
        )),
      )}
    </div>
  );
  return (
    <div aria-hidden className="absolute inset-x-0 bottom-0 overflow-hidden border-t-[1.5px] border-[color:var(--pb-ink)] bg-[color:var(--pb-pink)]">
      <div className="flex w-[200%] [animation:pb-marquee_26s_linear_infinite]">
        {row}
        {row}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ pick -- */

function Pick({
  m,
  p,
  frame,
  setFrame,
  camera,
  onRun,
}: {
  m: ReturnType<typeof useBoothMachine>;
  p: Personalization;
  frame: FrameKey;
  setFrame: (f: FrameKey) => void;
  camera: ReturnType<typeof useCamera>;
  onRun: (live: boolean) => void;
}) {
  const liveReady = camera.status === "live";

  return (
    <div className="relative flex min-h-dvh items-center justify-center px-6 py-16 pb-32">
      <Grid />
      <div className="relative w-full max-w-[1010px] overflow-hidden rounded-2xl border-2 border-[color:var(--pb-ink)] bg-[color:var(--pb-cream)] shadow-[9px_10px_0_rgba(61,19,19,.16)]">
        <div className="flex items-center justify-between gap-4 border-b-2 border-[color:var(--pb-ink)] bg-[color:var(--pb-pink)] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-[color:var(--pb-ink)]" />
            <span style={{ font: "900 10px/1 var(--pb-mono)", letterSpacing: ".28em" }} className="uppercase">
              booth no. 04 — {liveReady ? "camera live" : "load film"}
            </span>
          </div>
          <span style={{ font: "900 10px/1 var(--pb-mono)", letterSpacing: ".22em" }} className="uppercase text-[rgba(61,19,19,.65)]">
            step 1 / 2
          </span>
        </div>

        <div className="flex flex-wrap">
          <div className="flex min-w-0 flex-1 basis-[420px] flex-col gap-7 p-8">
            <div>
              <Outlined size="section" className="text-[38px] leading-none">
                {liveReady ? "sit up straight" : "three photos"}
              </Outlined>
              <p className="mt-3 max-w-[430px] text-[14px] leading-[1.6] text-[rgba(61,19,19,.7)]">
                {liveReady
                  ? "The booth takes three shots on the countdown, one per beat. Look at the lens."
                  : "Use the camera, or tap a slot to load an image. They print top to bottom in this order."}
              </p>
            </div>

            <CameraPanel camera={camera} />

            {!liveReady && (
              <label className="inline-flex w-fit cursor-pointer items-center gap-2 text-[13px] text-[rgba(61,19,19,.7)] underline underline-offset-4 hover:text-[color:var(--pb-ink)] focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[color:var(--pb-ink)]">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (files.length) void m.addFiles(files);
                    e.target.value = "";
                  }}
                />
                choose all three at once
              </label>
            )}

            {!liveReady && (
              <div className="flex flex-wrap gap-5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span style={{ font: "900 9px/1 var(--pb-mono)", letterSpacing: ".2em" }} className="text-[rgba(61,19,19,.45)]">
                        0{i + 1}
                      </span>
                      <span
                        className="h-[6px] w-[6px] rounded-full"
                        style={{ background: m.photos[i] ? "var(--pb-marker)" : "rgba(61,19,19,.18)" }}
                      />
                    </div>
                    {/*
                      A label wrapping the input, not a button calling .click()
                      on a ref. The native pairing opens the picker with no
                      JavaScript in the path — nothing to be null, nothing to
                      mis-fire — and it stays keyboard reachable because the
                      input itself is still focusable.
                    */}
                    <label
                      className="relative flex h-[160px] w-[140px] cursor-pointer items-center justify-center overflow-hidden border-2 border-[color:var(--pb-ink)] bg-[color:var(--pb-paper)] shadow-[5px_5px_0_rgba(61,19,19,.14)] transition-[transform,box-shadow] duration-150 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[8px_8px_0_var(--pb-pink)] focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[color:var(--pb-ink)]"
                    >
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        aria-label={m.photos[i] ? `Replace shot ${i + 1}` : `Choose shot ${i + 1}`}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void m.setFileAt(i, f);
                          // Reset so re-picking the same file still fires change.
                          e.target.value = "";
                        }}
                      />
                      {m.photos[i] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.photos[i] as string} alt="" className="block h-full w-full object-cover" style={{ filter: PHOTO_FILTER }} />
                      ) : (
                        <span className="absolute inset-0 flex flex-col items-center justify-center gap-[9px]" style={{ background: "var(--pb-film)" }}>
                          <span className="h-[6px] w-[6px] rounded-full bg-[color:var(--pb-marker)] shadow-[0_0_6px_var(--pb-marker)]" />
                          <span style={{ font: "800 8px/1 var(--pb-mono)", letterSpacing: ".2em" }} className="uppercase text-[rgba(61,19,19,.42)]">
                            add photo
                          </span>
                        </span>
                      )}
                    </label>
                  </div>
                ))}
              </div>
            )}

            {m.error && (
              <p role="alert" className="text-[13px] text-[color:var(--pb-namebox)]">
                {m.error}
              </p>
            )}

            <div className="h-px bg-[rgba(61,19,19,.14)]" />

            <div className="flex flex-col gap-3">
              <span style={{ font: "900 9px/1 var(--pb-mono)", letterSpacing: ".26em" }} className="uppercase text-[rgba(61,19,19,.5)]">
                frame
              </span>
              <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Frame style">
                {FRAME_KEYS.map((k) => {
                  const on = k === frame;
                  const f = FRAMES[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setFrame(k)}
                      className="flex cursor-pointer flex-col items-center gap-2 rounded-[10px] px-3 py-3 transition-transform duration-150 hover:-translate-y-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--pb-ink)]"
                      style={{
                        background: on ? "var(--pb-bg)" : "transparent",
                        border: on ? "2px solid var(--pb-ink)" : "2px solid rgba(61,19,19,.14)",
                        boxShadow: on ? "4px 4px 0 var(--pb-pink)" : "none",
                      }}
                    >
                      <span
                        className="block h-[126px] w-[54px] rounded-[2px] border-[1.5px] border-[color:var(--pb-ink)] bg-[color:var(--pb-cream)]"
                        style={{ padding: f.miniPad, backgroundImage: f.miniDeco, backgroundSize: f.miniSize }}
                      >
                        <span className="flex h-full w-full flex-col items-center justify-center gap-[3px] bg-[color:var(--pb-paper)] p-1">
                          {[0, 1, 2].map((n) => (
                            <span key={n} className="block h-[34px] w-full" style={{ background: "var(--pb-film)" }} />
                          ))}
                        </span>
                      </span>
                      <span style={{ font: "900 8px/1 var(--pb-mono)", letterSpacing: ".16em", color: on ? "var(--pb-ink)" : "rgba(61,19,19,.45)" }} className="uppercase">
                        {f.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Pill onClick={() => onRun(liveReady)} disabled={!liveReady && !m.hasAll}>
                {liveReady ? "take the photos" : "print the strip"}
              </Pill>
              <Pill variant="ghost" onClick={m.toIntro}>
                back
              </Pill>
              <span style={{ font: MONO, letterSpacing: ".2em" }} className="uppercase text-[color:var(--pb-hair)]" aria-live="polite">
                {liveReady ? "camera ready" : `${m.filled} of 3 loaded`}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 basis-[296px] flex-col items-center gap-4 border-l-2 border-[color:var(--pb-ink)] bg-[color:var(--pb-bg)] px-6 py-8">
            <div className="flex w-full items-center justify-between">
              <span style={{ font: MONO, letterSpacing: ".24em" }} className="uppercase text-[rgba(61,19,19,.55)]">
                preview
              </span>
              <span style={{ font: MONO, letterSpacing: ".16em" }} className="uppercase text-[color:var(--pb-hair)]">
                {FRAMES[frame].label}
              </span>
            </div>
            <Scaled w={STRIP_W} h={STRIP_H} scale={0.6545}>
              <PhotoStrip photos={m.photos} personalization={p} frame={frame} />
            </Scaled>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Camera control, with the self-view once permission is granted. */
function CameraPanel({ camera }: { camera: ReturnType<typeof useCamera> }) {
  const { status, start, stop } = camera;

  if (status === "live") {
    return (
      <div className="flex items-center gap-4">
        <div className="relative h-[160px] w-[160px] shrink-0 overflow-hidden border-2 border-[color:var(--pb-ink)] bg-black shadow-[5px_5px_0_var(--pb-pink)]">
          <CameraView camera={camera} className="h-full w-full object-cover" />
          <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-[rgba(0,0,0,.55)] px-2 py-1">
            <span className="h-[5px] w-[5px] rounded-full bg-[color:var(--pb-marker)] [animation:pb-blink_1.15s_steps(1,end)_infinite]" />
            <span style={{ font: "800 7px/1 var(--pb-mono)", letterSpacing: ".2em" }} className="uppercase text-white">
              live
            </span>
          </span>
        </div>
        <button type="button" onClick={stop} className="cursor-pointer text-[12px] uppercase tracking-[.2em] text-[rgba(61,19,19,.6)] underline underline-offset-4 hover:text-[color:var(--pb-ink)]">
          use photos instead
        </button>
      </div>
    );
  }

  const blocked = status === "denied" || status === "unsupported";

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Pill onClick={start} variant="ghost" disabled={status === "asking"}>
        {status === "asking" ? "asking…" : "use the camera"}
      </Pill>
      {blocked && (
        <span role="status" className="text-[13px] text-[rgba(61,19,19,.65)]">
          {status === "unsupported"
            ? "No camera on this device — load photos instead."
            : "Camera blocked — load photos instead."}
        </span>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- count -- */

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

function Count({
  m,
  camera,
  live,
}: {
  m: ReturnType<typeof useBoothMachine>;
  camera: ReturnType<typeof useCamera>;
  live: boolean;
}) {
  const reviewing = m.phase === "review";
  const justShot = m.photos[m.shotIndex];

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#150a0a]">
      {/* While reviewing, the shot that was just taken holds the screen. */}
      {reviewing && justShot ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={justShot} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
      ) : live ? (
        <CameraView
          camera={camera}
          className="absolute inset-0 h-full w-full object-cover opacity-[.55]"
          style={{ transform: "scaleX(-1)", filter: "grayscale(.25) contrast(1.1)" }}
        />
      ) : (
        m.photos[m.shotIndex] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.photos[m.shotIndex] as string} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[.34]" style={{ filter: "grayscale(.4) contrast(1.1)" }} />
        )
      )}

      <div aria-hidden className="pointer-events-none absolute -inset-[60%] opacity-[.28] [animation:pb-grain_.32s_steps(1,end)_infinite]" style={{ backgroundImage: NOISE }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 h-[120px] [animation:pb-scan_5.5s_linear_infinite]" style={{ background: "linear-gradient(180deg,rgba(255,255,255,0),rgba(255,255,255,.055),rgba(255,255,255,0))" }} />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(0,0,0,.6) 100%)" }} />

      {/* Which frame of the three is being shot. */}
      <div className="absolute top-16 left-0 right-0 flex justify-center gap-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-[6px] w-10 rounded-full transition-colors duration-300"
            style={{
              background:
                i < m.shotIndex || (i === m.shotIndex && reviewing)
                  ? "var(--pb-pink)"
                  : i === m.shotIndex
                    ? "rgba(255,156,156,.5)"
                    : "rgba(255,255,255,.16)",
            }}
          />
        ))}
      </div>

      {m.phase === "counting" && (
        <div
          key={`${m.shotIndex}-${m.tick}`}
          className="relative text-[300px] font-black leading-none text-[color:var(--pb-pink)] [animation:pb-pop_.45s_cubic-bezier(.2,.9,.25,1)_both]"
          style={{ textShadow: "0 0 5.217px currentColor,0 0 60px rgba(255,156,156,.5)" }}
          aria-live="assertive"
        >
          {m.tick}
        </div>
      )}

      <div style={{ font: "800 11px/1 var(--pb-mono)", letterSpacing: ".42em", textShadow: "var(--pb-glow)" }} className="absolute inset-x-0 bottom-[76px] text-center uppercase text-[color:var(--pb-pink)]">
        {reviewing ? `shot ${m.shotIndex + 1} of 3` : "hold still"}
      </div>

      {m.phase === "flash" && (
        <div key={`f${m.shotIndex}`} aria-hidden className="pointer-events-none absolute inset-0 bg-white [animation:pb-flash_.26s_ease-out_both]" />
      )}
    </div>
  );
}

/* -------------------------------------------------------------- printing -- */

function Printing({ m, p, frame }: { m: ReturnType<typeof useBoothMachine>; p: Personalization; frame: FrameKey }) {
  return (
    <div className="flex min-h-dvh flex-col items-center px-10 pt-16">
      <div className="flex items-center gap-3 rounded-full border-2 border-[color:var(--pb-ink)] bg-[color:var(--pb-cream)] px-6 py-3 shadow-[4px_4px_0_var(--pb-pink)]">
        <span className="h-[9px] w-[9px] rounded-full bg-[color:var(--pb-pink)] shadow-[0_0_8px_var(--pb-pink)] [animation:pb-blink_.55s_steps(1,end)_infinite]" />
        <span style={{ font: "900 11px/1 var(--pb-mono)", letterSpacing: ".3em" }} className="uppercase" aria-live="polite">
          photo is printing
        </span>
      </div>

      <div className="relative z-[2] mt-9 h-[390px] w-[240px] rounded-t-[12px] rounded-b-[4px] border-2 border-[color:var(--pb-ink)] bg-[color:var(--pb-tray)] shadow-[8px_10px_0_rgba(61,19,19,.14)]">
        <div className="absolute left-4 top-[14px] flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[color:var(--pb-marker)] shadow-[0_0_6px_var(--pb-marker)] [animation:pb-blink_.4s_steps(1,end)_infinite]" />
          <span style={{ font: "900 8px/1 var(--pb-mono)", letterSpacing: ".2em" }} className="uppercase">
            working
          </span>
        </div>
        <div className="absolute inset-x-5 bottom-6 h-[18px] rounded-[3px] bg-[color:var(--pb-slot)] shadow-[inset_0_4px_7px_rgba(61,19,19,.32)]" />
      </div>

      {/* The strip feeds out from behind the tray. overflow-hidden is the mouth. */}
      <div className="relative z-[1] -mt-[6px] h-[400px] w-[230px] overflow-hidden">
        <div className="flex w-[230px] justify-center [animation:pb-feed_4200ms_cubic-bezier(.4,.02,.5,1)_both]">
          <PhotoStrip photos={m.photos} personalization={p} frame={frame} developing />
        </div>
      </div>

      <button type="button" onClick={m.skip} className="mt-6 cursor-pointer text-[12px] uppercase tracking-[.2em] text-[rgba(61,19,19,.6)] underline underline-offset-4 hover:text-[color:var(--pb-ink)]">
        skip ahead
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- reveal -- */

function Reveal({ m, p, frame }: { m: ReturnType<typeof useBoothMachine>; p: Personalization; frame: FrameKey }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<"save" | "add" | null>(null);
  const [added, setAdded] = useState(false);
  // Seeded from the link so a received card arrives already written on, but
  // it is the visitor's to change.
  const [note, setNote] = useState(p.note);

  const say = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 2600);
  };

  const copy = async () => {
    const url = buildShareUrl(window.location.origin, { ...p, note }, { frame });
    try {
      await navigator.clipboard.writeText(url);
      say("link copied");
    } catch {
      say("copy failed — the link is in your address bar");
    }
  };

  const save = async () => {
    setBusy("save");
    try {
      const blob = await compositeStrip({ photos: m.photos, personalization: p, frame });
      const slug = p.to.toLowerCase().replace(/\W+/g, "-") || "strip";
      downloadBlob(blob, `photobooth-${slug}.png`);
      say("saved to your downloads");
    } catch {
      say("couldn't save the strip");
    } finally {
      setBusy(null);
    }
  };

  /** The strip joins the galaxy as a card, alongside every other photo. */
  const addToGalaxy = async () => {
    setBusy("add");
    try {
      const blob = await compositeStrip({ photos: m.photos, personalization: p, frame });
      const imageUrl = await toThumbnailDataUrl(blob);
      const ok = addCreation({
        id: `booth-${Date.now()}`,
        imageUrl,
        alt: `Photobooth strip for ${p.to}`,
        title: `For ${p.to}`,
      });
      if (ok) {
        setAdded(true);
        say("added to the galaxy");
      } else {
        say("no room left — the galaxy is full");
      }
    } catch {
      say("couldn't add it to the galaxy");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-10 py-16 pb-32">
      <Grid />
      <SpinnablePrint m={m} p={p} frame={frame} note={note} onNote={setNote} />

      <div className="relative mt-10 flex flex-wrap justify-center gap-4 [animation:pb-rise_.6s_.5s_cubic-bezier(.2,.8,.25,1)_both]">
        <Pill onClick={addToGalaxy} disabled={busy !== null}>
          {added ? "in the galaxy" : busy === "add" ? "adding…" : "add to galaxy"}
        </Pill>
        <Pill variant="ghost" onClick={save} disabled={busy !== null}>
          {busy === "save" ? "saving…" : "save png"}
        </Pill>
        <Pill variant="ghost" onClick={copy}>
          copy link
        </Pill>
        <Pill variant="ghost" onClick={m.restart}>
          again
        </Pill>
      </div>

      <p className="relative mt-4 h-5 text-[12px] uppercase tracking-[.2em] text-[color:var(--pb-hair)]" role="status" aria-live="polite">
        {msg}
      </p>

      {added && (
        <Link href="/" className="relative mt-2 text-[12px] uppercase tracking-[.2em] text-[rgba(61,19,19,.6)] underline underline-offset-4 hover:text-[color:var(--pb-ink)]">
          see it in the galaxy
        </Link>
      )}
    </div>
  );
}

/**
 * The finished print, as an object rather than a picture.
 *
 * Front is the strip, back is the note. Drag to spin it, let go to throw it,
 * tap to turn it over — Ari's prototype physics, ported in useSpin.
 */
function SpinnablePrint({
  m,
  p,
  frame,
  note,
  onNote,
}: {
  m: ReturnType<typeof useBoothMachine>;
  p: Personalization;
  frame: FrameKey;
  note: string;
  onNote: (v: string) => void;
}) {
  const { elRef, handlers, flip, showingBack } = useSpin();
  const noteRef = useRef<HTMLTextAreaElement | null>(null);

  // The booth turns it over on its own once, so the note is discovered rather
  // than hidden behind an instruction nobody reads.
  const flipped = useRef(false);
  useEffect(() => {
    if (m.showNote && !flipped.current) {
      flipped.current = true;
      flip();
    }
  }, [m.showNote, flip]);

  /*
    Both faces sit on the same plane, so they z-fight and the front bleeds
    through the back mirrored. Pushing each one a hair along its own normal
    separates them; backface-visibility then has an unambiguous winner.
  */
  const face: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
  };

  return (
    <div className="relative flex flex-col items-center">
      {/*
        The drop shadow lives OUT here, not on the rotating element. `filter`
        is a grouping property: any non-none value forces transform-style to
        flat, which collapsed the two faces into one plane — that is why the
        front was showing through the back, mirrored.
      */}
      <div
        style={{ perspective: 1400, filter: "drop-shadow(10px 14px 18px rgba(61,19,19,.28))" }}
        className="[animation:pb-settle_.7s_cubic-bezier(.3,.9,.35,1)_both]"
      >
        <div
          ref={elRef}
          role="button"
          tabIndex={0}
          aria-label="The print. Tap or press Enter to turn it over, drag to spin."
          className="relative cursor-grab touch-none select-none active:cursor-grabbing"
          style={{
            width: STRIP_W,
            height: STRIP_H,
            transformStyle: "preserve-3d",
          }}
          {...handlers}
        >
          <div style={{ ...face, transform: "translateZ(0.6px)" }}>
            <PhotoStrip photos={m.photos} personalization={p} frame={frame} caption={note} />
          </div>

          {/* The back: card stock you can actually write on. */}
          <div
            className="flex flex-col rounded-[5px] border-2 border-[color:var(--pb-ink)] px-5 py-5"
            style={{
              ...face,
              transform: "rotateY(180deg) translateZ(0.6px)",
              background: "var(--pb-kraft)",
            }}
          >
            <div
              className="flex items-baseline justify-between border-b border-[rgba(61,19,19,.16)] pb-2 uppercase"
              style={{ font: "800 7.5px/1 var(--pb-mono)", letterSpacing: ".16em", color: "rgba(61,19,19,.55)" }}
            >
              <span>booth no. 04</span>
              <span>{p.year}</span>
            </div>

            <textarea
              ref={noteRef}
              value={note}
              onChange={(e) => onNote(e.target.value.slice(0, 140))}
              maxLength={140}
              rows={3}
              placeholder="write something on the back…"
              aria-label="Write a note on the back of the print"
              // A press that lands on the ruled area still starts a drag; only
              // a press that never travels puts the pen in your hand. Once the
              // caret is actually in here, the drag must not steal the events.
              onPointerDown={(e) => {
                if (document.activeElement === noteRef.current) e.stopPropagation();
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") noteRef.current?.blur();
                e.stopPropagation();
              }}
              className="mt-3 w-full flex-1 resize-none border-0 bg-transparent p-0 outline-0 placeholder:text-[rgba(61,19,19,.32)]"
              style={{
                fontFamily: "var(--pb-script)",
                fontSize: 25,
                lineHeight: "34px",
                color: "var(--pb-ink)",
                // Ruled lines, drawn to the same rhythm as the line-height.
                backgroundImage:
                  "repeating-linear-gradient(180deg,rgba(0,0,0,0) 0 33px,rgba(61,19,19,.16) 33px 34px)",
              }}
            />

            <div
              className="flex items-center justify-between pt-2 uppercase"
              style={{ font: "800 7.5px/1 var(--pb-mono)", letterSpacing: ".14em", color: "rgba(61,19,19,.55)" }}
            >
              <span>to {p.to} · from {p.from}</span>
              <span className="tabular-nums">{note.length}/140</span>
            </div>
          </div>
        </div>
      </div>

      <p style={{ font: "800 9px/1 var(--pb-mono)", letterSpacing: ".28em" }} className="mt-6 uppercase text-[rgba(61,19,19,.45)]">
        drag to spin · tap to {showingBack ? "see the photos" : "write on the back"}
      </p>
    </div>
  );
}
