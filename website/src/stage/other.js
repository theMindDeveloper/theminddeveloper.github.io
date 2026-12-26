// The page in the other language, for the switch EN DE (language.js): the other page of the site, with its words in the same order as here (src/scripts/arrange.js).
export async function other(link) {
  const answer = await fetch(link.pathname);
  if (!answer.ok) throw Error(link.pathname + ' ' + answer.status);
  const page = new DOMParser().parseFromString(await answer.text(), 'text/html');
  page.querySelector('.stage').append(...page.querySelectorAll('main > section > .words'));
  return { page, words: JSON.parse(page.getElementById('german')?.textContent ?? '{}') };
}
