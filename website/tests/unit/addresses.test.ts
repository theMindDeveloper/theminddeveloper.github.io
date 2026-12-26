/** The address of the journal, and every old address that must keep working. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { forwarding, forwards, ours } from '../../scripts/addresses.mjs';
import { capitals } from '../../scripts/finish.mjs';

const entries = [{ slug: 'the-bias', old: 'the_bias.html' }, { slug: 'new' }];

it("turns the studio's address of the journal into the site's, and leaves folders alone", () => {
  expect(ours('href="/journal/" href="/journal/a/?de#b" /^\\/journal\\// [href^=\'/journal/\']')).toBe('href="/largelanguagemind/" href="/largelanguagemind/a/?de#b" /^\\/largelanguagemind\\// [href^=\'/largelanguagemind/\']');
  for (const folder of ['/assets/journal/cells.json', '../journal/journal.js', '@/journal/pages.json', 'src/journal/pages', '/largelanguagemind/']) expect(ours(folder)).toBe(folder);
});

it('leads every old address straight to the real one', () => {
  const { all, capitals: big } = forwards(entries, [{ old: 'was', to: '/brain/is/' }]);
  expect(Object.fromEntries([...all, ...big].map(({ from, to }) => [from, to]))).toEqual({
    'llm/index.html': '/largelanguagemind/',
    'journal/index.html': '/largelanguagemind/',
    'journal/the-bias/index.html': '/largelanguagemind/the-bias/',
    'journal/new/index.html': '/largelanguagemind/new/',
    'largelanguagemind/notes/the_bias.html': '/largelanguagemind/the-bias/',
    'brain/was/index.html': '/brain/is/',
    'LargeLanguageMind/index.html': '/largelanguagemind/',
    'LargeLanguageMind/notes/the_bias.html': '/largelanguagemind/the-bias/',
  });
});

it('writes a page that also leads on without script', () => {
  const page = forwarding('/largelanguagemind/', 'https://theminddev.com');
  expect(page).toContain('<link rel="canonical" href="https://theminddev.com/largelanguagemind/"');
  expect(page).toContain('<meta http-equiv="refresh" content="0; url=/largelanguagemind/">');
  expect(page).not.toContain('<noscript>');
});

it('writes the addresses with capitals only where they do not hit the real ones', () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'capitals-'));
  try {
    expect(capitals(dist, entries, 'https://theminddev.com')).toBe(2);
    expect(fs.readFileSync(path.join(dist, 'LargeLanguageMind/notes/the_bias.html'), 'utf8')).toContain('url=/largelanguagemind/the-bias/');
    expect(capitals(dist, entries, 'https://theminddev.com')).toBe(0); // as on a Mac, where /largelanguagemind/ already answers to that name
  } finally {
    fs.rmSync(dist, { recursive: true });
  }
});
