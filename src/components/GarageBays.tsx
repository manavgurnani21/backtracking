'use client';

import { useState } from 'react';
import GarageBay from '@/components/GarageBay';
import type { Project } from '@/content/types';

// Owns which shutters are raised so they can all be pulled back down (and re-opened) together.
export default function GarageBays({ projects }: { projects: Project[] }) {
  const [raised, setRaised] = useState<ReadonlySet<string>>(new Set());

  function setBay(slug: string, up: boolean) {
    setRaised((prev) => {
      const next = new Set(prev);
      if (up) next.add(slug);
      else next.delete(slug);
      return next;
    });
  }

  return (
    <div className="bays">
      <div className="bays-bar">
        <button className="btn" onClick={() => setRaised(new Set())} disabled={raised.size === 0}>
          ▼ Close all shutters
        </button>
      </div>
      <div className="grid">
        {projects.map((p, i) => (
          <GarageBay key={p.slug} project={p} bayNumber={i + 1}
            up={raised.has(p.slug)} onRaise={(up) => setBay(p.slug, up)} />
        ))}
      </div>
    </div>
  );
}
