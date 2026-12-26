// In the file every screen's words stand inside their own section, so that the page can be read, linked and searched without script.
// With script there is one stage that stands still: it takes the words, in the same order, and the empty sections only give the page its length.
// The first script of the page: where public/plain.js has chosen the plain page, everything after this waits for ever, and the words stay where they are.
if (document.documentElement.hasAttribute('data-plain')) await new Promise(() => {});
const stage = document.querySelector('.stage');
stage.append(...document.querySelectorAll('main > section > .words'));
