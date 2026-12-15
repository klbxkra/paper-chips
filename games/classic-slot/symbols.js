/** PERYA 7s — symbol drawings. Flat shapes on a 100 × 100 grid. */

const point = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180;
  return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
};
const star = (cx, cy, outer, inner) =>
  `M${Array.from({ length: 10 }, (_, i) => point(cx, cy, i % 2 ? inner : outer, -90 + i * 36)).join('L')}Z`;

// A cut kalamansi: eight orange wedges inside a green peel
const wedges = Array.from({ length: 8 }, (_, i) => {
  const a = i * 45;
  return `<path d="M${point(50, 52, 5, a + 22.5)}L${point(50, 52, 29, a + 4)}A29 29 0 0 1 ${point(50, 52, 29, a + 41)}Z"/>`;
}).join('');

const tassel = (x, color) => `
  <path d="M${x} 74V82" stroke="#8a5a00" stroke-width="3"/>
  <path d="M${x - 5} 82h10l3 14h-16z" fill="${color}"/>`;

const ART = {
  kalamansi: `
    <path d="M62 16C70 2 88 4 92 8 86 20 74 24 62 16Z" fill="#2c9a4b"/>
    <circle cx="50" cy="52" r="41" fill="#2f8f3e"/>
    <circle cx="50" cy="52" r="35" fill="#fff0bd"/>
    <g fill="#f99a1c">${wedges}</g>`,
  mango: `
    <g transform="rotate(38 50 54)">
      <path d="M50 6C70 6 79 26 77 50 75 78 64 98 46 98 28 98 20 80 24 56 28 30 34 6 50 6Z" fill="#ffc21f"/>
      <path d="M50 6C70 6 79 26 77 50 75 78 64 98 46 98 60 84 66 66 66 46 66 28 60 12 50 6Z" fill="#ee5f2b"/>
      <path d="M40 24C35 34 32 46 32 58" fill="none" stroke="#fff0b3" stroke-width="6" stroke-linecap="round"/>
    </g>
    <path d="M78 22 84 10" stroke="#6b4423" stroke-width="5" stroke-linecap="round"/>
    <path d="M78 18C62 18 50 10 46 2 62-2 76 4 78 18Z" fill="#2c9a4b"/>`,
  bell: `
    <path d="M42 14a8 8 0 0 1 16 0" fill="none" stroke="#a86a00" stroke-width="5"/>
    <circle cx="50" cy="86" r="10" fill="#a86a00"/>
    <path d="M50 12C28 12 26 34 25 48 24 62 16 66 12 78H88C84 66 76 62 75 48 74 34 72 12 50 12Z" fill="#ffc72c"/>
    <path d="M56 12C73 15 74 35 75 48 76 62 84 66 88 78H66C68 56 68 30 56 12Z" fill="#e29200"/>
    <path d="M36 30C34 38 34 46 33 54" fill="none" stroke="#fff3c4" stroke-width="5" stroke-linecap="round"/>
    <rect x="8" y="73" width="84" height="10" rx="5" fill="#c67c00"/>`,
  parol: `
    ${tassel(27, '#17a59c')}${tassel(73, '#17a59c')}
    <circle cx="50" cy="44" r="36" fill="none" stroke="#17a59c" stroke-width="6"/>
    <path d="${star(50, 44, 42, 17)}" fill="#d8342b" stroke="#fff4d9" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="${star(50, 44, 22, 9)}" fill="#ffb81c"/>`,
  bar: `
    <rect x="4" y="24" width="92" height="52" rx="9" fill="#14234a"/>
    <rect x="9" y="29" width="82" height="42" rx="6" fill="none" stroke="#ffb81c" stroke-width="3.5"/>
    <g fill="none" stroke="#fff4d9" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
      <path d="M21 38V62H28A6.5 6.5 0 0 0 28 50H21H27A6 6 0 0 0 27 38Z"/>
      <path d="M42 62 50 38 58 62M45.5 55H54.5"/>
      <path d="M68 62V38H75A7 7 0 0 1 75 51H68M74 51 80 62"/>
    </g>`,
  seven: `
    <path d="M14 12H88V30C68 48 58 66 56 92H30C33 68 44 50 60 36H32V48H14Z" fill="#d8342b" stroke="#7d120c" stroke-width="5" stroke-linejoin="round"/>
    <path d="M22 20H80" stroke="#ffb0a8" stroke-width="5" stroke-linecap="round"/>`,
};

export const SYMBOL_NAMES = {
  en: { seven: 'seven', bar: 'bar', parol: 'parol', bell: 'bell', mango: 'mango', kalamansi: 'kalamansi' },
  tl: { seven: 'siyete', bar: 'bar', parol: 'parol', bell: 'kampana', mango: 'mangga', kalamansi: 'kalamansi' },
};

export const symbolSvg = (name) => `<svg viewBox="0 0 100 100" aria-hidden="true">${ART[name]}</svg>`;
