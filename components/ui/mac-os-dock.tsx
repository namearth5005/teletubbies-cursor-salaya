'use client';

import React, { useState, useRef, useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * macOS-style dock with authentic cosine-based magnification.
 *
 * Adapted from the reference implementation in two ways:
 *  - `icon` is a ReactNode rather than an image URL, so the dock can hold lucide
 *    glyphs instead of PNGs.
 *  - The GSAP branch of the click bounce is gone; GSAP is not a dependency here,
 *    so the CSS bounce is the only path.
 */

export interface DockApp {
  id: string;
  name: string;
  icon: React.ReactNode;
}

export interface MacOSDockProps {
  apps: DockApp[];
  onAppClick: (appId: string) => void;
  openApps?: string[];
  className?: string;
}

const MIN_SCALE = 1.0;

interface DockConfig {
  baseIconSize: number;
  maxScale: number;
  effectWidth: number;
}

/**
 * Viewport size is an external store, not state. Reading it with useState would
 * seed the client's first render with the real size while the server rendered the
 * fallback below — a hydration mismatch React refuses to patch. useSyncExternalStore
 * renders the server snapshot during hydration, then swaps in the real one.
 */
const SSR_CONFIG: DockConfig = { baseIconSize: 64, maxScale: 1.6, effectWidth: 240 };

function computeConfig(): DockConfig {
  const smallerDimension = Math.min(window.innerWidth, window.innerHeight);

  if (smallerDimension < 480) {
    return {
      baseIconSize: Math.max(40, smallerDimension * 0.08),
      maxScale: 1.4,
      effectWidth: smallerDimension * 0.4,
    };
  } else if (smallerDimension < 768) {
    return {
      baseIconSize: Math.max(48, smallerDimension * 0.07),
      maxScale: 1.5,
      effectWidth: smallerDimension * 0.35,
    };
  } else if (smallerDimension < 1024) {
    return {
      baseIconSize: Math.max(56, smallerDimension * 0.06),
      maxScale: 1.6,
      effectWidth: smallerDimension * 0.3,
    };
  }
  return {
    baseIconSize: Math.max(64, Math.min(80, smallerDimension * 0.05)),
    maxScale: 1.8,
    effectWidth: 300,
  };
}

let cachedConfig: DockConfig | null = null;
let cachedViewport = '';

/** Cached by viewport, so the snapshot is referentially stable between resizes. */
function getConfigSnapshot(): DockConfig {
  const viewport = `${window.innerWidth}x${window.innerHeight}`;
  if (!cachedConfig || cachedViewport !== viewport) {
    cachedViewport = viewport;
    cachedConfig = computeConfig();
  }
  return cachedConfig;
}

function getServerConfigSnapshot(): DockConfig {
  return SSR_CONFIG;
}

function subscribeConfig(listener: () => void) {
  window.addEventListener('resize', listener);
  return () => window.removeEventListener('resize', listener);
}

const spacingFor = (baseIconSize: number) => Math.max(4, baseIconSize * 0.08);

function restingPositions(count: number, baseIconSize: number) {
  const spacing = spacingFor(baseIconSize);
  let x = 0;
  return Array.from({ length: count }, () => {
    const centre = x + baseIconSize / 2;
    x += baseIconSize + spacing;
    return centre;
  });
}

const MacOSDock: React.FC<MacOSDockProps> = ({
  apps,
  onAppClick,
  openApps = [],
  className = '',
}) => {
  const [mouseX, setMouseX] = useState<number | null>(null);
  const config = useSyncExternalStore(subscribeConfig, getConfigSnapshot, getServerConfigSnapshot);
  const { baseIconSize, maxScale, effectWidth } = config;
  const baseSpacing = spacingFor(baseIconSize);

  // Seeded lazily rather than in an effect. The animation loop below always rebuilds
  // these arrays from `apps`, so they stay the right length if the dock contents change.
  const [currentScales, setCurrentScales] = useState<number[]>(() => apps.map(() => MIN_SCALE));
  const [currentPositions, setCurrentPositions] = useState<number[]>(() =>
    restingPositions(apps.length, config.baseIconSize)
  );

  const dockRef = useRef<HTMLDivElement>(null);
  const iconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const lastMouseMoveTime = useRef<number>(0);
  // The loop re-schedules itself. Going through a ref rather than naming the callback
  // inside its own body keeps each frame pointed at the latest closure.
  const animateRef = useRef<(() => void) | null>(null);

  // Authentic macOS cosine-based magnification.
  const calculateTargetMagnification = useCallback(
    (mousePosition: number | null) => {
      if (mousePosition === null) return apps.map(() => MIN_SCALE);

      return apps.map((_, index) => {
        const normalIconCenter = index * (baseIconSize + baseSpacing) + baseIconSize / 2;
        const minX = mousePosition - effectWidth / 2;
        const maxX = mousePosition + effectWidth / 2;

        if (normalIconCenter < minX || normalIconCenter > maxX) return MIN_SCALE;

        const theta = ((normalIconCenter - minX) / effectWidth) * 2 * Math.PI;
        const cappedTheta = Math.min(Math.max(theta, 0), 2 * Math.PI);
        const scaleFactor = (1 - Math.cos(cappedTheta)) / 2;

        return MIN_SCALE + scaleFactor * (maxScale - MIN_SCALE);
      });
    },
    [apps, baseIconSize, baseSpacing, effectWidth, maxScale]
  );

  const calculatePositions = useCallback(
    (scales: number[]) => {
      let currentX = 0;
      return scales.map((scale) => {
        const scaledWidth = baseIconSize * scale;
        const centerX = currentX + scaledWidth / 2;
        currentX += scaledWidth + baseSpacing;
        return centerX;
      });
    },
    [baseIconSize, baseSpacing]
  );

  const animateToTarget = useCallback(() => {
    const targetScales = calculateTargetMagnification(mouseX);
    const targetPositions = calculatePositions(targetScales);
    const lerpFactor = mouseX !== null ? 0.2 : 0.12;

    setCurrentScales((prev) =>
      targetScales.map((target, index) => {
        const current = prev[index] ?? MIN_SCALE;
        return current + (target - current) * lerpFactor;
      })
    );

    setCurrentPositions((prev) =>
      targetPositions.map((target, index) => {
        const current = prev[index] ?? target;
        return current + (target - current) * lerpFactor;
      })
    );

    const scalesNeedUpdate = targetScales.some(
      (target, index) => Math.abs((currentScales[index] ?? MIN_SCALE) - target) > 0.002
    );
    const positionsNeedUpdate = targetPositions.some(
      (target, index) => Math.abs((currentPositions[index] ?? target) - target) > 0.1
    );

    if (scalesNeedUpdate || positionsNeedUpdate || mouseX !== null) {
      animationFrameRef.current = requestAnimationFrame(() => animateRef.current?.());
    }
  }, [mouseX, calculateTargetMagnification, calculatePositions, currentScales, currentPositions]);

  // No dep array: keep the ref pointed at the freshest closure after every render.
  useEffect(() => {
    animateRef.current = animateToTarget;
  });

  useEffect(() => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = requestAnimationFrame(() => animateRef.current?.());

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [animateToTarget]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const now = performance.now();
      if (now - lastMouseMoveTime.current < 16) return;
      lastMouseMoveTime.current = now;

      if (dockRef.current) {
        const rect = dockRef.current.getBoundingClientRect();
        const padding = Math.max(8, baseIconSize * 0.12);
        setMouseX(e.clientX - rect.left - padding);
      }
    },
    [baseIconSize]
  );

  const handleMouseLeave = useCallback(() => setMouseX(null), []);

  const handleAppClick = (appId: string, index: number) => {
    const element = iconRefs.current[index];
    if (element) {
      const bounceHeight = Math.max(-8, -baseIconSize * 0.15);
      element.style.transition = 'transform 0.2s ease-out';
      element.style.transform = `translateY(${bounceHeight}px)`;
      setTimeout(() => {
        element.style.transform = 'translateY(0px)';
      }, 200);
    }
    onAppClick(appId);
  };

  const contentWidth =
    currentPositions.length > 0
      ? Math.max(
          ...currentPositions.map(
            (pos, index) => pos + (baseIconSize * (currentScales[index] ?? MIN_SCALE)) / 2
          )
        )
      : apps.length * (baseIconSize + baseSpacing) - baseSpacing;

  const padding = Math.max(8, baseIconSize * 0.12);

  return (
    <div
      ref={dockRef}
      className={`backdrop-blur-md ${className}`}
      style={{
        width: `${contentWidth + padding * 2}px`,
        background: 'rgba(45, 45, 45, 0.75)',
        borderRadius: `${Math.max(12, baseIconSize * 0.4)}px`,
        border: '1px solid rgba(255, 255, 255, 0.15)',
        boxShadow: `
          0 ${Math.max(4, baseIconSize * 0.1)}px ${Math.max(16, baseIconSize * 0.4)}px rgba(0, 0, 0, 0.4),
          0 ${Math.max(2, baseIconSize * 0.05)}px ${Math.max(8, baseIconSize * 0.2)}px rgba(0, 0, 0, 0.3),
          inset 0 1px 0 rgba(255, 255, 255, 0.15),
          inset 0 -1px 0 rgba(0, 0, 0, 0.2)
        `,
        padding: `${padding}px`,
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="relative" style={{ height: `${baseIconSize}px`, width: '100%' }}>
        {apps.map((app, index) => {
          const scale = currentScales[index] ?? MIN_SCALE;
          const position = currentPositions[index] ?? 0;
          const scaledSize = baseIconSize * scale;

          return (
            <div
              key={app.id}
              ref={(el) => {
                iconRefs.current[index] = el;
              }}
              className="absolute cursor-pointer flex flex-col items-center justify-end"
              title={app.name}
              role="button"
              tabIndex={0}
              aria-label={app.name}
              onClick={() => handleAppClick(app.id, index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleAppClick(app.id, index);
                }
              }}
              style={{
                left: `${position - scaledSize / 2}px`,
                bottom: '0px',
                width: `${scaledSize}px`,
                height: `${scaledSize}px`,
                transformOrigin: 'bottom center',
                zIndex: Math.round(scale * 10),
              }}
            >
              <div
                className="h-full w-full"
                style={{
                  filter: `drop-shadow(0 ${
                    scale > 1.2 ? Math.max(2, baseIconSize * 0.05) : Math.max(1, baseIconSize * 0.03)
                  }px ${
                    scale > 1.2 ? Math.max(4, baseIconSize * 0.1) : Math.max(2, baseIconSize * 0.06)
                  }px rgba(0,0,0,${0.2 + (scale - 1) * 0.15}))`,
                }}
              >
                {app.icon}
              </div>

              {openApps.includes(app.id) && (
                <div
                  className="absolute"
                  style={{
                    bottom: `${Math.max(-2, -baseIconSize * 0.05)}px`,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: `${Math.max(3, baseIconSize * 0.06)}px`,
                    height: `${Math.max(3, baseIconSize * 0.06)}px`,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.8)',
                    boxShadow: '0 0 4px rgba(0, 0, 0, 0.3)',
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MacOSDock;
