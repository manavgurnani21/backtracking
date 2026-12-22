'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useEffect, useRef, useState } from 'react';
import { stops, education } from '@/content/experiences';

// Sectors: stops that began after graduation sit above the UC Davis gantry, under their own sign.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "Sep 2026 – Present" → months since year 0. "Sep – Dec 2025" takes its start year from the end date. */
function startKey(dates: string) {
  const m = dates.match(/^([A-Za-z]{3})[a-z]*\s*(\d{4})?/);
  const year = Number(m?.[2] ?? dates.match(/\d{4}/)?.[0]);
  return year * 12 + Math.max(0, MONTHS.indexOf((m?.[1] ?? 'jan').toLowerCase()));
}
const gradMatch = [...education.dates.matchAll(/([A-Za-z]{3})[a-z]* (\d{4})/g)].at(-1);
const GRAD_KEY = gradMatch ? Number(gradMatch[2]) * 12 + MONTHS.indexOf(gradMatch[1].toLowerCase()) : Infinity;
const firstInSchool = stops.findIndex((s) => startKey(s.dates) < GRAD_KEY);
const POST_GRAD = firstInSchool === -1 ? stops.length : firstInSchool; // stops[0..POST_GRAD) are post-grad
const SPLIT = POST_GRAD > 0 && POST_GRAD < stops.length; // both sectors present → a mid-road UC Davis gantry

// Road geometry is derived from the stops so adding one is a data-only change.
// (5 in-school stops → a 1480-unit road, the original hand-tuned height.)
const FIRST_PIN_Y = 260; // clears the top gantry
const PIN_GAP = 250;
const SECTOR_GAP = 100; // extra road before the mid-road gantry so it clears the card above it
const ROAD_TAIL = 220; // room below the last pin for the MILE 0 sign
const GANTRY_H = 72;
const PIN_Y = stops.map((_, i) => FIRST_PIN_Y + i * PIN_GAP + (SPLIT && i >= POST_GRAD ? SECTOR_GAP : 0));
const ROAD_H = PIN_Y[PIN_Y.length - 1] + ROAD_TAIL;
const CARD_TOP = PIN_Y.map((y) => `${((y - 40) / ROAD_H) * 100}%`);
// UC Davis gantry: at the top of the road, or half a stop above the first in-school stop.
const UCD_GANTRY_Y = SPLIT ? PIN_Y[POST_GRAD] - PIN_GAP / 2 - GANTRY_H / 2 : 26;
const TOP_SIGN = POST_GRAD > 0
  ? `${stops[0].location.split(',')[0].toUpperCase()} SECTOR · ${Math.floor(startKey(stops[POST_GRAD - 1].dates) / 12)} – ${
      /present/i.test(stops[0].dates) ? 'NOW' : stops[0].dates.match(/\d{4}(?!.*\d{4})/)?.[0]}`
  : null;
// One year sign (right shoulder) per distinct end year, at the first stop that ends in it.
// It must dodge the right-side cards: for a left stop (even i) the right column is clear just
// below the pin; for a right stop (odd i) the sign sits above its card, which starts 40 units up.
const MILE_MARKERS: Array<[number, string]> = [];
stops.forEach((s, i) => {
  const year = s.dates.match(/\d{4}(?!.*\d{4})/)?.[0];
  if (year && !MILE_MARKERS.some(([, y]) => y === year)) {
    MILE_MARKERS.push([i % 2 === 0 ? PIN_Y[i] + 30 : PIN_Y[i] - 80, year]);
  }
});
const STOP_COUNT = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][stops.length]
  ?? String(stops.length);
const MARKER_R = 22;
const MARKER_CX = { left: 418, right: 582 };
// Cards are 30% wide, flush to the journey's edges (see .stop-card); connectors stop just short of them.
const CARD_EDGE = { left: 308, right: 692 };

function Gantry({ y, label, info }: { y: number; label: string; info?: boolean }) {
  return (
    <>
      <rect x="320" y={y} width="9" height={GANTRY_H} rx="3" fill="var(--roadedge)" />
      <rect x="671" y={y} width="9" height={GANTRY_H} rx="3" fill="var(--roadedge)" />
      <rect x="308" y={y + 6} width="384" height="40" rx="9" fill="var(--card)" stroke="url(#gline)" strokeWidth="1.5" />
      <text x={info ? 492 : 500} y={y + 31} textAnchor="middle" fill="var(--ink)" fontFamily="var(--mono)" fontSize="14" letterSpacing="2.5">
        {label}
      </text>
      {info && (
        <>
          <circle cx="668" cy={y + 26} r="9" fill="none" stroke="var(--mut)" strokeWidth="1.3" />
          <text x="668" y={y + 30} textAnchor="middle" fill="var(--mut)" fontFamily="var(--mono)" fontSize="11">i</text>
        </>
      )}
    </>
  );
}

function tileStyle(hue: string) {
  return {
    background: `color-mix(in srgb, ${hue} 16%, var(--card))`,
    color: `color-mix(in srgb, ${hue} 78%, var(--ink))`,
  } as React.CSSProperties;
}

export default function Journey() {
  const router = useRouter();
  const journeyRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = journeyRef.current;
    if (!el) return;

    if (reduce) {
      setProgress(1);
      el.querySelectorAll('.reveal').forEach((r) => r.classList.add('vis'));
      return;
    }

    const paint = () => {
      const r = el.getBoundingClientRect();
      setProgress(Math.min(1, Math.max(0, (innerHeight * 0.78 - r.top) / r.height)));
    };
    addEventListener('scroll', paint, { passive: true });
    addEventListener('resize', paint);
    paint();

    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }),
      { threshold: 0.25 },
    );
    el.querySelectorAll('.reveal').forEach((r) => io.observe(r));

    return () => { removeEventListener('scroll', paint); removeEventListener('resize', paint); io.disconnect(); };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setModalOpen(false); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [modalOpen]);

  return (
    <>
      <div id="journey" style={{ scrollMarginTop: 80 }} />
      <h2 className="sect">The journey</h2>
      <p className="sect-sub">
        {STOP_COUNT} stops, most recent first — the road starts at now and runs back to where it began. Most of the road runs
        through the UC Davis sector; tap its gantry for education. Every stop also lives at its own URL.
      </p>

      <div className="journey" ref={journeyRef}>
        <svg className="road" viewBox={`0 0 1000 ${ROAD_H}`} role="img"
          aria-label={`A wide straight highway with ${STOP_COUNT.toLowerCase()} chronological career stops, most of them in the UC Davis sector`}>
          <defs>
            <linearGradient id="gline" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={ROAD_H}>
              <stop offset="0" stopColor="#FF6A3D" /><stop offset="0.5" stopColor="#D14BC8" /><stop offset="1" stopColor="#635BFF" />
            </linearGradient>
            <filter id="glow" x="-80%" y="-5%" width="260%" height="110%"><feGaussianBlur stdDeviation="7" /></filter>
            <filter id="grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.05 0" />
            </filter>
          </defs>

          <rect x="330" y="0" width="340" height={ROAD_H} fill="var(--road)" />
          <rect x="330" y="0" width="340" height={ROAD_H} filter="url(#grain)" opacity="0.5" />
          <rect x="342" y="0" width="5" height={ROAD_H} fill="var(--dash)" opacity="0.9" />
          <rect x="653" y="0" width="5" height={ROAD_H} fill="var(--dash)" opacity="0.9" />
          <line className="lanedash" x1="418" y1="0" x2="418" y2={ROAD_H} stroke="var(--dash)" strokeWidth="5" strokeDasharray="30 34" opacity="0.7" />
          <line className="lanedash" x1="582" y1="0" x2="582" y2={ROAD_H} stroke="var(--dash)" strokeWidth="5" strokeDasharray="30 34" opacity="0.7" />
          <line x1="500" y1="6" x2="500" y2={ROAD_H - 6} stroke="url(#gline)" strokeWidth="20" strokeLinecap="round"
            pathLength={1} strokeDasharray="1" strokeDashoffset={1 - progress} filter="url(#glow)" opacity="0.45" />
          <line x1="500" y1="6" x2="500" y2={ROAD_H - 6} stroke="url(#gline)" strokeWidth="10" strokeLinecap="round"
            pathLength={1} strokeDasharray="1" strokeDashoffset={1 - progress} opacity="0.85" />

          {TOP_SIGN && <g aria-hidden="true"><Gantry y={26} label={TOP_SIGN} /></g>}

          <g onClick={() => setModalOpen(true)} style={{ cursor: 'pointer' }} role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') setModalOpen(true); }}
            aria-label="UC Davis sector — view education">
            <title>View education</title>
            <Gantry y={UCD_GANTRY_Y} label="UC DAVIS SECTOR · 2023 – 2026" info />
          </g>

          <g fontFamily="var(--mono)" fontSize="13" letterSpacing="2" fill="var(--mut)">
            {MILE_MARKERS.map(([y, label]) => (
              <g key={label}>
                <rect x="700" y={y} width="64" height="26" rx="6" fill="none" stroke="var(--mut)" strokeWidth="1.2" />
                <text x="732" y={y + 18} textAnchor="middle">{label}</text>
              </g>
            ))}
          </g>

          <g fontFamily="var(--mono)" fontSize="9.5" fontWeight="700">
            {stops.map((s, i) => {
              const left = i % 2 === 0;
              const cx = left ? MARKER_CX.left : MARKER_CX.right;
              const cy = PIN_Y[i];
              const r = MARKER_R;
              const logoSize = r * 1.3;
              return (
                <g key={s.slug} style={{ cursor: 'pointer' }} role="link" tabIndex={0}
                  aria-label={`${s.org} — open stop`}
                  onClick={() => router.push(`/journey/${s.slug}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter') router.push(`/journey/${s.slug}`); }}>
                  <circle cx={cx} cy={cy} r={r} fill="var(--card)" stroke="url(#gline)" strokeWidth="4" />
                  {s.logo ? (
                    <>
                      <image href={s.logo} x={cx - logoSize / 2} y={cy - logoSize / 2}
                        width={logoSize} height={logoSize} preserveAspectRatio="xMidYMid meet"
                        className={s.logoDark ? 'road-logo road-logo-light' : 'road-logo'} />
                      {s.logoDark && (
                        <image href={s.logoDark} x={cx - logoSize / 2} y={cy - logoSize / 2}
                          width={logoSize} height={logoSize} preserveAspectRatio="xMidYMid meet"
                          className="road-logo road-logo-dark" />
                      )}
                    </>
                  ) : (
                    <text x={cx} y={cy + 4} textAnchor="middle" fill="var(--ink)">{s.initials}</text>
                  )}
                </g>
              );
            })}
          </g>
          <g stroke="var(--line)" strokeWidth="2" strokeDasharray="4 5">
            {stops.map((s, i) => {
              const left = i % 2 === 0;
              return left
                ? <line key={s.slug} x1={MARKER_CX.left - MARKER_R} y1={PIN_Y[i]} x2={CARD_EDGE.left} y2={PIN_Y[i]} />
                : <line key={s.slug} x1={MARKER_CX.right + MARKER_R} y1={PIN_Y[i]} x2={CARD_EDGE.right} y2={PIN_Y[i]} />;
            })}
          </g>

          <g fontFamily="var(--mono)" fontSize="12" letterSpacing="1.5">
            <rect x="415" y={ROAD_H - 48} width="170" height="30" rx="6" fill="none" stroke="var(--mut)" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x="500" y={ROAD_H - 28} textAnchor="middle" fill="var(--mut)">MILE 0 · THE START</text>
          </g>
        </svg>

        {stops.map((s, i) => {
          const left = i % 2 === 0;
          return (
            <Fragment key={s.slug}>
              {/* Mobile-only stand-in for the gantry (the road SVG is hidden there), in the same spot on the road. */}
              {i === POST_GRAD && (
                <div className="edu reveal">
                  <h4>{education.school}</h4>
                  <p>{education.degree} · Aug 2026. Every stop below happened while enrolled.</p>
                  <button className="openlnk" onClick={() => setModalOpen(true)}>About my education →</button>
                </div>
              )}
              <div className="stop-card reveal" style={{ left: left ? 0 : '70%', top: CARD_TOP[i] }}>
                <div className="meta">{s.dates} · {s.location}</div>
                <h3>{s.org}</h3>
                <p>{s.cardBlurb}</p>
                <Link className="openlnk" href={`/journey/${s.slug}`}>Pull over →</Link>
              </div>
            </Fragment>
          );
        })}
      </div>

      <div className={`modal${modalOpen ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="Education"
        onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}>
        <div className="mcard">
          <button className="btn" aria-label="Close" onClick={() => setModalOpen(false)}
            style={{ position: 'absolute', top: 14, right: 14, padding: '6px 11px' }}>✕</button>
          <span className="lg" style={{ ...tileStyle('#B49000'), float: 'none', width: 52, height: 52, borderRadius: 13, fontSize: 13 }}
            title="UC Davis logo — standard source">UCD</span>
          <h3 style={{ margin: '16px 0 2px', fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{education.school}</h3>
          <p style={{ margin: '0 0 12px', color: 'var(--mut)', fontSize: 14 }}>{education.degree}</p>
          <div className="chips"><span className="chip">{education.dates}</span><span className="chip">{education.location}</span></div>
          <p style={{ fontSize: 13.5, color: 'var(--mut)', margin: '10px 0 18px' }}>{education.note}</p>
          <Link className="btn primary" href="/about" onClick={() => setModalOpen(false)}>More on the About page →</Link>
        </div>
      </div>
    </>
  );
}
