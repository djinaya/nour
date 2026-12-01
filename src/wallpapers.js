// Fonds d'écran illustrés (SVG 400×800), sans visage ni photo.
const stars = (n, h, seed = 1, col = '#f4eee0') => { let s = '', x = seed; const r = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) s += `<circle cx="${(r() * 400).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(r() * 1.2 + .3).toFixed(2)}" fill="${col}" opacity="${(.3 + r() * .7).toFixed(2)}"/>`; return s; };
const minaret = (x, y, h, w, c) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x - w / 2 - 3}" y="${y - h * .62}" width="${w + 6}" height="4" fill="${c}"/><rect x="${x - w / 2 - 3}" y="${y - h * .9}" width="${w + 6}" height="4" fill="${c}"/><path d="M${x - w / 2 - 1} ${y - h}h${w + 2}l-${w / 2 + 1} -${w * 2.2}z" fill="${c}"/><path d="M${x} ${y - h - w * 2.2}v-8" stroke="${c}" stroke-width="1.5"/>`;
const mosque = (cx, base, s, c) => `<g fill="${c}"><rect x="${cx - 95 * s}" y="${base - 70 * s}" width="${190 * s}" height="${70 * s}"/><path d="M${cx - 55 * s} ${base - 70 * s}a${55 * s} ${62 * s} 0 0 1 ${110 * s} 0z"/><path d="M${cx} ${base - 132 * s}v-${16 * s}" stroke="${c}" stroke-width="${2 * s}"/><circle cx="${cx}" cy="${base - 150 * s}" r="${4 * s}"/>
  <path d="M${cx - 95 * s} ${base - 70 * s}a${26 * s} ${30 * s} 0 0 1 ${52 * s} 0zM${cx + 43 * s} ${base - 70 * s}a${26 * s} ${30 * s} 0 0 1 ${52 * s} 0z"/></g>${minaret(cx - 125 * s, base, 150 * s, 14 * s, c)}${minaret(cx + 125 * s, base, 150 * s, 14 * s, c)}`;
const arches = (y, c, n = 9) => { let s = ''; const w = 400 / n; for (let i = 0; i < n; i++) s += `<path d="M${i * w + 4} ${y + 60}v-34a${w / 2 - 4} ${w / 2} 0 0 1 ${w - 8} 0v34z" fill="${c}"/>`; return s; };

export const WALL = {
  nuit: { n: { fr: 'Désert de nuit', en: 'Desert night', ar: 'ليل الصحراء' }, svg: () => `
    <defs><linearGradient id="w1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071a1c"/><stop offset=".55" stop-color="#0f3a37"/><stop offset=".8" stop-color="#2c5a4a"/><stop offset="1" stop-color="#3b5d45"/></linearGradient>
    <radialGradient id="w1g"><stop offset="0" stop-color="#e5c37a" stop-opacity=".35"/><stop offset="1" stop-color="#e5c37a" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="800" fill="url(#w1)"/>${stars(90, 480, 3)}<circle cx="300" cy="140" r="70" fill="url(#w1g)"/>
    <path d="M300 100a40 40 0 1 0 28 68a32 32 0 1 1 -28 -68z" fill="#f2dfae"/>
    <g opacity=".9">${mosque(110, 600, .55, '#0b2a26')}</g>
    <path d="M0 600C80 560 160 590 230 570S350 540 400 560V800H0z" fill="#1c4438"/><path d="M0 660C90 620 200 660 280 640S370 620 400 630V800H0z" fill="#163a30"/><path d="M0 720C120 690 220 730 400 700V800H0z" fill="#0f2c25"/>` },

  aube: { n: { fr: 'Mosquée à l\'aube', en: 'Mosque at dawn', ar: 'مسجد عند الفجر' }, svg: () => `
    <defs><linearGradient id="w2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1440"/><stop offset=".45" stop-color="#5b2d63"/><stop offset=".7" stop-color="#c4587a"/><stop offset=".86" stop-color="#f2a65a"/><stop offset="1" stop-color="#f7cf8a"/></linearGradient>
    <radialGradient id="w2g"><stop offset="0" stop-color="#ffe3a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe3a8" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="800" fill="url(#w2)"/>${stars(40, 260, 7)}<circle cx="200" cy="690" r="170" fill="url(#w2g)"/>
    <path d="M70 120a26 26 0 1 0 18 44a21 21 0 1 1 -18 -44z" fill="#fbe6c0" opacity=".9"/>
    ${mosque(200, 700, 1.05, '#24122e')}<rect y="700" width="400" height="100" fill="#24122e"/>
    <g opacity=".18" transform="matrix(1 0 0 -0.3 0 910)">${mosque(200, 700, 1.05, '#f2a65a')}</g>` },

  kaaba: { n: { fr: 'La Kaaba', en: 'The Kaaba', ar: 'الكعبة' }, svg: () => `
    <defs><linearGradient id="w3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040a14"/><stop offset=".6" stop-color="#0f2236"/><stop offset="1" stop-color="#2b3c4d"/></linearGradient>
    <radialGradient id="w3g"><stop offset="0" stop-color="#fff2cc" stop-opacity=".45"/><stop offset="1" stop-color="#fff2cc" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="800" fill="url(#w3)"/>${stars(120, 430, 11)}
    <circle cx="200" cy="600" r="240" fill="url(#w3g)"/>
    <g fill="#162636">${arches(500, '#1d3245')}</g><rect y="560" width="400" height="240" fill="#d9d2c2"/>
    <ellipse cx="200" cy="660" rx="185" ry="48" fill="none" stroke="#bfb6a3" stroke-width="2"/><ellipse cx="200" cy="660" rx="140" ry="34" fill="none" stroke="#bfb6a3" stroke-width="1.5"/>
    <path d="M150 640V520l50-16 50 16v120l-50 14z" fill="#0b0b0d"/><path d="M200 504v150" stroke="#1d1d22" stroke-width="1"/>
    <path d="M150 548l50-15 50 15v12l-50-15-50 15z" fill="#c9a24b"/><rect x="212" y="590" width="14" height="40" fill="#c9a24b" opacity=".9"/>
    ${minaret(30, 560, 210, 12, '#e6dfcf')}${minaret(370, 560, 210, 12, '#e6dfcf')}` },

  priere: { n: { fr: 'Femme voilée et mosquée', en: 'Veiled woman & mosque', ar: 'امرأة محجبة ومسجد' }, svg: () => `
    <defs><linearGradient id="w4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1b2e"/><stop offset=".5" stop-color="#25406a"/><stop offset=".78" stop-color="#7d6aa0"/><stop offset="1" stop-color="#d9a7a0"/></linearGradient>
    <radialGradient id="w4g"><stop offset="0" stop-color="#fdf0d0" stop-opacity=".5"/><stop offset="1" stop-color="#fdf0d0" stop-opacity="0"/></radialGradient></defs>
    <rect width="400" height="800" fill="url(#w4)"/>${stars(80, 420, 5)}
    <circle cx="250" cy="200" r="120" fill="url(#w4g)"/><path d="M250 130a70 70 0 1 0 50 120a58 58 0 1 1 -50 -120z" fill="#fbecc6"/>
    <g opacity=".85">${mosque(270, 560, .55, '#2d2a4a')}</g>
    <path d="M0 600C120 560 260 590 400 555V800H0z" fill="#221d3a"/>
    <!-- silhouette de dos : voile et abaya, aucun visage -->
    <g fill="#120f22">
      <path d="M118 508C97 508 87 527 89 550C90 569 83 584 68 597C55 609 49 628 47 652L36 800H200L189 652C187 628 181 609 168 597C153 584 146 569 147 550C149 527 139 508 118 508Z"/>
    </g>
    <path d="M100 540C99 562 92 580 78 594M136 540C137 562 144 580 158 594" stroke="#2a2548" stroke-width="2" fill="none"/>
    <path d="M118 600V800" stroke="#1d1935" stroke-width="2"/>` },

  motif: { n: { fr: 'Motif islamique', en: 'Islamic pattern', ar: 'زخرفة إسلامية' }, svg: () => `
    <defs><linearGradient id="w5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#062420"/><stop offset="1" stop-color="#0f3d35"/></linearGradient>
    <pattern id="w5p" width="80" height="80" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#e5c37a" stroke-opacity=".38" stroke-width="1.3">
        <path d="M40 10l8.3 21.7L70 40l-21.7 8.3L40 70l-8.3-21.7L10 40l21.7-8.3z"/><rect x="19" y="19" width="42" height="42" transform="rotate(45 40 40)"/><rect x="19" y="19" width="42" height="42"/>
        <path d="M0 0l10 10M80 0l-10 10M0 80l10-10M80 80l-10-10"/><circle cx="40" cy="40" r="6"/></g></pattern>
    <radialGradient id="w5v" cx=".5" cy=".35" r=".8"><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".65"/></radialGradient></defs>
    <rect width="400" height="800" fill="url(#w5)"/><rect width="400" height="800" fill="url(#w5p)"/><rect width="400" height="800" fill="url(#w5v)"/>` },

  lanternes: { n: { fr: 'Lanternes du Ramadan', en: 'Ramadan lanterns', ar: 'فوانيس رمضان' }, svg: () => {
    const lan = (x, len, s, hue) => `<path d="M${x} 0v${len}" stroke="#c9a24b" stroke-width="1"/><g transform="translate(${x} ${len}) scale(${s})">
      <circle cy="40" r="46" fill="${hue}" opacity=".18"/><path d="M-6 0h12l4 8h-20z" fill="#c9a24b"/><path d="M-16 8h32l6 18h-44z" fill="#b8913e"/>
      <path d="M-20 26h40l-6 50h-28z" fill="${hue}" opacity=".85"/><path d="M-20 26h40l-6 50h-28z" fill="none" stroke="#c9a24b" stroke-width="2.5"/><path d="M0 26v50M-10 26l3 50M10 26l-3 50" stroke="#c9a24b" stroke-width="1.5"/>
      <path d="M-16 76h32l-6 12h-20z" fill="#b8913e"/><circle cy="94" r="3" fill="#c9a24b"/></g>`;
    return `<defs><linearGradient id="w6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160d2b"/><stop offset=".7" stop-color="#2c1848"/><stop offset="1" stop-color="#3d2350"/></linearGradient></defs>
    <rect width="400" height="800" fill="url(#w6)"/>${stars(70, 800, 9)}
    <path d="M320 520a60 60 0 1 0 42 102a50 50 0 1 1 -42 -102z" fill="#f6dfa6" opacity=".9"/>
    ${lan(60, 120, 1.1, '#ffb347')}${lan(150, 60, .8, '#ffd27a')}${lan(250, 160, 1.3, '#ff9a4a')}${lan(345, 90, .9, '#ffc65c')}
    <g opacity=".8">${mosque(140, 800, .6, '#0f0820')}</g>`; } },

  medine: { n: { fr: 'Médine au crépuscule', en: 'Madinah at dusk', ar: 'المدينة عند الغروب' }, svg: () => {
    const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#0e1f18"><path d="M-3 0c2-40 4-80 0-120h6c-4 40-2 80 0 120z"/>${[-60, -25, 15, 50, 85, 130, 165].map(a => `<path d="M0 -120q${Math.cos(a * Math.PI / 180) * 30} ${-10 + Math.sin(a * Math.PI / 180) * 10} ${Math.cos(a * Math.PI / 180) * 60} ${25 + Math.sin(a * Math.PI / 180) * 20}q${-Math.cos(a * Math.PI / 180) * 25} -15 ${-Math.cos(a * Math.PI / 180) * 60} -25z"/>`).join('')}</g>`;
    return `<defs><linearGradient id="w7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14263d"/><stop offset=".55" stop-color="#3f5a7a"/><stop offset=".8" stop-color="#e0956a"/><stop offset="1" stop-color="#f3c27e"/></linearGradient></defs>
    <rect width="400" height="800" fill="url(#w7)"/>${stars(50, 300, 13)}
    <rect x="80" y="560" width="240" height="140" fill="#e8dcc6"/><path d="M150 560a50 58 0 0 1 100 0z" fill="#2f8f5b"/><rect x="198" y="490" width="4" height="14" fill="#d4af37"/><circle cx="200" cy="486" r="4" fill="#d4af37"/>
    ${arches(600, '#c9b998', 8).replace(/fill="#c9b998"/g, 'fill="#c9b998" opacity=".8"')}
    ${minaret(60, 700, 260, 14, '#efe6d4')}${minaret(340, 700, 260, 14, '#efe6d4')}
    <rect y="700" width="400" height="100" fill="#1a2a22"/>${palm(20, 760, 1.2)}${palm(385, 770, 1.3)}${palm(110, 790, .9)}`; } }
};
