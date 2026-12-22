'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import ThemeToggle from './ThemeToggle';

const tabs = [
  { href: '/', label: 'Home' },
  { href: '/#journey', label: 'Journey' },
  { href: '/garage', label: 'Garage' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
] as const;

export default function Nav() {
  const pathname = usePathname();
  // Scroll-spy for the homepage: Journey takes over from Home once the #journey anchor
  // reaches the upper part of the viewport.
  const [inJourney, setInJourney] = useState(false);

  useEffect(() => {
    if (pathname !== '/') return;
    const anchor = document.getElementById('journey');
    if (!anchor) return;
    const update = () => setInJourney(anchor.getBoundingClientRect().top < innerHeight * 0.4);
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update); };
  }, [pathname]);

  function isCurrent(href: string) {
    if (href === '/') return pathname === '/' && !inJourney;
    if (href === '/#journey') return pathname.startsWith('/journey') || (pathname === '/' && inJourney);
    return pathname.startsWith(href);
  }

  return (
    <header className="site">
      <div className="wrap">
        <nav className="nav" aria-label="Site">
          <Link href="/" className="brand"><span className="dot" />Manav Gurnani</Link>
          {tabs.map((t) => (
            <Link key={t.label} href={t.href} className="tab" aria-current={isCurrent(t.href) ? 'page' : undefined}>
              {t.label}
            </Link>
          ))}
          <span className="right">
            <ThemeToggle />
            <a className="btn primary" href="/resume.pdf">Résumé ↓</a>
          </span>
        </nav>
      </div>
    </header>
  );
}
