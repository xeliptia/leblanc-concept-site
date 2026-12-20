// Exemple 3 bis : galeries sans trou.
// Quand la dernière rangée n'est pas complète, ses photos s'élargissent pour remplir la ligne.
// Une photo devenue très large s'affiche en entier, posée sur une version floue d'elle-même.
(function () {
  var MIN = 220;
  var layout = function (g) {
    var items = Array.prototype.slice.call(g.children).filter(function (el) { return el.tagName === "A"; });
    var n = items.length;
    if (!n) return;
    var cs = getComputedStyle(g);
    var gap = parseFloat(cs.columnGap) || 0;
    var w = g.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var cols = Math.max(1, Math.floor((w + gap) / (MIN + gap)));
    // Peu de photos : on les répartit sur moins de colonnes, sans case vide
    if (n < cols) cols = n;
    // Tailles des rangées ; si la dernière est incomplète, on la rééquilibre avec l'avant-dernière
    var rows = [];
    for (var left = n; left > 0; left -= cols) rows.push(Math.min(cols, left));
    var k = rows.length;
    if (k >= 2 && rows[k - 1] < cols) {
      var both = rows[k - 2] + rows[k - 1];
      rows[k - 2] = Math.ceil(both / 2);
      rows[k - 1] = Math.floor(both / 2);
    }
    var gcd = function (a, b) { return b ? gcd(b, a % b) : a; };
    var unit = rows.reduce(function (m, r) { return m * r / gcd(m, r); }, 1);
    g.style.gridTemplateColumns = "repeat(" + unit + ", minmax(0, 1fr))";
    var cell = (w - gap * (cols - 1)) / cols;
    var rowH = Math.min(cell, 420);
    var i = 0;
    rows.forEach(function (r) {
      var tileW = (w - gap * (r - 1)) / r;
      for (var j = 0; j < r; j++, i++) {
        var a = items[i];
        a.style.gridColumn = "span " + (unit / r);
        a.style.aspectRatio = (tileW / rowH).toFixed(3);
        var wide = tileW / rowH > 1.45;
        a.classList.toggle("is-wide", wide);
        var img = a.querySelector("img");
        if (wide && img) a.style.setProperty("--src", 'url("' + (img.currentSrc || img.src) + '")');
      }
    });
  };
  var all = document.querySelectorAll(".gallery");
  if (!all.length) return;
  var run = function () { all.forEach(layout); };
  if ("ResizeObserver" in window) {
    var ro = new ResizeObserver(function (entries) { entries.forEach(function (e) { layout(e.target); }); });
    all.forEach(function (g) { ro.observe(g); });
  } else {
    window.addEventListener("resize", run);
  }
  run();
  // currentSrc n'est connu qu'une fois l'image chargée
  all.forEach(function (g) { g.querySelectorAll("img").forEach(function (im) { if (!im.complete) im.addEventListener("load", function () { layout(g); }, { once: true }); }); });
})();
