// Variante « fond photo » : derrière la page, les vraies photos du magasin et des chantiers.
// Elles passent en fondu de l'une à l'autre pendant le défilement, avec un léger zoom lent,
// adoucies (flou léger, assombries) pour que le texte reste lisible.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
  var P = "assets/img/photos/";

  // Photos de chaque page, dans l'ordre où elles apparaissent en descendant
  // Peu de photos : une seule par page produit, trois sur l'accueil
  var parcours = ["../fonds/salle-de-bain-1.jpg", "../fonds/chauffage-1.jpg", "../fonds/vasque.jpg"];
  var pages = {
    "salle-de-bain": ["../fonds/salle-de-bain-1.jpg"],
    "chauffage": ["../fonds/chauffage-1.jpg"],
    "ventilation": ["../fonds/ventilation-1.jpg"],
    "tuyauteries": ["../fonds/tuyauterie-1.jpg"],
    "traitement-de-l-eau": ["../fonds/eau-1.jpg"],
    "jardinage": ["../fonds/jardin-1.jpg"],
    "leblanc-sanitaire-mettet": ["../fonds/chantier-1.jpg"],
    "contact": ["../fonds/salle-de-bain-2.jpg"]
  };
  var path = location.pathname.split("/").pop() || "index.html";
  var list = parcours;
  Object.keys(pages).forEach(function (k) { if (path.indexOf(k) === 0) list = pages[k]; });
  if (/^(mentions|conditions|confidentialite|politique)/.test(path)) list = pages.contact;

  var scene = document.createElement("div");
  scene.className = "scene scene--photo";
  scene.setAttribute("aria-hidden", "true");
  var layers = list.map(function (src, i) {
    var d = document.createElement("div");
    d.className = "scene__ph";
    d.style.backgroundImage = "url(" + P + src + ")";
    d.style.opacity = i === 0 ? "1" : "0";
    scene.appendChild(d);
    return d;
  });
  document.body.insertBefore(scene, document.body.firstChild);

  var VH = window.innerHeight;
  var update = function () {
    // Menu ouvert : la page est figée derrière, inutile de recalculer le fond
    if (document.documentElement.classList.contains("menu-open")) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - VH;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    var f = p * (layers.length - 1);
    layers.forEach(function (el, i) {
      var o = Math.max(0, Math.min(1, 1 - Math.abs(f - i) * 1.25));
      el.style.opacity = o.toFixed(3);
      if (!reduce && o > 0) {
        // Zoom lent et léger glissement : la photo vit sans distraire
        var local = f - i; // de -1 à 1 pendant son passage
        var s = 1.12 - (local + 1) * 0.04;
        el.style.transform = "translate3d(0," + (local * -3).toFixed(2) + "%,0) scale(" + s.toFixed(3) + ")";
      }
    });
  };

  var ticking = false;
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; raf(function () { ticking = false; update(); }); } }, { passive: true });
  window.addEventListener("resize", function () { VH = window.innerHeight; update(); });
  window.addEventListener("load", update);
  update();
})();
