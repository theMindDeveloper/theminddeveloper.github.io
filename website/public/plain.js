// The plain page, the one that is also shown without script, stands in for the moving one in three cases:
// a browser without the newest parts the stage is built on (Safari before 16, Chrome and Edge before 110, Firefox before 115; studio/tasks/browsers/versions.md);
// a window too small for a screen of the stage, as a page enlarged to 400 % has it;
// a script that cannot be loaded or run before the stage stands.
// Then <html data-plain> is set. src/scripts/arrange.js, the first script of the page, looks at it and stops the rest.
(function () {
  var root = document.documentElement;
  var done = false;
  var wide = innerWidth;
  // Safari loads a page that is opened from another app or in the background without a window: its size is 0 until somebody sees it. That is no small window, it is none yet
  function known() {
    return innerWidth > 0 && innerHeight > 0;
  }
  // 280 x 653, the outer screen of a folding phone, still has room for the stage; the same width on a short window has not
  function small() {
    if (!known()) return false;
    return innerWidth < 260 || innerHeight < 260 || (innerWidth < 300 && innerHeight < 600) || (innerWidth < 481 && innerHeight < 400);
  }
  function plain() {
    if (done) return;
    done = true;
    root.setAttribute('data-plain', '');
    var sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = '/plain.css';
    document.head.appendChild(sheet);
  }
  var old = !(window.CSS && CSS.supports && CSS.supports('height', '1svh') && [].toReversed && window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype.roundRect);
  // Without cascade layers (Safari before 15.4, Chrome before 99, Firefox before 97) the browser skips the whole style file of the page; plain.css then brings the few basics along.
  if (!window.CSSLayerBlockRule) root.setAttribute('data-bare', '');
  var seen = known();
  var tight = small();
  if (old || tight) plain();
  // Enlarging changes the width; the keyboard of a phone changes only the height and must not load anything anew.
  addEventListener('resize', function () {
    if (old || !known() || (seen && innerWidth === wide)) return;
    seen = true;
    wide = innerWidth;
    if (small() !== tight) location.reload();
  });
  addEventListener('error', function (event) {
    var broken = event.target && event.target.tagName === 'SCRIPT';
    if (done || root.getAttribute('data-stands') !== null || root.getAttribute('data-ready') !== null || !(broken || event.error)) return;
    plain();
  }, true);
})();
