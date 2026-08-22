"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus = "idle" | "asking" | "live" | "denied" | "unsupported";

/** Square source, matching the booth's photo wells. */
const CAPTURE_SIZE = 720;

/**
 * The booth's camera.
 *
 * The MediaStream lives here rather than on a single <video> element, because
 * more than one screen shows the feed (the picker's self-view, then the
 * countdown). Each screen mounts its own <video> and re-attaches the same
 * stream — cheap, and it avoids trying to move one element across the tree.
 */
export function useCamera() {
  const [status, setStatus] = useState<CameraStatus>("idle");
  const streamRef = useRef<MediaStream | null>(null);
  /** Whichever <video> is currently on screen. Only one mounts at a time. */
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStatus("idle");
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      return;
    }
    setStatus("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 1280 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setStatus("live");
    } catch {
      setStatus("denied");
    }
  }, []);

  // Tracks outlive React, so the stream must be released on unmount or the
  // camera light stays on after the visitor navigates away.
  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  /**
   * Grab the current frame as a square data URL.
   *
   * Mirrored, because the preview is mirrored — a selfie that flips at the
   * moment of capture reads as a glitch.
   */
  const capture = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video?.videoWidth) return null;

    const canvas = document.createElement("canvas");
    canvas.width = CAPTURE_SIZE;
    canvas.height = CAPTURE_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const { videoWidth: w, videoHeight: h } = video;
    const r = Math.max(CAPTURE_SIZE / w, CAPTURE_SIZE / h);
    const dw = w * r;
    const dh = h * r;

    ctx.translate(CAPTURE_SIZE, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, (CAPTURE_SIZE - dw) / 2, (CAPTURE_SIZE - dh) / 2, dw, dh);

    return canvas.toDataURL("image/jpeg", 0.92);
  }, []);

  return { status, start, stop, capture, videoRef, streamRef };
}

export type Camera = ReturnType<typeof useCamera>;

/**
 * Mounts a live view and attaches the shared stream to it.
 *
 * Registers itself as the camera's active element so `capture()` always reads
 * from whatever the visitor can currently see.
 */
export function CameraView({
  camera,
  className,
  style,
}: {
  camera: Camera;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { videoRef, streamRef, status } = camera;

  return (
    <video
      ref={(el) => {
        videoRef.current = el;
        if (el && streamRef.current && el.srcObject !== streamRef.current) {
          el.srcObject = streamRef.current;
          // Autoplay needs muted+playsInline; the promise rejects if the
          // element unmounts mid-play, which is not worth surfacing.
          void el.play().catch(() => {});
        }
      }}
      muted
      playsInline
      autoPlay
      aria-hidden={status !== "live"}
      className={className}
      // Mirrored so it behaves like a mirror rather than a monitor.
      style={{ transform: "scaleX(-1)", ...style }}
    />
  );
}
