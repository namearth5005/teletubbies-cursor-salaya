'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Camera, Globe, Orbit, Plus } from 'lucide-react';

import { PhotoStripIcon } from '@/components/ui/photo-strip-icon';

import MacOSDock, { type DockApp } from '@/components/ui/mac-os-dock';

/** macOS-style rounded tile behind each glyph. */
function Tile({
  from,
  to,
  children,
}: {
  from: string;
  to: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-[23%]"
      style={{
        background: `linear-gradient(160deg, ${from} 0%, ${to} 100%)`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.25)',
      }}
    >
      {children}
    </div>
  );
}

/**
 * Dock order, left to right. `href` is where each one navigates.
 * `external` marks a destination Next does not route to, so it needs a full
 * page load rather than a client-side push.
 */
const DOCK_ITEMS: (DockApp & { href: string; external?: boolean })[] = [
  {
    id: 'globe',
    name: 'Globe',
    href: '/globe',
    icon: (
      <Tile from="#c084fc" to="#6d28d9">
        <Globe className="h-1/2 w-1/2 text-white" strokeWidth={1.75} />
      </Tile>
    ),
  },
  {
    id: 'upload',
    name: 'Add a photo',
    href: '/upload',
    // Mint (--chart-2) so the one action in the dock reads apart from the two views.
    icon: (
      <Tile from="#36ff9b" to="#0b7a49">
        <Plus className="h-1/2 w-1/2 text-black" strokeWidth={2.75} />
      </Tile>
    ),
  },
  {
    id: 'booth',
    name: 'Photobooth',
    href: '/booth',
    // The booth's own pink, so the dock tile matches the room it opens into.
    icon: (
      <Tile from="#ffc7c9" to="#f07070">
        <PhotoStripIcon className="h-3/5 w-3/5 text-[#3d1313]" />
      </Tile>
    ),
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    href: '/',
    icon: (
      <Tile from="#a855f7" to="#241640">
        <Orbit className="h-1/2 w-1/2 text-white" strokeWidth={1.75} />
      </Tile>
    ),
  },
  {
    id: 'photobooth',
    name: 'Photobooth',
    // A standalone page served straight out of public/, not a Next route.
    href: '/photobooth.html',
    external: true,
    // The booth's own velvet, so it reads as its own thing next to the violets.
    icon: (
      <Tile from="#d1495b" to="#6e1220">
        <Camera className="h-1/2 w-1/2 text-white" strokeWidth={1.75} />
      </Tile>
    ),
  },
];

export default function SiteDock() {
  const router = useRouter();
  const pathname = usePathname();

  // The dot under an icon marks the page you are on.
  const activeId = DOCK_ITEMS.find((item) => item.href === pathname)?.id;

  const handleAppClick = (appId: string) => {
    const target = DOCK_ITEMS.find((item) => item.id === appId);
    if (!target) return;
    if (target.external) {
      window.location.href = target.href;
      return;
    }
    router.push(target.href);
  };

  return (
    <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2">
      <MacOSDock
        apps={DOCK_ITEMS}
        onAppClick={handleAppClick}
        openApps={activeId ? [activeId] : []}
      />
    </div>
  );
}
