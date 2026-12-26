/** What browsers and search engines are told about the site, in both languages. Headline and first sentence come from the page itself (scripts/take-over.mjs). */
import words from '../stage/words.json';

export type Language = 'en' | 'de';

const name = 'theMindDev';
/** What a search shows. The words are those of the page: its first sentence, its headline, and what it says about the journal. */
const FOUND = {
  en: { title: 'Mohammad Alhaj (theMindDev), software engineer in Berlin', more: 'I turn ideas into working, usable systems and write Large Language Mind, a public journal about minds and machines.' },
  de: { title: 'Mohammad Alhaj (theMindDev), Softwareentwickler in Berlin', more: 'Aus Ideen mache ich funktionierende, nutzbare Systeme. Mein öffentliches Journal über Mensch und Maschine heißt Large Language Mind.' },
};
const about = (language: Language) => ({
  title: FOUND[language].title,
  description: `${words[language].lead} ${FOUND[language].more}`,
  headline: words[language].headline,
  /** What the share picture shows (scripts/share-picture.mjs) */
  picture: `theminddev.com. ${words[language].headline}. ${language === 'de' ? 'Ein Zeichen, ausgeschnitten aus einem echten Hirnscan.' : 'A mark cut out of a real brain scan.'}`,
});

export const site = { name, en: about('en'), de: about('de') };

/** Where the page stands in each language. */
export const HOME = { en: '/', de: '/de/' };
/** Imprint and privacy. */
export const LEGAL = { en: '/legal/', de: '/de/legal/' };

const german: Record<string, string | undefined> = words.german.site;
/** The few words the site itself adds, in the language of the page. */
export const say = (text: string, language: Language) => (language === 'de' ? (german[text] ?? text) : text);

/** What the scripts say in German, on the page and in the brain. Only a German page carries it, as data; the scripts read it with t(). */
export const spoken = () => JSON.stringify(words.german.scripts).replaceAll('<', '\\u003c');

/** The first sentence of the index of the brain, as the 3D view has it. */
export const INDEX = words.index;
