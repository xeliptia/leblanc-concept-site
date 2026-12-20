// Leblanc Concept — scripts du site
(function () {
  document.documentElement.classList.remove("no-js");

  // Année du copyright
  var y = document.getElementById("y");
  if (y) y.textContent = String(new Date().getFullYear());

  // Menu mobile
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("nav");
  if (toggle && nav) {
    // Quand le menu est ouvert, la page derrière ne bouge plus (y compris sur iPhone)
    var lockY = 0;
    var setMenu = function (open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
      var root = document.documentElement;
      if (open && !root.classList.contains("menu-open")) {
        lockY = window.scrollY;
        document.body.style.top = -lockY + "px";
        root.classList.add("menu-open");
      } else if (!open && root.classList.contains("menu-open")) {
        root.classList.remove("menu-open");
        document.body.style.top = "";
        // retour instantané, sans défilement visible
        root.style.scrollBehavior = "auto";
        window.scrollTo({ top: lockY, left: 0, behavior: "instant" });
        root.style.scrollBehavior = "";
      }
    };
    toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 980 && nav.classList.contains("is-open")) setMenu(false); });
  }

  // Horaires : [ouverture, fermeture] en minutes, par jour (0 = dimanche)
  var H = {
    0: [],
    1: [[450, 720], [780, 1080]],
    2: [[450, 720], [780, 1080]],
    3: [[450, 720], [780, 1080]],
    4: [[450, 720], [780, 1080]],
    5: [[450, 720], [780, 1080]],
    6: [[450, 720]]
  };
  // Heure de Bruxelles, quel que soit le fuseau du visiteur
  var parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Brussels", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
  }).formatToParts(new Date());
  var get = function (t) { for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value; };
  var day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  var mins = parseInt(get("hour"), 10) % 24 * 60 + parseInt(get("minute"), 10);
  var open = (H[day] || []).some(function (r) { return mins >= r[0] && mins < r[1]; });

  document.querySelectorAll("[data-open-status]").forEach(function (el) {
    var dot = el.querySelector(".dot");
    var label = el.querySelector("[data-label]");
    if (dot) dot.classList.toggle("is-open", open);
    if (label) label.textContent = open ? "Ouvert maintenant" : "Fermé actuellement";
  });
  document.querySelectorAll(".hours tr[data-day='" + day + "']").forEach(function (tr) {
    tr.classList.add("is-today");
  });

  // Apparition au défilement
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -60px 0px" });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add("is-in"); });
  }

  // Galerie : visionneuse
  var lb = document.querySelector(".lightbox");
  if (lb) {
    var lbImg = lb.querySelector("img");
    var close = function () { lb.classList.remove("is-open"); lbImg.src = ""; };
    document.querySelectorAll(".gallery a").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        lbImg.src = a.getAttribute("href");
        lbImg.alt = (a.querySelector("img") || {}).alt || "";
        lb.classList.add("is-open");
        lb.querySelector("button").focus();
      });
    });
    lb.addEventListener("click", function (e) { if (e.target !== lbImg) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  // Horodatage du formulaire (les robots l'envoient trop vite)
  var ts = document.getElementById("ts");
  if (ts) ts.value = String(Math.floor(Date.now() / 1000));

  // Retour du formulaire de contact
  var q = new URLSearchParams(location.search);
  var box = document.getElementById("form-status");
  if (box && q.has("envoi")) {
    var ok = q.get("envoi") === "ok";
    box.hidden = false;
    box.className = "alert " + (ok ? "alert--ok" : "alert--err");
    box.textContent = ok
      ? "Merci. Votre message est arrivé chez nous. Nous vous répondons dans la journée ouvrable."
      : "Le message n'est pas parti. Appelez-nous au 071 72 71 12 ou écrivez à info@leblancsanitaire.be.";
  }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Barre de lecture : avance avec le défilement
  var bar = document.querySelector(".progress span");
  var onScroll = function () {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ")";
    document.body.classList.toggle("is-scrolled", h.scrollTop > 8);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Sous-menu « Nos produits » : s'ouvre au clic et reste ouvert
  var subBtn = document.querySelector(".sub-toggle");
  if (subBtn) {
    var sub = document.getElementById(subBtn.getAttribute("aria-controls"));
    var setSub = function (open) {
      subBtn.setAttribute("aria-expanded", open ? "true" : "false");
      sub.classList.toggle("is-open", open);
    };
    subBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setSub(subBtn.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("click", function (e) { if (!sub.contains(e.target)) setSub(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && subBtn.getAttribute("aria-expanded") === "true") { setSub(false); subBtn.focus(); }
    });
  }

  // Retour visuel au clic : le bouton reste en place et change d'état
  var spinner = '<span class="spin" aria-hidden="true"></span>';
  var check = '<svg class="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
  var flash = function (el, html, ms) {
    if (el.dataset.busy) return;
    el.dataset.busy = "1";
    var old = el.innerHTML;
    el.innerHTML = html;
    el.classList.add("is-done");
    setTimeout(function () { el.innerHTML = old; el.classList.remove("is-done"); delete el.dataset.busy; }, ms);
  };
  document.addEventListener("pointerdown", function (e) {
    var t = e.target.closest(".btn, .card, .nav a, .sub-toggle, .localnav a, .toc a, .gallery a");
    if (!t) return;
    t.classList.add("is-pressed");
    var up = function () { t.classList.remove("is-pressed"); };
    t.addEventListener("pointerup", up, { once: true });
    t.addEventListener("pointerleave", up, { once: true });
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var href = a.getAttribute("href");
    if (href.indexOf("tel:") === 0) {
      if (a.classList.contains("btn")) flash(a, check + "Appel lancé", 2500);
      return;
    }
    if (href.indexOf("mailto:") === 0) return;
    if (a.closest(".gallery")) return;
    var url = new URL(a.href, location.href);
    // Lien vers une section de la même page : défilement doux et section mise en valeur
    if (url.pathname === location.pathname && url.hash) {
      var target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        history.pushState(null, "", url.hash);
        target.classList.remove("is-target");
        void target.offsetWidth;
        target.classList.add("is-target");
        if (nav && nav.classList.contains("is-open")) { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); }
      }
      return;
    }
    // Autre page : le bouton cliqué affiche qu'il charge, sans disparaître
    a.classList.add("is-loading");
    a.setAttribute("aria-busy", "true");
    if (a.classList.contains("btn") && !a.querySelector(".spin")) a.insertAdjacentHTML("afterbegin", spinner);
  });
  // Retour arrière du navigateur : les boutons reprennent leur état normal
  window.addEventListener("pageshow", function () {
    document.querySelectorAll(".is-loading").forEach(function (el) {
      el.classList.remove("is-loading");
      el.removeAttribute("aria-busy");
      var sp = el.querySelector(".spin");
      if (sp) sp.remove();
    });
  });

  // Navigation locale : la section en cours est surlignée
  var local = document.querySelectorAll(".localnav__links a");
  if (local.length && "IntersectionObserver" in window) {
    var map = {};
    local.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          local.forEach(function (a) { a.removeAttribute("aria-current"); });
          map[en.target.id].setAttribute("aria-current", "true");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  // Pages légales : chaque section lue est cochée dans le sommaire
  var toc = document.querySelector(".toc");
  if (toc && "IntersectionObserver" in window) {
    var heads = document.querySelectorAll(".prose h2[id]");
    var count = toc.querySelector("[data-read-count]");
    var read = 0;
    var cur = null;
    var markCurrent = function (id) {
      if (cur) cur.removeAttribute("aria-current");
      cur = toc.querySelector('a[href="#' + id + '"]');
      if (cur) cur.setAttribute("aria-current", "true");
    };
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        // Une section est « lue » quand son titre est passé au-dessus du milieu de l'écran
        if (en.boundingClientRect.top < window.innerHeight * 0.5) {
          var li = toc.querySelector('a[href="#' + en.target.id + '"]').parentNode;
          if (!li.classList.contains("is-read")) {
            li.classList.add("is-read");
            read++;
            count.textContent = read === heads.length
              ? "Lecture terminée, merci"
              : read + (read > 1 ? " sections lues" : " section lue") + " sur " + heads.length;
            count.classList.toggle("is-complete", read === heads.length);
          }
          markCurrent(en.target.id);
        }
      });
    }, { rootMargin: "0px 0px -50% 0px", threshold: [0, 1] });
    heads.forEach(function (h) { seen.observe(h); });
  }

  // Formulaire : erreurs à côté du champ, bouton qui change d'état sans quitter la page
  var form = document.querySelector("[data-form]");
  if (form) {
    var msg = {
      nom: "Indiquez votre nom.",
      email: "Indiquez une adresse e-mail valide, par exemple nom@exemple.be.",
      sujet: "Choisissez un sujet.",
      message: "Écrivez votre message.",
      consentement: "Cochez la case pour que nous puissions vous répondre."
    };
    var showErr = function (field) {
      var wrap = field.closest(".field, .consent");
      var err = wrap.querySelector(".field-error");
      var bad = !field.checkValidity();
      if (bad && !err) {
        err = document.createElement("p");
        err.className = "field-error";
        err.id = "err-" + field.name;
        wrap.appendChild(err);
      }
      if (err) { err.textContent = bad ? (msg[field.name] || "Champ à vérifier.") : ""; err.hidden = !bad; }
      field.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad) field.setAttribute("aria-describedby", "err-" + field.name);
      wrap.classList.toggle("is-valid", !bad && field.value !== "" && field.type !== "checkbox");
      return !bad;
    };
    var fields = form.querySelectorAll("input[required], select[required], textarea[required]");
    fields.forEach(function (f) {
      f.addEventListener("blur", function () { if (f.value !== "" || f.type === "checkbox") showErr(f); });
      f.addEventListener("input", function () { if (f.getAttribute("aria-invalid") === "true") showErr(f); });
      f.addEventListener("change", function () { if (f.type === "checkbox") showErr(f); });
    });
    var btn = form.querySelector(".btn--submit");
    var label = btn.querySelector(".btn__label");
    var setBtn = function (state, text) {
      btn.classList.remove("is-loading", "is-done", "is-error");
      if (state) btn.classList.add(state);
      var sp = btn.querySelector(".spin, .tick");
      if (sp) sp.remove();
      if (state === "is-loading") btn.insertAdjacentHTML("afterbegin", spinner);
      if (state === "is-done") btn.insertAdjacentHTML("afterbegin", check);
      label.textContent = text;
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      fields.forEach(function (f) { if (!showErr(f) && !firstBad) firstBad = f; });
      if (firstBad) { firstBad.focus(); setBtn("is-error", "Vérifiez les champs en rouge"); return; }
      if (btn.classList.contains("is-loading") || btn.classList.contains("is-done")) return;
      setBtn("is-loading", "Envoi en cours…");
      btn.setAttribute("aria-busy", "true");
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" }, credentials: "same-origin" })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          btn.removeAttribute("aria-busy");
          if (d && d.etat === "ok") {
            setBtn("is-done", "Message envoyé");
            box.hidden = false;
            box.className = "alert alert--ok";
            box.textContent = "Merci. Votre message est arrivé chez nous. Nous vous répondons dans la journée ouvrable.";
            form.reset();
            form.querySelectorAll(".is-valid").forEach(function (w) { w.classList.remove("is-valid"); });
          } else { throw new Error("refus"); }
        })
        .catch(function () {
          btn.removeAttribute("aria-busy");
          setBtn("is-error", "Réessayer l'envoi");
          box.hidden = false;
          box.className = "alert alert--err";
          box.textContent = "Le message n'est pas parti. Réessayez, ou appelez-nous au 071 72 71 12.";
        });
    });
  }
})();
