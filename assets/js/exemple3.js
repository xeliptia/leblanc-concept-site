// Exemple 3 bis : le parcours de l'eau, en version réaliste.
// Derrière la page, une vue en coupe de la maison qui descend avec vous :
// la salle de bain, l'intérieur des murs, la chaufferie, le sous-sol et l'égout.
// Matières dessinées : carrelage, briques, béton, terre, tuyaux en cuivre, PVC et multicouche.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };

  var scene = document.createElement("div");
  scene.className = "scene";
  scene.setAttribute("aria-hidden", "true");
  document.body.insertBefore(scene, document.body.firstChild);

  var svg, W = 0, H = 0, VH = 0;

  // Hasard reproductible : le décor est le même à chaque visite
  var seed = 7;
  var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

  // Grain : une petite texture de bruit, faite une fois, posée sur tout le décor
  var grain = (function () {
    try {
      var c = document.createElement("canvas");
      c.width = c.height = 160;
      var ctx = c.getContext("2d");
      var img = ctx.createImageData(160, 160);
      for (var i = 0; i < img.data.length; i += 4) {
        var v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 26;
      }
      ctx.putImageData(img, 0, 0);
      return c.toDataURL("image/png");
    } catch (e) { return ""; }
  })();

  // Matières des tuyaux : ombre, teinte de base, teinte moyenne, reflet
  var MAT = {
    pvc:    ["#6f767e", "#9ba3ab", "#e9edf0"],
    copper: ["#7a3f1d", "#b8683a", "#f3c29b"],
    multi:  ["#b9c0c8", "#e6eaee", "#ffffff"],
    orange: ["#9c4a17", "#d06a2a", "#f6ad79"]
  };
  // Un tuyau en relief : ombre portée, corps, modelé et reflet
  var tube = function (d, mat, w, extra) {
    var m = MAT[mat];
    return '<g class="tube tube--' + mat + '"' + (extra || "") + '>' +
      '<path d="' + d + '" fill="none" stroke="rgba(20,16,12,.28)" stroke-width="' + (w + 6) + '" stroke-linecap="round" stroke-linejoin="round" transform="translate(4 6)"/>' +
      '<path class="tube__path" d="' + d + '" fill="none" stroke="' + m[0] + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="none" stroke="' + m[1] + '" stroke-width="' + (w * 0.66).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="none" stroke="' + m[2] + '" stroke-opacity=".75" stroke-width="' + Math.max(1.5, w * 0.18).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round" transform="translate(' + (-w * 0.16).toFixed(1) + ' ' + (-w * 0.16).toFixed(1) + ')"/>' +
      (mat === "multi" ? '<path d="' + d + '" fill="none" stroke="#2f6fd6" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(' + (w * 0.22).toFixed(1) + ' ' + (w * 0.22).toFixed(1) + ')"/>' : "") +
      '</g>';
  };
  // Vanne quart de tour en laiton, poignée colorée
  var valve = function (x, y, color) {
    return '<g transform="translate(' + x + ' ' + y + ')">' +
      '<rect x="-15" y="-11" width="30" height="22" rx="4" fill="url(#brass)" stroke="#7a5b1c" stroke-width="1"/>' +
      '<rect x="-4" y="-20" width="8" height="10" fill="url(#brass)"/>' +
      '<g class="valve__lever"><rect x="-4" y="-24" width="40" height="8" rx="4" fill="' + color + '"/><circle cx="0" cy="-20" r="5" fill="url(#chrome)"/></g></g>';
  };

  var draw = function () {
    VH = window.innerHeight;
    W = document.documentElement.clientWidth;
    H = Math.round(VH * 4.6);
    seed = 7;
    var y = function (f) { return Math.round(H * f); };
    var narrow = W < 720;
    var L = narrow ? 18 : Math.max(46, (W - 1200) / 2 + 10);
    var R = W - L;
    var r = 46;
    var out = [];

    out.push('<defs>' +
      (grain ? '<pattern id="grain" width="160" height="160" patternUnits="userSpaceOnUse"><image href="' + grain + '" width="160" height="160"/></pattern>' : "") +
      // Lumière du plafond sur le mur de la salle de bain
      '<radialGradient id="ceiling-light" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".10"/></radialGradient>' +
      '<linearGradient id="chrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8b939b"/><stop offset=".35" stop-color="#f4f6f8"/><stop offset=".5" stop-color="#c4cad0"/><stop offset=".8" stop-color="#ffffff"/><stop offset="1" stop-color="#7d858d"/></linearGradient>' +
      '<linearGradient id="chrome-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c4cad0"/><stop offset="1" stop-color="#7d858d"/></linearGradient>' +
      '<linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d98a"/><stop offset=".5" stop-color="#c99a3a"/><stop offset="1" stop-color="#8a6420"/></linearGradient>' +
      '<linearGradient id="enamel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe3e8"/></linearGradient>' +
      '<linearGradient id="tub-panel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f969c"/><stop offset=".4" stop-color="#a9b0b6"/><stop offset="1" stop-color="#7f868c"/></linearGradient>' +
      '<linearGradient id="appliance" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9ecef"/><stop offset=".25" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd5db"/></linearGradient>' +
      '<linearGradient id="radiator" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d8dde2"/></linearGradient>' +
      '<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b27a45"/><stop offset="1" stop-color="#7d5128"/></linearGradient>' +
      '<linearGradient id="slab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9da1a3"/><stop offset="1" stop-color="#7d8285"/></linearGradient>' +
      '<linearGradient id="concrete" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b7b9b8"/><stop offset=".5" stop-color="#a9acab"/><stop offset="1" stop-color="#9c9f9f"/></linearGradient>' +
      '<linearGradient id="earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b4636"/><stop offset=".3" stop-color="#6e5642"/><stop offset=".65" stop-color="#4d3d31"/><stop offset="1" stop-color="#2b2320"/></linearGradient>' +
      '<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb7c9" stop-opacity=".9"/><stop offset="1" stop-color="#1f4f6e"/></linearGradient>' +
      '<linearGradient id="sewer-pipe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2a26a"/><stop offset=".18" stop-color="#d46d2c"/><stop offset=".8" stop-color="#b35520"/><stop offset="1" stop-color="#7d3812"/></linearGradient>' +
      '<linearGradient id="sewer-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1d16"/><stop offset="1" stop-color="#4a3326"/></linearGradient>' +
      '<radialGradient id="flame-glow"><stop offset="0" stop-color="#ffb07a" stop-opacity=".9"/><stop offset="1" stop-color="#f26a2d" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#e8f3f6" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>' +
      '</defs>');

    // ---------- 1. Salle de bain : grands carreaux gris clair, éclairage du plafond ----------
    var bathH = y(0.22) - 34;
    out.push('<rect x="0" y="0" width="' + W + '" height="' + bathH + '" fill="#d9dbdc"/>');
    var tw = 120, th = 60;
    for (var ty = 0; ty < bathH; ty += th) {
      for (var tx = -((ty / th) % 2 ? tw / 2 : 0); tx < W; tx += tw) {
        var tone = 212 + Math.round(rnd() * 14);
        out.push('<rect x="' + tx + '" y="' + ty + '" width="' + (tw - 2) + '" height="' + (th - 2) + '" fill="rgb(' + tone + ',' + (tone + 2) + ',' + (tone + 3) + ')"/>');
      }
    }
    // Bas du mur : carreaux anthracite, comme au showroom
    var lowY = y(0.13);
    out.push('<rect x="0" y="' + lowY + '" width="' + W + '" height="' + (bathH - lowY) + '" fill="#3b3f43"/>');
    for (var ly = lowY; ly < bathH; ly += th) {
      for (var lx = 0; lx < W; lx += tw) {
        var lt = 56 + Math.round(rnd() * 10);
        out.push('<rect x="' + lx + '" y="' + ly + '" width="' + (tw - 2) + '" height="' + Math.min(th - 2, bathH - ly - 2) + '" fill="rgb(' + lt + ',' + (lt + 4) + ',' + (lt + 8) + ')"/>');
      }
    }
    out.push('<rect x="0" y="0" width="' + W + '" height="' + bathH + '" fill="url(#ceiling-light)"/>');
    // Spots encastrés au plafond, halo de lumière
    for (var sp = 0; sp < (narrow ? 2 : 4); sp++) {
      var spx = W * (0.15 + sp * (narrow ? 0.7 : 0.23));
      out.push('<ellipse cx="' + spx + '" cy="0" rx="160" ry="220" fill="#fff" opacity=".18"/><ellipse cx="' + spx + '" cy="2" rx="14" ry="5" fill="#fffbe8"/>');
    }

    // Plancher : parquet puis dalle de béton armé
    out.push('<rect x="0" y="' + bathH + '" width="' + W + '" height="14" fill="url(#wood)"/>');
    for (var px = 0; px < W; px += 140) out.push('<rect x="' + (px + Math.round(rnd() * 40)) + '" y="' + bathH + '" width="2" height="14" fill="#6a4321" opacity=".6"/>');
    out.push('<rect x="0" y="' + (bathH + 14) + '" width="' + W + '" height="20" fill="url(#slab)"/>');
    for (var rb = 20; rb < W; rb += 60) out.push('<circle cx="' + rb + '" cy="' + (bathH + 26) + '" r="2.5" fill="#5d5145"/>');

    // ---------- 2. Dans les murs : briques de terre cuite, joints de mortier ----------
    var brickTop = y(0.22), brickBot = y(0.46);
    out.push('<rect x="0" y="' + brickTop + '" width="' + W + '" height="' + (brickBot - brickTop) + '" fill="#cfc6bb"/>');
    var bw = 88, bh = 30, row = 0;
    for (var by2 = brickTop; by2 < brickBot; by2 += bh, row++) {
      for (var bx2 = (row % 2 ? -bw / 2 : 0); bx2 < W; bx2 += bw) {
        var k = rnd();
        var rC = Math.round(170 + k * 30), gC = Math.round(118 + k * 22), bC = Math.round(92 + k * 18);
        out.push('<rect x="' + (bx2 + 3) + '" y="' + (by2 + 3) + '" width="' + (bw - 6) + '" height="' + Math.min(bh - 6, brickBot - by2 - 4) + '" rx="2" fill="rgb(' + rC + ',' + gC + ',' + bC + ')"/>');
      }
    }
    // Les briques sont assombries pour que le texte reste lisible
    out.push('<rect x="0" y="' + brickTop + '" width="' + W + '" height="' + (brickBot - brickTop) + '" fill="#f3efe9" opacity=".42"/>');

    // ---------- 3. Chaufferie : béton banché, trous de coffrage ----------
    var cTop = y(0.46), cBot = y(0.66);
    out.push('<rect x="0" y="' + cTop + '" width="' + W + '" height="' + (cBot - cTop) + '" fill="url(#concrete)"/>');
    for (var pj = cTop + 150; pj < cBot; pj += 150) out.push('<rect x="0" y="' + pj + '" width="' + W + '" height="2" fill="#8d908f" opacity=".7"/>');
    for (var pv = 0; pv < W; pv += 250) out.push('<rect x="' + pv + '" y="' + cTop + '" width="2" height="' + (cBot - cTop) + '" fill="#8d908f" opacity=".45"/>');
    for (var hy = cTop + 75; hy < cBot; hy += 150) {
      for (var hx = 125; hx < W; hx += 250) out.push('<circle cx="' + hx + '" cy="' + hy + '" r="5" fill="#7c7f7f"/><circle cx="' + hx + '" cy="' + (hy - 1) + '" r="3" fill="#5e6161"/>');
    }
    out.push('<rect x="0" y="' + cTop + '" width="' + W + '" height="28" fill="url(#slab)"/>');

    // ---------- 4 et 5. Sous-sol : terre, couches et cailloux ----------
    var gTop = y(0.66);
    out.push('<rect x="0" y="' + gTop + '" width="' + W + '" height="' + (H - gTop) + '" fill="url(#earth)"/>');
    var g = "M0 " + gTop;
    for (var gx = 0; gx <= W + 40; gx += 40) g += " Q" + (gx + 20) + " " + (gTop + (gx / 40 % 2 ? 9 : -5)) + " " + (gx + 40) + " " + gTop;
    out.push('<path d="' + g + ' V' + (gTop - 28) + ' H0Z" fill="#8d908f"/>');
    // Lit de gravier sous la citerne et autour de l'égout
    for (var s = 0; s < (narrow ? 70 : 170); s++) {
      var sx = rnd() * W, sy = y(0.68) + rnd() * (H - y(0.68) - 20), sr = 2 + rnd() * (rnd() > 0.85 ? 16 : 6);
      var sg = Math.round(90 + rnd() * 70);
      out.push('<ellipse cx="' + sx.toFixed(0) + '" cy="' + sy.toFixed(0) + '" rx="' + sr.toFixed(1) + '" ry="' + (sr * 0.7).toFixed(1) + '" fill="rgb(' + sg + ',' + (sg - 6) + ',' + (sg - 14) + ')" opacity=".75"/>');
    }

    // ---------- Salle de bain : baignoire encastrée, robinet, douche à l'italienne ----------
    var tubW = narrow ? 170 : Math.min(380, W * 0.27), tubX = L - 30, tubY = bathH - 110;
    out.push('<ellipse cx="' + (tubX + tubW / 2) + '" cy="' + bathH + '" rx="' + (tubW / 2 + 10) + '" ry="8" fill="#000" opacity=".25"/>');
    out.push('<rect x="' + tubX + '" y="' + (tubY + 14) + '" width="' + tubW + '" height="96" fill="url(#tub-panel)"/>');
    out.push('<rect x="' + (tubX - 6) + '" y="' + tubY + '" width="' + (tubW + 12) + '" height="16" rx="5" fill="url(#enamel)"/>');
    out.push('<rect x="' + tubX + '" y="' + (tubY + 102) + '" width="' + tubW + '" height="8" fill="#fff" opacity=".55"/>');
    // Robinet mural chromé au-dessus de la baignoire
    var fx = tubX + tubW - 70, fy = tubY - 60;
    out.push('<rect x="' + (fx + 8) + '" y="' + (fy - 10) + '" width="26" height="26" rx="4" fill="url(#chrome)"/>' +
      '<path d="M' + (fx + 14) + ' ' + (fy + 3) + ' H' + (fx - 34) + '" stroke="url(#chrome-v)" stroke-width="10" stroke-linecap="round"/>' +
      '<rect x="' + (fx + 2) + '" y="' + (fy - 22) + '" width="38" height="7" rx="3" fill="url(#chrome)"/>');
    out.push('<ellipse class="faucet-drop" cx="' + (fx - 36) + '" cy="' + (fy + 14) + '" rx="3" ry="4.5" fill="#bfe3ef" stroke="#fff" stroke-width="1" stroke-opacity=".8"/>');

    // Douche : barre et pommeau chromés, paroi en verre à cadre noir
    var shX = R - (narrow ? 70 : 150), shTop = 0, shHead = VH * 0.30;
    out.push('<rect x="' + (shX - 3) + '" y="' + shTop + '" width="6" height="' + shHead + '" fill="url(#chrome)"/>');
    out.push('<ellipse cx="' + shX + '" cy="' + (shHead + 4) + '" rx="' + (narrow ? 34 : 52) + '" ry="7" fill="url(#chrome-v)"/>');
    for (var d = 0; d < 14; d++) {
      var rx = shX - (narrow ? 30 : 46) + d * (narrow ? 4.6 : 7);
      out.push('<line class="rain" x1="' + rx.toFixed(1) + '" y1="' + (shHead + 12) + '" x2="' + (rx - 1).toFixed(1) + '" y2="' + (shHead + 30) + '" data-delay="' + (rnd() * 1.1).toFixed(2) + '"/>');
    }
    var glassX = shX - (narrow ? 90 : 150);
    out.push('<rect x="' + glassX + '" y="' + (shHead - 60) + '" width="' + (narrow ? 8 : 10) + '" height="' + (bathH - shHead + 60) + '" fill="url(#glass)" stroke="#1b1d1f" stroke-width="3"/>');
    out.push('<rect x="' + (glassX - 2) + '" y="' + (bathH - 6) + '" width="' + (R - glassX + 40) + '" height="6" fill="#2a2d30"/>');
    // Mitigeur thermostatique
    out.push('<rect x="' + (shX + 24) + '" y="' + (shHead + 120) + '" width="34" height="34" rx="5" fill="url(#chrome)"/><circle cx="' + (shX + 41) + '" cy="' + (shHead + 137) + '" r="9" fill="#c4cad0" stroke="#7d858d"/>');

    // ---------- Tuyau d'évacuation PVC : de la bonde de la baignoire jusqu'à l'égout ----------
    var drainX = Math.max(L, tubX + 58);
    var p = "M" + drainX + " " + (tubY + 110);
    var turns = [[y(0.3), R], [y(0.42), L], [y(0.56), R], [y(0.7), L]];
    var cx = drainX;
    turns.forEach(function (t) {
      var ty2 = t[0], nx = t[1], dir = nx > cx ? 1 : -1;
      p += " V" + (ty2 - r) + " Q" + cx + " " + ty2 + " " + (cx + dir * r) + " " + ty2;
      p += " H" + (nx - dir * r) + " Q" + nx + " " + ty2 + " " + nx + " " + (ty2 + r);
      cx = nx;
    });
    var sewerY = y(0.87);
    var sh = narrow ? 80 : 130;
    p += " V" + (sewerY - sh / 2 + 6);
    out.push(tube(p, "pvc", narrow ? 16 : 24, ' data-clamps="260"'));

    // Arrivées d'eau chaude (cuivre) et froide (multicouche)
    var hotX = narrow ? W * 0.5 : W * 0.5 + 300, coldX = narrow ? W * 0.62 : W * 0.5 - 300;
    if (!narrow) {
      out.push(tube("M" + hotX + " " + y(0.5) + " V" + (y(0.22) + 80) + " H" + (R - 40) + " V" + (shHead + 150) + " H" + (shX + 41), "copper", 11, ' data-clamps="220"'));
      out.push(tube("M" + coldX + " " + y(0.7) + " V" + (y(0.22) + 120) + " H" + (L + 60) + " V" + (fy - 40) + " H" + (fx + 21) + " V" + (fy - 10), "multi", 11, ' data-clamps="220"'));
      out.push(valve(hotX, y(0.36), "#c0392b"));
      out.push(valve(coldX, y(0.4), "#1f5fbf"));
      out.push(valve(coldX, y(0.6), "#1f5fbf"));
    }

    // ---------- Radiateur à panneaux, avec robinet thermostatique ----------
    var radW = narrow ? 150 : 300, radX = narrow ? W - radW - 30 : W * 0.5 - 170, radY = y(0.33);
    out.push('<rect x="' + (radX + 6) + '" y="' + (radY + 10) + '" width="' + radW + '" height="130" rx="6" fill="#000" opacity=".18"/>');
    out.push('<rect x="' + radX + '" y="' + radY + '" width="' + radW + '" height="130" rx="6" fill="url(#radiator)" stroke="#c3c9cf" stroke-width="1.5"/>');
    for (var rf = radX + 12; rf < radX + radW - 8; rf += 12) out.push('<rect x="' + rf + '" y="' + (radY + 14) + '" width="5" height="102" rx="2.5" fill="#c9cfd5" opacity=".7"/>');
    out.push('<rect x="' + (radX + 8) + '" y="' + (radY + 3) + '" width="' + (radW - 16) + '" height="8" rx="2" fill="#e7eaed" stroke="#c3c9cf"/>');
    out.push('<rect x="' + (radX - 22) + '" y="' + (radY + 98) + '" width="22" height="16" rx="3" fill="url(#chrome)"/><rect x="' + (radX - 18) + '" y="' + (radY + 70) + '" width="14" height="30" rx="5" fill="#f4f5f6" stroke="#c3c9cf"/>');
    for (var hw = 0; hw < 3; hw++) {
      out.push('<path class="heat" d="M' + (radX + radW * 0.22 + hw * radW * 0.28) + ' ' + (radY - 10) + ' q-10 -16 0 -32 t0 -32" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="3" stroke-linecap="round" data-delay="' + hw * 0.8 + '"/>');
    }

    // ---------- Chaudière murale à condensation ----------
    var bx = narrow ? W * 0.5 - 70 : W * 0.5 + 220, by = y(0.5);
    out.push('<rect x="' + (bx + 8) + '" y="' + (by + 12) + '" width="150" height="230" rx="14" fill="#000" opacity=".22"/>');
    out.push('<g class="boiler"><rect x="' + bx + '" y="' + by + '" width="150" height="230" rx="14" fill="url(#appliance)" stroke="#bfc6cd" stroke-width="1.5"/>' +
      '<rect x="' + bx + '" y="' + (by + 168) + '" width="150" height="2" fill="#c9cfd5"/>' +
      '<rect x="' + (bx + 35) + '" y="' + (by + 180) + '" width="80" height="34" rx="6" fill="#1e2226"/>' +
      '<text x="' + (bx + 75) + '" y="' + (by + 202) + '" text-anchor="middle" fill="#7fd3ff" font-size="15" font-family="sans-serif" font-weight="700">55 °C</text>' +
      '<circle cx="' + (bx + 75) + '" cy="' + (by + 92) + '" r="34" fill="url(#flame-glow)" class="boiler__glow"/>' +
      '<circle cx="' + (bx + 75) + '" cy="' + (by + 92) + '" r="17" fill="#1e2226" stroke="url(#chrome)" stroke-width="4"/>' +
      '<path class="flame" d="M' + (bx + 75) + ' ' + (by + 80) + ' c5 7 9 11 9 17 a9 9 0 0 1 -18 0 c0 -6 4 -10 9 -17z" fill="#3d8bff"/>' +
      '<path class="flame flame--in" d="M' + (bx + 75) + ' ' + (by + 89) + ' c3 4 5 6 5 9 a5 5 0 0 1 -10 0 c0 -3 2 -5 5 -9z" fill="#ffd27a"/></g>');
    // Raccords en cuivre sous la chaudière
    for (var bc = 0; bc < 4; bc++) out.push(tube("M" + (bx + 30 + bc * 30) + " " + (by + 230) + " V" + (by + 300 + bc * 8), "copper", 8));
    // Compteur d'eau en laiton
    if (!narrow) {
      out.push('<g transform="translate(' + coldX + ' ' + y(0.64) + ')"><rect x="-38" y="-14" width="76" height="28" rx="6" fill="url(#brass)"/><circle r="27" fill="url(#brass)" stroke="#7a5b1c"/><circle r="21" fill="#f6f3ea"/><path class="meter__needle" d="M0 0 L0 -16" stroke="#b3261e" stroke-width="2.5" stroke-linecap="round"/><circle r="3" fill="#333"/></g>');
    }

    // ---------- Citerne d'eau de pluie en béton ----------
    var cw = narrow ? 180 : 320, cxx = narrow ? W - cw - 20 : W * 0.5 + 180, cyy = y(0.73);
    out.push('<g class="cistern"><rect x="' + (cxx - 10) + '" y="' + (cyy - 10) + '" width="' + (cw + 20) + '" height="200" rx="20" fill="#9a9c9b"/>' +
      '<rect x="' + cxx + '" y="' + cyy + '" width="' + cw + '" height="180" rx="14" fill="#2a3a42"/>' +
      '<clipPath id="cis"><rect x="' + cxx + '" y="' + cyy + '" width="' + cw + '" height="180" rx="14"/></clipPath>' +
      '<g clip-path="url(#cis)"><path class="cistern__water" d="M' + (cxx - 60) + ' ' + (cyy + 70) + ' q30 -6 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 V' + (cyy + 200) + ' H' + (cxx - 60) + 'Z" fill="url(#water)"/></g>' +
      '<rect x="' + (cxx + cw / 2 - 40) + '" y="' + (cyy - 40) + '" width="80" height="32" fill="#9a9c9b"/><rect x="' + (cxx + cw / 2 - 48) + '" y="' + (cyy - 46) + '" width="96" height="10" rx="3" fill="#55585a"/>' +
      '<text x="' + (cxx + cw / 2) + '" y="' + (cyy + 40) + '" text-anchor="middle" fill="#e6eef2" font-size="14" font-family="sans-serif" font-weight="600" opacity=".85">Citerne 10 000 L</text></g>');

    // ---------- Égout : grand tuyau PVC orange Ø 400 vu en coupe ----------
    out.push('<g class="sewer"><rect x="-20" y="' + (sewerY - sh / 2 + 10) + '" width="' + (W + 40) + '" height="' + sh + '" rx="' + sh / 2 + '" fill="#000" opacity=".3"/>' +
      '<rect x="-20" y="' + (sewerY - sh / 2) + '" width="' + (W + 40) + '" height="' + sh + '" fill="url(#sewer-pipe)"/>' +
      '<rect x="-20" y="' + (sewerY - sh / 2 + 12) + '" width="' + (W + 40) + '" height="' + (sh - 24) + '" fill="url(#sewer-in)"/>' +
      '<clipPath id="sew"><rect x="-20" y="' + (sewerY - sh / 2 + 12) + '" width="' + (W + 40) + '" height="' + (sh - 24) + '"/></clipPath>' +
      '<g clip-path="url(#sew)"><path class="sewer__water" d="M-80 ' + (sewerY + sh * 0.08) + (function () { var s2 = ""; for (var q = 0; q < Math.ceil((W + 320) / 80); q++) s2 += " q40 -6 80 0"; return s2; })() + ' V' + (sewerY + sh / 2) + ' H-80Z" fill="url(#water)" opacity=".85"/></g>');
    // Manchons d'emboîtement
    for (var mx = 120; mx < W; mx += narrow ? 240 : 380) {
      out.push('<rect x="' + mx + '" y="' + (sewerY - sh / 2 - 6) + '" width="34" height="' + (sh + 12) + '" rx="6" fill="url(#sewer-pipe)" stroke="#8a3e14" stroke-width="1"/>');
    }
    out.push('<text x="' + (W - 30) + '" y="' + (sewerY - sh / 2 - 16) + '" text-anchor="end" fill="#fff" font-size="14" font-family="sans-serif" font-weight="600" opacity=".85">Égout PVC Ø 400</text></g>');
    for (var b = 0; b < 12; b++) {
      out.push('<circle class="s-bubble" cx="' + (rnd() * W).toFixed(0) + '" cy="' + (sewerY + sh * 0.26) + '" r="' + (1.5 + rnd() * 3).toFixed(1) + '" fill="rgba(255,255,255,.5)" data-delay="' + (rnd() * 4).toFixed(2) + '"/>');
    }

    // Grain sur l'ensemble, pour un rendu moins « dessiné »
    if (grain) out.push('<rect width="' + W + '" height="' + H + '" fill="url(#grain)"/>');

    scene.innerHTML = '<svg class="scene__svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + out.join("") + '</svg>';
    svg = scene.firstChild;
    // Décalages d'animation posés en JS (la politique de sécurité refuse les styles écrits dans le HTML)
    svg.querySelectorAll("[data-delay]").forEach(function (el) { el.style.animationDelay = "-" + el.getAttribute("data-delay") + "s"; });
    addClamps();
    update();
  };

  // Colliers de fixation posés régulièrement le long des tuyaux
  var addClamps = function () {
    var ns = "http://www.w3.org/2000/svg";
    svg.querySelectorAll("[data-clamps]").forEach(function (gEl) {
      var path = gEl.querySelector(".tube__path");
      var step = +gEl.getAttribute("data-clamps");
      var w = +path.getAttribute("stroke-width");
      var len = path.getTotalLength();
      for (var l = step * 0.6; l < len - 30; l += step) {
        var a = path.getPointAtLength(l), b2 = path.getPointAtLength(l + 1);
        var ang = Math.atan2(b2.y - a.y, b2.x - a.x) * 180 / Math.PI;
        var c = document.createElementNS(ns, "g");
        c.setAttribute("transform", "translate(" + a.x.toFixed(1) + " " + a.y.toFixed(1) + ") rotate(" + ang.toFixed(1) + ")");
        c.innerHTML = '<rect x="-4" y="' + (-w / 2 - 4) + '" width="8" height="' + (w + 8) + '" rx="2" fill="url(#chrome)" stroke="#6d757d" stroke-width=".8"/>';
        gEl.appendChild(c);
      }
    });
  };

  var update = function () {
    // Menu ouvert : la page est figée derrière, inutile de redessiner le décor
    if (!svg || document.documentElement.classList.contains("menu-open")) return;
    var doc = document.documentElement;
    var hero = document.querySelector(".hero, .page-hero");
    var start = hero ? Math.max(0, hero.offsetTop + hero.offsetHeight - VH * 0.9) : 0;
    // la descente se termine quand le pied de page arrive : l'égout reste visible au-dessus
    var foot = document.querySelector(".footer");
    if (foot && foot.previousElementSibling && foot.previousElementSibling.classList.contains("wave-wrap")) foot = foot.previousElementSibling;
    var end = foot ? foot.getBoundingClientRect().top + window.scrollY : doc.scrollHeight;
    var max = Math.min(doc.scrollHeight - VH, end - VH * 0.85) - start;
    var prog = max > 0 ? Math.min(1, Math.max(0, (window.scrollY - start) / max)) : 0;
    // Le décor ne va jamais plus vite que la moitié de la page : sur une page courte
    // (Contact, mentions légales), il descend moins loin au lieu de filer
    var travel = Math.min(H - VH, Math.max(0, max) * 0.5);
    svg.style.transform = "translate3d(0," + (-prog * travel).toFixed(1) + "px,0)";
  };

  var ticking = false;
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; raf(function () { ticking = false; update(); }); } }, { passive: true });
  var rt, lastW = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      // Sur téléphone, la barre d'adresse change la hauteur : on ne redessine que si la largeur change
      if (document.documentElement.clientWidth !== lastW) { lastW = document.documentElement.clientWidth; draw(); } else { VH = window.innerHeight; update(); }
    }, 150);
  });
  lastW = document.documentElement.clientWidth;
  draw();
  window.addEventListener("load", update);
  if (reduce) document.documentElement.classList.add("scene-still");
})();
