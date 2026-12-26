/** The small pages, as scripts/take-over.mjs has written them, and the stop of a release. */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { gaps, isRelease } from '../../scripts/release.mjs';

const at = (name: string) => path.join(import.meta.dirname, '../../src', name);
const read = (name: string) => fs.readFileSync(at(name), 'utf8');
const files = (folder: string): string[] => fs.readdirSync(at(folder), { recursive: true }).map((name) => `${folder}/${name}`).filter((name) => /\.(html|astro)$/.test(name));

describe('the small pages', () => {
  it('stand in both languages, each in one only', () => {
    for (const name of ['lost', 'legal']) {
      const [en, de] = [read(`small/${name}.html`), read(`small/${name}.de.html`)];
      for (const text of [en, de]) expect(text).not.toMatch(/data-de|small-pages|class="draft"|<!--/);
      const tags = (text: string) => [...text.replace(/\s*<p class="also"[\s\S]*?<\/p>/, '').matchAll(/<(\w+)/g)].map(([, tag]) => tag);
      expect(tags(de)).toEqual(tags(en));
    }
    expect(read('small/legal.de.html')).toContain('<h1>Impressum und Datenschutz</h1>');
  });
  it('lead a German reader to the German pages', () => {
    const links = [...read('small/lost.de.html').matchAll(/href="([^"]+)"/g)].map(([, link]) => link);
    expect(links).toEqual(['/de/', '/de/#brain', '/largelanguagemind/?de', '/de/brain/']);
  });
  it('can be reached from every footer', () => {
    for (const name of ['stage/Footer.astro', ...files('journal/pages')]) expect(read(name), name).toContain('href="/legal/"');
    expect(read('stage/de/Footer.astro')).toContain('href="/de/legal/"');
  });
});

describe('the release', () => {
  it('finds a gap once, and none in a finished text', () => {
    expect(gaps('<p>[[address]]<br>[[address]]</p>')).toEqual(['address']);
    expect(gaps('<p>Berlin [1]</p>')).toEqual([]);
  });
  it('is what GitHub builds, and `pnpm release`', () => {
    expect(isRelease({})).toBe(false);
    expect(isRelease({ RELEASE: '1' })).toBe(true);
    expect(isRelease({ GITHUB_ACTIONS: 'true' })).toBe(true);
  });
});
