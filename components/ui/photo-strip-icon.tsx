/**
 * A photo strip — three frames stacked on one tall piece of paper, with the
 * sprocket perforations down each edge.
 *
 * Deliberately NOT a camera or a single square: the globe page's polaroids are
 * already one-frame-with-a-chin, so the dock needs these two to be tellable
 * apart at 48px. Three stacked frames reads as "strip" at any size.
 */
export function PhotoStripIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect
        x="6.5"
        y="2.5"
        width="11"
        height="19"
        rx="1.2"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      {[5.4, 10.6, 15.8].map((y) => (
        <rect key={y} x="9" y={y} width="6" height="3.8" rx="0.4" fill="currentColor" />
      ))}
      {/* Sprocket holes, the detail that says "film" rather than "card". */}
      {[4.6, 7.6, 10.6, 13.6, 16.6, 19.6].map((y) => (
        <g key={y}>
          <rect x="4.4" y={y} width="1.3" height="1.6" rx="0.4" fill="currentColor" opacity="0.75" />
          <rect x="18.3" y={y} width="1.3" height="1.6" rx="0.4" fill="currentColor" opacity="0.75" />
        </g>
      ))}
    </svg>
  );
}
