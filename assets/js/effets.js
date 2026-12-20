// Exemple 3 : effets communs (ouverture, titres, bulles, vagues) d'ouverture, de défilement et décors à thème
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };

  // 1. Ouverture
  var introDelay = 0;
  if (!reduce) {
    // Écran d'ouverture à chaque lancement du site (pas en passant d'une page à l'autre)
    var internal = false;
    try { internal = sessionStorage.getItem("lb-nav") === "1"; sessionStorage.removeItem("lb-nav"); } catch (e) {}
    document.addEventListener("click", function (ev) {
      var a = ev.target.closest && ev.target.closest("a[href]");
      if (!a || a.target === "_blank" || a.origin !== location.origin || a.getAttribute("href").charAt(0) === "#") return;
      try { sessionStorage.setItem("lb-nav", "1"); } catch (e) {}
    }, true);
    if (!internal) {
      var intro = document.createElement("div");
      intro.className = "intro";
      intro.setAttribute("aria-hidden", "true");
      intro.innerHTML = '<img src="assets/img/logo.svg" alt="">';
      document.body.appendChild(intro);
      introDelay = 0.9;
      document.documentElement.classList.add("has-intro");
      setTimeout(function () { intro.classList.add("is-gone"); }, 1100);
      setTimeout(function () { intro.remove(); }, 2300);
    }
  }

  // 2. Titre du héros : les mots arrivent un par un
  var h1 = document.querySelector(".hero h1, .page-hero h1");
  if (h1 && !reduce) {
    var i = 0;
    var split = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            var s = document.createElement("span");
            s.className = "word";
            s.textContent = w;
            s.style.animationDelay = (introDelay + 0.25 + i++ * 0.08) + "s";
            frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) { split(n); }
      });
    };
    split(h1);
  }

  // 3. Bulles
  var hero = document.querySelector(".hero, .page-hero");
  var bubbles = function (el, n) {
    if (reduce || !el) return;
    var b = document.createElement("div");
    b.className = "bubbles";
    b.setAttribute("aria-hidden", "true");
    for (var k = 0; k < n; k++) {
      var d = document.createElement("i");
      var size = 6 + Math.random() * 22;
      d.style.width = d.style.height = size + "px";
      d.style.left = Math.random() * 100 + "%";
      d.style.animationDuration = 9 + Math.random() * 12 + "s";
      d.style.animationDelay = -Math.random() * 20 + "s";
      b.appendChild(d);
    }
    el.insertBefore(b, el.firstChild);
  };
  bubbles(hero, 14);
  document.querySelectorAll(".section--navy, .footer").forEach(function (el) { bubbles(el, 10); });
  var cta = document.querySelector(".cta");
  bubbles(cta, 8);

  // 4. Vagues au-dessus des fonds bleu foncé
  var waveSVG = '<svg class="wave wave--deep" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="w2" d="M-60 38 C 180 8, 420 64, 720 34 S 1260 6, 1500 36 V70 H-60Z"/>' +
    '<path d="M-60 46 C 240 18, 480 70, 760 42 S 1260 20, 1500 44 V70 H-60Z"/></svg>';
  document.querySelectorAll(".section--navy, .footer").forEach(function (el) {
    var w = document.createElement("div");
    w.className = "wave-wrap";
    w.innerHTML = waveSVG;
    el.parentNode.insertBefore(w, el);
  });

  // 6. Marques en défilement continu (liste doublée pour la boucle)
  var brands = document.querySelector(".brands");
  if (brands) {
    var track = document.createElement("div");
    track.className = "brands__track";
    while (brands.firstChild) track.appendChild(brands.firstChild);
    brands.appendChild(track);
    var copy = track.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    brands.appendChild(copy);
  }

  // 7. Apparition en cascade
  document.querySelectorAll(".grid, .features, .cats").forEach(function (g) {
    Array.prototype.forEach.call(g.children, function (c, k) { c.style.setProperty("--i", k % 6); });
  });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -80px 0px" });
    document.querySelectorAll(".section-head, .split > div, .gallery").forEach(function (el) { io.observe(el); });
  }

  // 8. Reflet qui suit la souris sur les cartes
  document.querySelectorAll(".card").forEach(function (c) {
    c.addEventListener("pointermove", function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left) + "px");
      c.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  var pipe = null, len = 0;
  var buildPipe = function () {};

  // 10. Mouvements liés au défilement
  var ticking = false;
  var tick = function () {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    if (hero && !reduce) {
      var p = Math.min(1, y / hero.offsetHeight);
      hero.style.setProperty("--hero-shift", (p * 80) + "px");
      hero.style.setProperty("--hero-fade", String(1 - p * 0.8));
    }
    if (pipe && !reduce) {
      var total = document.documentElement.scrollHeight - vh;
      var f = total > 0 ? Math.min(1, (y + vh * 0.15) / total) : 1;
      var drawn = len * f;
      pipe.style.strokeDashoffset = String(len - drawn);
      var pt = pipe.getPointAtLength(Math.max(0, drawn));
      var drop = pipe.ownerSVGElement.querySelector(".drop");
      drop.setAttribute("cx", pt.x);
      drop.setAttribute("cy", pt.y);
    }
    if (!reduce) {
      document.querySelectorAll(".deco, .split__media img").forEach(function (el) {
        var r = el.getBoundingClientRect();
        var c = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.setProperty("--py", (c * (el.classList.contains("deco") ? -90 : -30)) + "px");
      });
    }
  };
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; raf(tick); } }, { passive: true });
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(buildPipe, 200); });
  window.addEventListener("load", buildPipe);
  if (document.readyState === "complete") buildPipe();
})();
