// The small pages: a wrong address (/404.html) and imprint and privacy (/legal/). Menu, picture sources, and EN DE without loading the page anew.
// Both can be read without it.
(function () {
  var root = document.documentElement;
  var held = null; // the body in the other language, as a <template>
  root.classList.add('script');

  // A wrong address says little about the language: ?de or ?en, then /de/ at its start, then the language of the browser
  var ask = new URLSearchParams(location.search);
  var german = ask.has('de') || (!ask.has('en') && (/^\/de(\/|$)/.test(location.pathname) || /^de\b/i.test(navigator.language)));
  var lost = false;
  if (german && root.lang === 'en') root.setAttribute('data-wait', ''); // small moment without a picture instead of a change that is seen
  addEventListener('DOMContentLoaded', function () {
    held = document.querySelector('body > template[data-title]');
    lost = !!held;
    if (lost && german) turn();
    root.removeAttribute('data-wait');
  });

  /** The page and the held one change places. */
  function turn() {
    var now = [].filter.call(document.body.childNodes, function (one) { return one !== held; });
    var next = [].slice.call(held.content.childNodes);
    var lang = root.lang;
    var title = document.title;
    now.forEach(function (one) { held.content.appendChild(one); });
    document.body.prepend.apply(document.body, next);
    root.lang = held.lang;
    document.title = held.dataset.title;
    held.lang = lang;
    held.dataset.title = title;
  }
  /** Another page, made ready to change places with this one. */
  async function fetched(link) {
    var answer = await fetch(link.pathname);
    if (!answer.ok) throw Error(answer.status);
    var page = new DOMParser().parseFromString(await answer.text(), 'text/html');
    var made = document.createElement('template');
    made.lang = page.documentElement.lang;
    made.dataset.title = page.title;
    made.content.append.apply(made.content, page.body.childNodes);
    return made;
  }

  document.addEventListener('click', async function (event) {
    var at = function (what) { return event.target.closest(what); };
    var menu = document.querySelector('dialog.ways-all');
    var sheet = document.querySelector('dialog.sheet');
    var link = at('.lang a');
    if (link) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      // A note is English only: DE is a way to another page there
      if (!held && link.hreflang !== root.lang && !document.querySelector('link[rel=alternate][hreflang=' + link.hreflang + ']')) return;
      event.preventDefault();
      if (link.hreflang === root.lang) return;
      try {
        held = held || (await fetched(link));
      } catch (e) {
        location.assign(link.href + location.hash);
        return;
      }
      if (link.hreflang === root.lang) return; // pressed twice
      var open = menu.open;
      var y = scrollY;
      var to = link.pathname; // once it has left the page, a link no longer knows its address
      if (open) menu.close();
      root.setAttribute('data-turned', ''); // nothing plays a second time
      turn();
      history.replaceState(history.state, '', (lost ? location.pathname + '?' + root.lang : to) + location.hash);
      if (open) document.querySelector('dialog.ways-all').showModal();
      scrollTo({ top: y, behavior: 'instant' });
      var same = document.querySelector((open ? '.ways-all' : '.top') + ' .lang a[hreflang=' + root.lang + ']');
      if (same) same.focus({ preventScroll: true });
    } else if (at('.top .menu')) menu.showModal();
    else if (at('.ways-all button, .ways-all a')) menu.close();
    else if (at('[data-sources]')) sheet.showModal();
    else if (sheet && sheet.open && (event.target === sheet || at('.sheet button'))) sheet.close();
  });
})();
