// Exemple 3 bis : boutons vivants.
// 1. Élastique : sur une rangée de boutons, le bouton survolé ou touché s'étire vers
//    la souris (l'avant avance, l'arrière suit en s'étirant) puis se recolle aussitôt.
// 2. Confirmation du clic, façon Apple : le bouton ne disparaît jamais.
//    - Ouvrir une autre page : il grandit et reste visible, posé sur le voile, avec un indicateur de chargement.
//    - Aller plus bas dans la page : il rétrécit puis revient.
//    - Appeler, écrire, itinéraire : il pulse en grandissant et confirme.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ELASTIC = ".btn, .nav > a, .sub-toggle, .localnav__links a";
  var PRESS = ".btn, .card, .nav a, .sub-toggle, .sub a, .localnav a, .toc a, .menu-toggle";
  // Menu de téléphone ouvert : les liens sont empilés, l'élastique n'y a pas de sens
  var inMobileMenu = function (el) { return window.innerWidth <= 980 && !!el.closest(".nav"); };
  if (reduce) return;

  // Les éléments élastiques et leurs voisins de rangée
  var all = Array.prototype.slice.call(document.querySelectorAll(ELASTIC));
  all.forEach(function (el) { el.classList.add("elastic"); });
  var siblingsOf = function (el) {
    return Array.prototype.filter.call(el.parentNode.children, function (s) { return s !== el && s.classList.contains("elastic"); });
  };

  // Étirement vers un point : dx de -1 (bord gauche) à 1 (bord droit)
  var stretch = function (el, x, force) {
    var r = el.getBoundingClientRect();
    var dx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (r.width / 2)));
    var k = Math.abs(dx) * force;
    // L'arrière reste accroché, l'avant part vers la souris
    el.style.transformOrigin = (dx > 0 ? "0%" : "100%") + " 50%";
    el.style.setProperty("--sx", (1 + k * 0.16).toFixed(3));
    el.style.setProperty("--sy", (1 - k * 0.07).toFixed(3));
    el.style.setProperty("--tx", (dx * force * 5).toFixed(1) + "px");
    // Les voisins s'écartent un peu, du côté où l'on pousse
    var sibs = siblingsOf(el);
    sibs.forEach(function (s) {
      var sr = s.getBoundingClientRect();
      var side = sr.left > r.left ? 1 : -1;
      var push = side === Math.sign(dx) ? side * k * 7 : 0;
      s.style.setProperty("--tx", push.toFixed(1) + "px");
    });
  };
  // Retour : l'arrière revient se recoller, avec un petit rebond
  var release = function (el) {
    el.classList.remove("is-following");
    el.style.setProperty("--sx", "1");
    el.style.setProperty("--sy", "1");
    el.style.setProperty("--tx", "0px");
    siblingsOf(el).forEach(function (s) { s.style.setProperty("--tx", "0px"); });
  };

  all.forEach(function (el) {
    el.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || el.classList.contains("is-launch") || inMobileMenu(el)) return;
      el.classList.add("is-following");
      stretch(el, e.clientX, 0.55);
    });
    el.addEventListener("pointerleave", function () { release(el); });
  });

  // Pression : le bouton rétrécit sous le doigt et s'étire du côté touché
  document.addEventListener("pointerdown", function (e) {
    var t = e.target.closest(PRESS);
    if (!t) return;
    t.classList.add("is-held");
    if (t.classList.contains("elastic") && !inMobileMenu(t)) { t.classList.add("is-following"); stretch(t, e.clientX, 1); }
    var up = function () {
      t.classList.remove("is-held");
      if (t.classList.contains("elastic")) release(t);
    };
    t.addEventListener("pointerup", up, { once: true });
    t.addEventListener("pointercancel", up, { once: true });
    t.addEventListener("pointerleave", up, { once: true });
  });

  // Confirmation : une animation qui joue une fois puis s'efface
  var play = function (el, cls, ms) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms);
  };

  // Copie du bouton posée au-dessus du voile, exactement à sa place
  var PROPS = ["backgroundColor", "backgroundImage", "color", "borderTopColor", "borderTopWidth", "borderTopStyle", "borderRadius", "fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "boxShadow", "display", "alignItems", "justifyContent", "gap", "textDecoration"];
  var lift = function (el) {
    var cs = getComputedStyle(el);
    var w = el.offsetWidth, h = el.offsetHeight;
    var r = el.getBoundingClientRect();
    var c = el.cloneNode(true);
    c.classList.remove("reveal", "is-held", "is-following", "is-pressed", "is-loading", "elastic");
    c.classList.add("lifted", "is-in");
    c.removeAttribute("href");
    c.setAttribute("aria-hidden", "true");
    PROPS.forEach(function (p) { c.style[p] = cs[p]; });
    c.style.borderColor = cs.borderTopColor;
    c.style.borderWidth = cs.borderTopWidth;
    c.style.borderStyle = cs.borderTopStyle;
    // Un bouton presque transparent reçoit un fond, pour rester lisible sur le voile
    var bg = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
    var alpha = bg ? (bg[1].split(",")[3] === undefined ? 1 : parseFloat(bg[1].split(",")[3])) : 1;
    if (alpha < 0.6 && !el.classList.contains("card")) { c.style.backgroundColor = "#fff"; c.style.color = "#13254f"; c.style.borderColor = "#fff"; }
    if (el.classList.contains("card")) c.style.backgroundColor = "#fff";
    // Centré sur le bouton d'origine ; un bouton peut s'élargir pour l'indicateur, sans passer à la ligne
    if (el.classList.contains("card")) c.style.width = w + "px"; else c.style.minWidth = w + "px";
    c.style.height = h + "px";
    c.style.left = (r.left + r.width / 2) + "px";
    c.style.top = (r.top + r.height / 2) + "px";
    document.body.appendChild(c);
    return c;
  };

  // Le bouton coule : sa couleur s'étale sur toute la largeur, puis descend
  // jusqu'en bas de l'écran comme un liquide, avec quelques gouttes en avance.
  function flood(a) {
    var r = a.getBoundingClientRect();
    var W = innerWidth, H = innerHeight;
    var t = Math.max(0, r.top), b = Math.min(H, r.bottom), l = Math.max(0, r.left), rr = Math.min(W, r.right);
    // 1. Le mot s'efface, le bouton se remplit de couleur
    a.classList.add("is-chosen");
    var group = a.closest(".nav, .footer, .toc, .localnav");
    if (group) group.classList.add("has-chosen");
    var color = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#c2410c";
    var box = function (top, right, bottom, left, rad) {
      return "inset(" + top + "px " + right + "px " + bottom + "px " + left + "px round " + rad + ")";
    };
    var start = box(t, W - rr, H - b, l, "14px");
    var frames = [
      { clipPath: start, offset: 0 },
      // la couleur s'étale sur toute la largeur et commence à pendre
      { clipPath: box(Math.max(0, t - 4), 0, Math.max(0, H - b - 50), 0, "0 0 46px 46px"), offset: 0.32 },
      // elle coule vers le bas
      { clipPath: box(Math.max(0, t - 30), 0, Math.max(0, H * 0.18), 0, "0 0 80px 80px"), offset: 0.68 },
      { clipPath: box(0, 0, 0, 0, "0"), offset: 1 }
    ];
    var layer = function (bg, delay, z) {
      var d = document.createElement("div");
      d.className = "flood";
      d.style.background = bg;
      d.style.zIndex = z;
      d.style.clipPath = start;
      document.body.appendChild(d);
      d.animate(frames, { duration: 760, delay: delay, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" });
      return d;
    };
    setTimeout(function () {
      // une couche claire part devant, la couleur du site suit juste derrière
      layer("#f08a4b", 0, 500);
      layer(color, 90, 501);
      // des gouttes tombent en avance sous le bouton
      for (var i = 0; i < 4; i++) {
        var w = 10 + Math.random() * 14;
        var x = l + Math.random() * Math.max(20, rr - l - w);
        var g = document.createElement("div");
        g.className = "drip";
        g.style.background = i % 2 ? color : "#f08a4b";
        g.style.left = x + "px";
        g.style.top = (b - 6) + "px";
        g.style.width = w + "px";
        g.style.height = (w * 1.6) + "px";
        document.body.appendChild(g);
        g.animate([
          { transform: "translateY(0) scaleY(.6)", opacity: 1 },
          { transform: "translateY(" + ((H - b) * 0.5) + "px) scaleY(1.6)", opacity: 1, offset: 0.6 },
          { transform: "translateY(" + (H - b + 40) + "px) scaleY(1.2)", opacity: 1 }
        ], { duration: 520 + Math.random() * 200, delay: 60 + i * 50, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" });
      }
    }, 140);
  }

  var launching = false;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || launching) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var href = a.getAttribute("href");
    var el = a.matches(PRESS) ? a : (a.closest(PRESS) || a);
    var url = new URL(a.href, location.href);

    // Même page (ancre) : le bouton rétrécit puis revient
    if (url.pathname === location.pathname && url.hash) { play(el, "is-shrink", 520); return; }
    // Appel, e-mail, autre site, photo : il pulse en grandissant
    if (/^(tel:|mailto:)/.test(href) || url.origin !== location.origin || a.target === "_blank" || a.closest(".gallery")) {
      play(el, "is-pulse", 620);
      return;
    }

    e.preventDefault();
    launching = true;

    // Lien du menu, logo ou lien de texte : le mot s'efface, puis le bouton se remplit
    // de couleur et coule vers le bas en s'agrandissant jusqu'à couvrir tout l'écran.
    if (!el.matches(".btn, .card")) {
      flood(a);
      setTimeout(function () { location.href = a.href; }, 1020);
      return;
    }

    // Bouton ou carte : il grandit, le voile monte derrière lui, il reste visible
    var r = el.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var far = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 40;
    var veil = document.createElement("div");
    veil.className = "veil";
    veil.style.clipPath = "circle(" + Math.min(r.width, r.height) / 2 + "px at " + cx + "px " + cy + "px)";
    document.body.appendChild(veil);
    var copy = lift(el);
    el.classList.add("is-launch");
    // Indicateur de chargement dans la copie, à la place de l'icône
    if (!el.classList.contains("card")) {
      var oldSvg = copy.querySelector("svg");
      if (oldSvg) oldSvg.remove();
      copy.insertAdjacentHTML("afterbegin", '<span class="spin" aria-hidden="true"></span>');
    }
    requestAnimationFrame(function () {
      copy.classList.add("is-up");
      setTimeout(function () {
        veil.classList.add("is-on");
        veil.style.clipPath = "circle(" + far + "px at " + cx + "px " + cy + "px)";
      }, 90);
    });
    setTimeout(function () { location.href = a.href; }, 820);
  }, true);

  // Retour arrière du navigateur : tout reprend sa place
  window.addEventListener("pageshow", function () {
    launching = false;
    document.querySelectorAll(".veil, .lifted, .flood, .drip").forEach(function (v) { v.remove(); });
    document.querySelectorAll(".is-launch").forEach(function (el) { el.classList.remove("is-launch"); });
    document.querySelectorAll(".is-chosen").forEach(function (el) { el.classList.remove("is-chosen"); });
    document.querySelectorAll(".has-chosen, .keep").forEach(function (el) { el.classList.remove("has-chosen", "keep"); });
    document.documentElement.classList.remove("is-leaving");
  });

  // ---------- Menu de téléphone ----------
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("nav");
  if (toggle && nav) {
    // Les trois lignes deviennent une croix, et inversement
    toggle.querySelectorAll("svg").forEach(function (s) { s.remove(); });
    toggle.insertAdjacentHTML("afterbegin", '<span class="burger" aria-hidden="true"><i></i><i></i><i></i></span>');
    // Ordre d'apparition des liens, pour une arrivée en cascade
    var n = 0;
    nav.querySelectorAll(":scope > a, .sub-toggle").forEach(function (it) { it.style.setProperty("--n", n++); });
    // Produits du sous-menu : ils arrivent l'un après l'autre quand on déplie « Nos produits »
    nav.querySelectorAll(".sub a").forEach(function (it, i) { it.style.setProperty("--k", i); });
    // Fermeture animée : le menu se replie avant de disparaître
    var closing = false;
    toggle.addEventListener("click", function (e) {
      if (closing) { closing = false; return; }
      if (!nav.classList.contains("is-open")) return;
      e.stopImmediatePropagation();
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.add("is-closing");
      setTimeout(function () {
        nav.classList.remove("is-closing");
        toggle.setAttribute("aria-expanded", "true");
        closing = true;
        toggle.click();
      }, 220);
    }, true);
  }
})();
