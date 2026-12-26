// A page at an old address leads on with this, so that a link to a chapter still ends there: #section-3 stays #section-3, and what stands behind "?" stays too.
// Without script the page leads on by itself, but forgets the chapter; so the rest of it is not read here. Used by src/pages/[...old].ts and public/krnl0/.
(function () {
  var to = document.querySelector('link[rel=canonical]').getAttribute('data-to');
  var part = { '#notes': '#entries', '#atlas': '#lenses' }[location.hash] || location.hash;
  window.stop();
  location.replace(to + (to.indexOf('?') < 0 ? location.search : '') + part);
})();
