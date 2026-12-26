/** The pages of the brain without 3D: what scripts/brain-pages.mjs makes of the notes. */
import { describe, expect, it } from 'vitest';
import { brain, tree } from '../../scripts/brain-pages.mjs';

const say = (text: string) => text;
const note = (id: string, more = {}) => ({ id, title: `The ${id}`, topic: 'ml', size: 1, links: [], line: `About ${id}`, kind: 'note', file: id, ...more });
const texts: Record<string, { html: string; back?: string[] }> = {
  heart: { html: '<h2 id="way">A <em>way</em></h2><p><a href="#note-tree/top">t</a> <a href="#note-bias/one">b</a> <a href="#note-start">s</a> <a href="#note-topic/ml">c</a> <a href="#note-gone">gone</a> <a href="#way">w</a></p>', back: ['far'] },
  'topic-ml': { html: '<p>Words</p>' },
};
const made = (language: 'en' | 'de' = 'en') =>
  brain(language, {
    list: {
      index: { id: 'index' },
      topics: [
        { id: 'ml', name: 'Learning', centre: 'tree', file: 'topic-ml' },
        { id: 'me', name: 'Me', file: 'topic-me' },
        { id: 'nets', name: 'Nets', parent: 'ml' },
        { id: 'empty', name: 'Empty' },
      ],
      notes: [
        note('heart', { size: 2, links: ['tree', 'far'] }),
        note('tree', { short: 'Tree' }),
        note('bias', { kind: 'entry', link: '/largelanguagemind/the-bias/', topic: 'me' }),
        note('start', { kind: 'page', link: '/#start', topic: 'me' }),
        note('far', { topic: 'nets' }),
        note('old-part', { kind: 'part' }),
      ],
      moved: { before: 'heart', lost: 'nowhere' },
    },
    text: (file) => texts[file ?? ''] ?? { html: '' },
  });

describe('the pages of the brain', () => {
  it('gives every note a page, but not an entry, the main page or a part of a text', () => {
    expect(made().pages.map(({ id }) => id)).toEqual(['tree', 'heart', 'far']);
  });
  it('orders the categories as the brain does, and leaves an empty one out', () => {
    expect(made().walk.map(({ topic, deep }) => [topic.id, deep])).toEqual([['ml', false], ['nets', true], ['me', false]]);
    expect(tree([{ id: 'a', name: 'A', parent: 'nowhere' }]).length).toBe(1);
  });
  it('leads every link to a real address', () => {
    const { page } = made();
    const links = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map(([, to]) => to);
    expect(links(page(texts.heart.html, say))).toEqual(['/brain/tree/#top', '/largelanguagemind/the-bias/#one', '/#start', '/brain/topic/ml/', '#way']);
    expect(page(texts.heart.html, say)).toContain(' gone ');
    expect(links(made('de').page(texts.heart.html, say))).toEqual(['/brain/tree/#top', '/largelanguagemind/the-bias/?de#one', '/de/#start', '/brain/topic/ml/', '#way']);
  });
  it('says on a German page that a note is English', () => {
    const { walk } = made('de');
    expect(walk.find(({ topic }) => topic.id === 'nets')!.rows).toEqual([{ to: '/brain/far/', name: 'The far', line: 'About far', lang: 'en' }]);
  });
  it('names each neighbour once', () => {
    const all = made();
    const { joined, mentioned } = all.around(all.pages.find(({ id }) => id === 'heart')!);
    expect(joined.map(({ name }) => name)).toEqual(['Tree', 'The bias', 'The start']);
    expect(mentioned.map(({ name }) => name)).toEqual(['The far']);
  });
  it('keeps an old address only while its note is there', () => {
    expect(made().moved).toEqual([{ old: 'before', to: '/brain/heart/' }]);
  });
  it('keeps from search engines what has hardly any words', () => {
    const all = made();
    expect(all.topics.filter(all.quietTopic).map(({ id }) => id)).toEqual(['nets', 'me']);
    texts.tree = { html: `<p>${'word '.repeat(80)}</p>` };
    texts.far = { html: `<p>${'word '.repeat(79)}</p>` };
    expect(all.pages.filter(all.quietNote).map(({ id }) => id)).toEqual(['heart', 'far']);
  });
  it('lists the headings, and opens a picture without script', () => {
    const { headings, page } = made();
    expect(headings(texts.heart.html)).toEqual([{ to: '#way', name: 'A way', deep: false }]);
    const html = page('<figure><img src="/brain/pinned/notes/pictures/a.svg" width="1200" height="600" alt="A"></figure>', say);
    expect(html).toBe('<figure class="wide"><a class="see" href="/brain/pinned/notes/pictures/a.svg" style="--ratio:2.0000;--most:1200px"><img src="/brain/pinned/notes/pictures/a.svg" width="1200" height="600" alt="A"></a></figure>');
  });
});
