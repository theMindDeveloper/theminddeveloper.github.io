// /brain/ holds the 3D brain and, as plain HTML, an index of everything in it. This shows the brain before anything is drawn, so that the index never flashes up;
// if one of its scripts cannot be loaded, the index comes back. The brain itself says when it cannot draw, and then shows its own list.
(function () {
  var root = document.documentElement;
  if (!(window.CSS && CSS.supports && CSS.supports('height', '1svh') && 'noModule' in document.createElement('script'))) return;
  root.classList.add('three');
  addEventListener('error', function (event) {
    if (event.target && event.target.tagName === 'SCRIPT' && !('ready' in root.dataset)) root.classList.remove('three');
  }, true);
})();
