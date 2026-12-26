/** What search engines are told as data (JSON-LD). Only what the pages say themselves or stands in the owner's own profiles: no job title, no award. */
import footer from '../stage/Footer.astro?raw';
import sections from '../stage/Sections.astro?raw';
import { site, type Language } from './site';
import { JOURNAL } from '../../scripts/addresses.mjs';

const found = (text: string, pattern: RegExp, what: string) => {
  const one = pattern.exec(text)?.[1];
  if (!one) throw new Error(`${what} was not found on the page any more: see src/content/data.ts.`);
  return one.replaceAll('&nbsp;', ' ').trim();
};
const link = (host: string) => found(footer, new RegExp(`href="(https://(?:www\\.)?${host}/[^"]+)"`), `The link to ${host}`);

/** The name beside the portrait, and the whole one of the footer and the profiles */
const name = found(sections, /<p class="full">([^<]+)<\/p>/, 'The name beside the portrait');
const whole = found(footer, /class="who">[\s\S]*?<p>([^<]+)<\/p>/, 'The name in the footer');
const portrait = found(sections, /<img class="portrait" src="([^"]+)"/, 'The portrait');
const github = link('github.com').replace(/^(https:\/\/github\.com\/[^/]+).*/, '$1');

const SCHEMA = 'https://schema.org';
const me = (home: URL) => ({ '@id': new URL('/#person', home).href });
/** Enough to know who it is; the front page says more about the same person */
const author = (home: URL) => ({ '@type': 'Person', ...me(home), name, url: new URL('/', home).href });

/** The front page: the site, and the person it is about */
export const website = (home: URL, language: Language, address: string) => ({
  '@context': SCHEMA,
  '@graph': [
    { '@type': 'WebSite', '@id': new URL('/#website', home).href, name: site.name, alternateName: [name, 'theminddev.com'], url: new URL('/', home).href, author: me(home) },
    {
      '@type': 'ProfilePage',
      url: new URL(address, home).href,
      inLanguage: language,
      isPartOf: { '@id': new URL('/#website', home).href },
      mainEntity: {
        ...author(home),
        alternateName: [site.name, github.split('/').at(-1), whole],
        image: new URL(portrait, home).href,
        affiliation: { '@type': 'CollegeOrUniversity', name: 'HTW Berlin' },
        sameAs: [link('linkedin.com'), github],
      },
    },
  ],
});

interface Entry {
  slug: string;
  headline: string;
  description: string;
  dates: string[];
  picture?: string;
}
const journal = (home: URL) => ({ '@type': 'Blog', '@id': new URL(`${JOURNAL}#blog`, home).href, name: 'Large Language Mind', url: new URL(JOURNAL, home).href });
const posting = (home: URL, one: Entry) => ({
  '@type': 'BlogPosting',
  headline: one.headline,
  description: one.description,
  url: new URL(`${JOURNAL}${one.slug}/`, home).href,
  datePublished: one.dates[0],
  dateModified: one.dates.at(-1),
  inLanguage: 'en',
  author: author(home),
  ...(one.picture && { image: new URL(one.picture, home).href }),
});
export const blog = (home: URL, description: string, entries: Entry[]) => ({ '@context': SCHEMA, ...journal(home), description, inLanguage: 'en', author: author(home), blogPost: entries.map((one) => posting(home, one)) });
export const entry = (home: URL, one: Entry) => ({ '@context': SCHEMA, ...posting(home, one), mainEntityOfPage: new URL(`${JOURNAL}${one.slug}/`, home).href, isPartOf: journal(home) });

/** Index > topic > note */
const crumbs = (home: URL, steps: { name: string; to: string }[]) => ({ '@type': 'BreadcrumbList', itemListElement: steps.map(({ name, to }, at) => ({ '@type': 'ListItem', position: at + 1, name, item: new URL(to, home).href })) });
/** A page of the brain: where it stands, and for a note what it is */
export const reading = (home: URL, steps: { name: string; to: string }[], note?: { headline: string; description: string; date?: string }) => ({
  '@context': SCHEMA,
  '@graph': [
    crumbs(home, steps),
    ...(note ? [{ '@type': 'Article', headline: note.headline, description: note.description, inLanguage: 'en', ...(note.date && { datePublished: note.date }), author: author(home), mainEntityOfPage: new URL(steps.at(-1)!.to, home).href }] : []),
  ],
});
