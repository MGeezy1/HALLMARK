"use client";

import { useMemo } from "react";

/**
 * North Pole auth backdrop for the login / setup screens.
 *
 * Hand-built SVG + CSS: a midnight sky with a shimmering aurora, a glowing moon,
 * twinkling stars, a candy-striped North Pole, snow-dusted pines, drifting
 * snowfall, and Santa's red sleigh + reindeer (Rudolph's nose glowing) arcing
 * across the sky on a magic light trail. Keyframes live in globals.css and honor
 * prefers-reduced-motion.
 */
export function WinterScene() {
  const stars = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 58,
        r: Math.random() * 1.1 + 0.4,
        dur: `${Math.random() * 3 + 2.6}s`,
        delay: `${Math.random() * 5}s`,
      })),
    [],
  );

  const flakes = useMemo(
    () =>
      Array.from({ length: 55 }, (_, i) => {
        const size = Math.random() * 4 + 1.5;
        const opacity = Math.random() * 0.5 + 0.45;
        return {
          id: i,
          left: Math.random() * 100,
          size,
          opacity,
          dur: `${Math.random() * 9 + 7}s`,
          delay: `${Math.random() * 12}s`,
          drift: `${(Math.random() - 0.5) * 6}rem`,
          blur: size < 2.5 ? 0.6 : 0,
        };
      }),
    [],
  );

  return (
    <div className="sn-scene" aria-hidden="true">
      {/* Background scene */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 480 820"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="sn-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#060b1e" />
            <stop offset="44%" stopColor="#0c1838" />
            <stop offset="76%" stopColor="#122a4d" />
            <stop offset="100%" stopColor="#15402f" />
          </linearGradient>
          <linearGradient id="sn-aurora1" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#146b3a" stopOpacity="0" />
            <stop offset="45%" stopColor="#2fd38b" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#56e0c6" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#146b3a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sn-aurora2" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d4af37" stopOpacity="0" />
            <stop offset="50%" stopColor="#8fe3b0" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#d4af37" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="sn-moon" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff8e6" />
            <stop offset="60%" stopColor="#f3e3a8" />
            <stop offset="100%" stopColor="#e7cf7f" />
          </radialGradient>
          <radialGradient id="sn-moon-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f6e9b8" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#f6e9b8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sn-snow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f7fbff" />
            <stop offset="100%" stopColor="#cdddf0" />
          </linearGradient>
          <filter id="sn-soft" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id="sn-glow-red" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="480" height="820" fill="url(#sn-sky)" />

        {/* Aurora */}
        <g className="sn-aurora-band" style={{ ["--sn-dur" as string]: "17s" }}>
          <path
            d="M-40 300 C 120 220, 240 390, 380 270 S 560 240, 540 330 L 540 410 C 400 340, 240 490, 100 390 S -60 410, -40 380 Z"
            fill="url(#sn-aurora1)"
            filter="url(#sn-soft)"
            opacity="0.7"
          />
        </g>
        <g className="sn-aurora-band" style={{ ["--sn-dur" as string]: "23s" }}>
          <path
            d="M-40 380 C 140 310, 260 440, 420 340 S 560 340, 540 400 L 540 460 C 380 400, 240 520, 80 440 S -40 460, -40 430 Z"
            fill="url(#sn-aurora2)"
            filter="url(#sn-soft)"
            opacity="0.6"
          />
        </g>

        {/* Stars */}
        {stars.map((s) => (
          <circle
            key={s.id}
            className="sn-twinkle"
            cx={(s.x / 100) * 480}
            cy={(s.y / 100) * 820}
            r={s.r}
            fill="#fdfdfd"
            style={{ ["--sn-dur" as string]: s.dur, ["--sn-delay" as string]: s.delay }}
          />
        ))}

        {/* Moon + halo */}
        <circle className="sn-glow" cx="372" cy="188" r="92" fill="url(#sn-moon-halo)" />
        <circle cx="372" cy="188" r="47" fill="url(#sn-moon)" />
        <circle cx="356" cy="176" r="9" fill="#e7cf7f" opacity="0.45" />
        <circle cx="392" cy="204" r="6" fill="#e7cf7f" opacity="0.4" />
        <circle cx="384" cy="170" r="4" fill="#e7cf7f" opacity="0.45" />

        {/* Ground: rolling snow drifts */}
        <path
          d="M0 648 C 120 608, 200 678, 320 640 C 400 614, 440 660, 480 640 L 480 820 L 0 820 Z"
          fill="url(#sn-snow)"
        />
        <path d="M0 704 C 140 674, 260 728, 380 698 C 430 685, 460 710, 480 700 L 480 820 L 0 820 Z" fill="#eaf2fb" />

        {/* Snow-dusted pines */}
        {[
          { x: 58, s: 1.05 },
          { x: 142, s: 0.74 },
          { x: 432, s: 0.92 },
        ].map((p) => (
          <g key={p.x} transform={`translate(${p.x} 676) scale(${p.s})`}>
            <path d="M0 0 L-22 0 L0 -38 L20 0 Z" fill="#0f3a27" />
            <path d="M0 -22 L-18 12 L18 12 Z" fill="#14472f" />
            <path d="M-22 0 L0 -38 L-7 -18 L-11 -2 Z" fill="#f4f9ff" opacity="0.78" />
            <rect x="-3" y="10" width="6" height="12" fill="#4a3220" />
          </g>
        ))}

        {/* North Pole */}
        <g transform="translate(240 560)">
          <g className="sn-glow">
            <circle cx="0" cy="-14" r="20" fill="#ffe9b0" opacity="0.3" filter="url(#sn-soft)" />
            <path
              d="M0 -30 l3.3 7.8 8.4 0.7 -6.4 5.5 2.1 8.2 -7.4 -4.5 -7.4 4.5 2.1 -8.2 -6.4 -5.5 8.4 -0.7 z"
              fill="#ffdf7a"
              filter="url(#sn-glow-red)"
            />
          </g>
          <rect x="-5.5" y="-6" width="11" height="120" rx="5.5" fill="#f7f4ee" />
          {[0, 20, 40, 60, 80, 100].map((y) => (
            <rect key={y} x="-5.5" y={-6 + y} width="11" height="10" fill="#c1121f" transform="skewY(-20)" opacity="0.95" />
          ))}
          <rect x="-5.5" y="-6" width="11" height="120" rx="5.5" fill="none" stroke="#c9d6e6" strokeWidth="0.6" />
          <g transform="translate(0 30)">
            <rect x="-46" y="-10" width="92" height="20" rx="3" fill="#14472f" stroke="#e0b84a" strokeWidth="1.1" />
            <text x="0" y="4.5" textAnchor="middle" fontSize="10" fontWeight="700" letterSpacing="0.6" fill="#f7f4ee">
              NORTH POLE
            </text>
          </g>
        </g>
      </svg>

      {/* Flying sleigh + reindeer — HTML overlay so it reliably arcs across */}
      <div className="sn-sleigh absolute left-0 top-[13%] w-[64%] max-w-[420px]">
        <div className="sn-sleigh-bob">
          <svg viewBox="0 0 360 150" className="w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="sn-gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f6df93" />
                <stop offset="48%" stopColor="#e0b24a" />
                <stop offset="100%" stopColor="#b8831f" />
              </linearGradient>
              <filter id="sn-warm" x="-40%" y="-80%" width="180%" height="260%">
                <feDropShadow dx="0" dy="0" stdDeviation="2.2" floodColor="#ffd27a" floodOpacity="0.5" />
              </filter>
              <filter id="sn-sant" x="-70%" y="-120%" width="240%" height="320%">
                <feDropShadow dx="0" dy="1" stdDeviation="1.4" floodColor="#000" floodOpacity="0.45" />
              </filter>
              <radialGradient id="sn-nose" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ff9a9e" />
                <stop offset="55%" stopColor="#ff2d35" />
                <stop offset="100%" stopColor="#c70b12" />
              </radialGradient>
              <filter id="sn-noseglow" x="-150%" y="-150%" width="400%" height="400%">
                <feGaussianBlur stdDeviation="2.2" />
              </filter>
              <g id="sn-deer" fill="#241207">
                <path d="M4 20 C 5 13, 14 11, 23 12 C 30 12.6, 35 14, 38 18 C 35 21, 29 22, 22 21.6 C 14 21.2, 6 23, 4 20 Z" />
                <path d="M4 17 l-3 -3" stroke="#241207" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M34 16 C 39 11, 42 7, 43 2 C 45.5 3, 46.5 6.5, 45 10 C 43.5 13.5, 40 16.5, 37 18 Z" />
                <path d="M43 2.5 C 47 1, 50 1.5, 50.5 4 C 50 6, 47 6.5, 44 6 Z" />
                <path
                  d="M43 3 C 41 -2, 38 -4, 35 -5 M43 3 C 45 -2, 48 -4, 51 -4 M47 1 C 47 -2, 48 -4, 49.5 -5"
                  stroke="#241207"
                  strokeWidth="1.5"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M11 21 C 7 27, 4 32, 1 35 M17 21 C 16 27, 17 32, 20 36 M29 21 C 28 26, 26 31, 23 35 M35 20 C 37 25, 40 29, 44 32"
                  stroke="#241207"
                  strokeWidth="2.3"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
              {/* sleigh + Santa, drawn facing left; flipped to face right at use-time */}
              <g id="sn-sleigh-art">
                <path
                  d="M-10 54 C 2 60, 80 60, 88 52"
                  stroke="url(#sn-gold)"
                  strokeWidth="4.4"
                  fill="none"
                  strokeLinecap="round"
                  filter="url(#sn-warm)"
                />
                <g filter="url(#sn-warm)">
                  <path d="M-6 46 C -10 32, -2 26, 10 26 L 74 26 C 86 26, 90 34, 86 46 C 62 52, 8 52, -2 48 Z" fill="url(#sn-gold)" />
                  <path d="M-6 46 C -32 42, -36 12, -12 7 C -1 5, 5 14, -3 23 C -7 16, -16 16, -16 25 C -16 34, -9 39, -6 46 Z" fill="url(#sn-gold)" />
                  <path d="M-18 18 C -13 13, -5 15, -8 23 C -11 17, -17 18, -15 23" fill="none" stroke="#8a5f17" strokeWidth="1.5" />
                  <path d="M0 42 C 28 38, 56 39, 84 41" stroke="#8a5f17" strokeWidth="1.4" fill="none" opacity="0.7" />
                </g>
                <path d="M2 28 C 22 24, 56 24, 76 28 L 74 36 C 52 32, 24 32, 4 36 Z" fill="#b00e18" />
                <g filter="url(#sn-sant)">
                  <path d="M32 20 C 25 7, 18 1, 12 -3" stroke="#c1121f" strokeWidth="7.5" fill="none" strokeLinecap="round" />
                  <path d="M34 20 C 41 8, 48 2, 54 -2" stroke="#c1121f" strokeWidth="7.5" fill="none" strokeLinecap="round" />
                  <circle cx="11" cy="-4" r="5" fill="#f7f4ee" />
                  <circle cx="55" cy="-3" r="5" fill="#f7f4ee" />
                  <path d="M19 32 C 17 17, 29 9, 41 10 C 53 11, 59 19, 55 32 C 45 37, 29 37, 19 32 Z" fill="#c1121f" />
                  <path d="M20 30 C 31 34, 45 34, 54 30" stroke="#f7f4ee" strokeWidth="3.2" fill="none" />
                  <path d="M21 26 C 31 29, 45 29, 53 26" stroke="#3a0a0d" strokeWidth="2.6" fill="none" />
                  <rect x="34" y="23.5" width="6.4" height="5.2" rx="1.1" fill="#e8c15a" />
                  <circle cx="33" cy="8" r="9.4" fill="#f6c9a8" />
                  <circle cx="29.5" cy="7" r="1.5" fill="#2a1a12" />
                  <circle cx="28" cy="11.5" r="2.4" fill="#e79a86" opacity="0.6" />
                  <circle cx="24.5" cy="9.5" r="2" fill="#f0b48f" />
                  <path d="M21 9 C 18 29, 47 29, 45 7 C 45 17, 41 25, 33 26 C 24 27, 21 19, 21 9 Z" fill="#f7f4ee" />
                  <path d="M23 10 C 27 15, 31 15, 33 12 C 35 15, 39 15, 43 10" stroke="#f7f4ee" strokeWidth="3.2" fill="none" strokeLinecap="round" />
                  <path d="M20 5 C 23 -7, 45 -9, 53 1 C 47 4, 30 6, 25 10 C 22 10, 20 8, 20 5 Z" fill="#c1121f" />
                  <path d="M19.5 6.5 C 26 3, 40 2.5, 49 5" stroke="#f7f4ee" strokeWidth="3.4" fill="none" strokeLinecap="round" />
                  <circle cx="54" cy="-1" r="4.2" fill="#f7f4ee" />
                </g>
              </g>
            </defs>

            {/* magic trail — behind the sleigh (left) */}
            <path
              d="M-20 92 C 34 84, 78 94, 110 88"
              stroke="#fff0c6"
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
              opacity="0.3"
              filter="url(#sn-warm)"
            />
            {/* sleigh behind (left), flipped to face the direction of travel */}
            <use href="#sn-sleigh-art" transform="translate(120 64) scale(-1 1)" />
            {/* reins from the sleigh forward to the team */}
            <path d="M126 74 C 150 66, 180 60, 214 58" stroke="#6a4a2a" strokeWidth="1.8" fill="none" opacity="0.9" />
            {/* reindeer IN FRONT (right), facing forward, pulling */}
            <g filter="url(#sn-warm)">
              <use href="#sn-deer" transform="translate(170 72)" />
              <use href="#sn-deer" transform="translate(210 66) scale(1.02)" />
              <use href="#sn-deer" transform="translate(250 60) scale(1.04)" />
              <use href="#sn-deer" transform="translate(292 54) scale(1.06)" />
            </g>
            {/* Rudolph's glowing nose on the lead reindeer */}
            <circle className="sn-rudolph" cx="347" cy="60" r="5" fill="url(#sn-nose)" opacity="0.65" filter="url(#sn-noseglow)" />
            <circle cx="347" cy="60" r="3" fill="url(#sn-nose)" />
          </svg>
        </div>
      </div>

      {/* Drifting snowfall */}
      {flakes.map((f) => (
        <span
          key={f.id}
          className="sn-flake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            filter: f.blur ? `blur(${f.blur}px)` : undefined,
            ["--sn-dur" as string]: f.dur,
            ["--sn-delay" as string]: f.delay,
            ["--sn-drift" as string]: f.drift,
            ["--sn-flake-opacity" as string]: String(f.opacity),
          }}
        />
      ))}

      {/* Soft vignette so overlaid content stays legible */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/25" />
    </div>
  );
}
