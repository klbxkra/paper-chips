/** RUBY SEVENS — symbol pictures. The files are in ./art; style.css links each class to its file. */
export const SYMBOL_NAMES = {
  en: { seven: 'seven', bar: 'bar', parol: 'parol', bell: 'bell', mango: 'mango', kalamansi: 'kalamansi' },
  tl: { seven: 'siyete', bar: 'bar', parol: 'parol', bell: 'kampana', mango: 'mangga', kalamansi: 'kalamansi' },
};

export const symbolHtml = (name) => `<i class="sym sym-${name}"></i>`;

/** Load every picture now, sharp and blurred, so nothing pops in during the first spin. */
export const loadSymbols = () => Promise.all(Object.keys(SYMBOL_NAMES.en).flatMap((name) => ['', '-blur'].map((kind) => {
  const img = new Image();
  img.src = new URL(`./art/${name}${kind}.webp`, import.meta.url).href;
  return img.decode().catch(() => {});
})));
