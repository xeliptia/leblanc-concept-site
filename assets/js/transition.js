// Exemple 3 bis : la page s'ouvre depuis le lien du menu sur lequel on a cliqué.
// Chargé dans <head>, sans defer, pour être prêt avant le premier affichage.
(function () {
  var data = null;
  try { data = JSON.parse(sessionStorage.getItem("lb-grow")); sessionStorage.removeItem("lb-grow"); } catch (e) {}
  if (!data || Date.now() - data.t > 5000) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var W = window.innerWidth, H = window.innerHeight;
  var px = function (n) { return Math.max(0, Math.round(n)) + "px"; };
  var from = "inset(" + px(data.y) + " " + px(W - data.x - data.w) + " " + px(H - data.y - data.h) + " " + px(data.x) + " round " + px(data.r) + ")";
  var to = "inset(0px 0px 0px 0px round 0px)";
  var timing = { duration: 720, easing: "cubic-bezier(.72,0,.16,1)", fill: "both" };
  var frames = { clipPath: [from, to] };
  var root = document.documentElement;

  // Navigateurs avec transition entre pages : l'ancienne page reste dessous,
  // la nouvelle sort du lien et s'étend jusqu'à remplir l'écran.
  if ("onpagereveal" in window && "CSSViewTransitionRule" in window) {
    window.addEventListener("pagereveal", function (e) {
      if (!e.viewTransition) { root.animate(frames, timing); return; }
      e.viewTransition.ready.then(function () {
        root.animate(frames, Object.assign({ pseudoElement: "::view-transition-new(root)" }, timing));
      });
    }, { once: true });
    return;
  }
  // Autres navigateurs : la nouvelle page s'ouvre depuis la place du lien
  root.style.clipPath = from;
  var start = function () { root.animate(frames, timing).onfinish = function () { root.style.clipPath = ""; }; };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true }); else start();
})();
