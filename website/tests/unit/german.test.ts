import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// The German page is made from the English one. Whatever reads the same in both is either a name or a text nobody has translated.
const NAMES = new Set([
  ...['theMindDev', 'theminddev.com', 'Mohammad Alhaj Hussein', 'KRNL0', 'Mindboard', 'SuperHirn', 'Large Language Mind', 'LinkedIn', 'GitHub'],
  ...['EN', 'DE', 'EN, English', 'DE, Deutsch', 'iOS'],
  ...['OpenNeuro', 'CC0', 'MIT', 'WebXR Input Profiles', 'Visible Human Project'],
  'Mohammad Alhaj',
  ...['Start', 'Training'], // the same word in both languages
]);
/** Properties a visitor sees or hears, or that a script says later */
const SAID = /\s(alt|title|placeholder|aria-label|aria-valuetext|aria-description|value|data-(?:value|long|done|address|by-hand|opened))="([^"]*)"/g;
const plain = (text: string) => text.replace(/&nbsp;|&#160;/g, ' ').replace(/&#123;/g, '{').replace(/&#125;/g, '}').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const texts = (file: string) => {
  const html = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->|<(script|style)[\s\S]*?<\/\1>/g, '');
  const said = [...html.matchAll(SAID)].map((one) => one[2]);
  return [...said, ...html.split(/<[^>]*>/)].map(plain).filter((text) => /\p{L}{2}/u.test(text) && !text.includes('@'));
};
const pairs = [
  ...['Header', 'Hero', 'Sections', 'Footer'].map((name) => [`src/stage/${name}.astro`, `src/stage/de/${name}.astro`]),
  ['src/brain/body.html', 'src/brain/body.de.html'],
];

test.each(pairs)('%s has no English left in its German twin', (english, german) => {
  const here = new Set(texts(german));
  expect([...new Set(texts(english))].filter((text) => here.has(text) && !NAMES.has(text))).toEqual([]);
});
