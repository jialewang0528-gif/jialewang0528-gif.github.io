/* THE MIX (2026-12-05). A is the base, with B's project-view scrim and C's name intro, word roll and
   project wipe ported in. What came from where, and every clash that was resolved, is in mock.css's header.
   In this file:
   - A: word fit (one line at every width), cursor pill flip, tinted flood. A's letter split is gone.
   - B: bScrim inserts the .b-scrim layer in the project view. Nothing else of B's script is here.
   - C: cName, cWord, cOpen, unchanged apart from the notes marked "mix".
   One observer per job: only cWord watches the word spans (A's observer on the same spans was removed),
   only A's code touches the cursor ring. */
(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function safe(f) { try { f(); } catch (err) { if (window.console) console.error(err); } }

  /* ---------- 1. caps word: fit to one line (the letter split and the roll are C's, further down) ---------- */
  safe(function aFit() {
    var rot = document.getElementById("rot"); if (!rot) return;
    // fit: the longest word on one line, never larger than the CSS size
    var words = (window.__rot && window.__rot.words) || [];
    var probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;text-transform:uppercase;";
    rot.appendChild(probe);
    function fit() {
      rot.style.removeProperty("--a-rot-fs");
      var cs = getComputedStyle(rot), css = parseFloat(cs.fontSize);
      var avail = rot.clientWidth;
      if (!avail || !words.length) return;
      probe.style.font = cs.fontWeight + " 100px " + cs.fontFamily; probe.style.letterSpacing = cs.letterSpacing === "normal" ? "0" : (parseFloat(cs.letterSpacing) / css) + "em";
      var w = 0; words.forEach(function (x) { probe.textContent = x; w = Math.max(w, probe.getBoundingClientRect().width); });
      var size = Math.min(css, Math.floor(100 * avail / w * 0.98));
      rot.style.setProperty("--a-rot-fs", size + "px");
    }
    fit(); window.addEventListener("resize", fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  });

  /* ---------- 2. cursor pill keeps off titles ---------- */
  safe(function aPill() {
    var ring = document.getElementById("ring");
    if (!ring || reduce || !matchMedia("(pointer: fine)").matches) return;
    var SEL = ".pc-title, .pc-spine span, .reel-title, .sh h2, .xp-co, .pv-name, .c-val, .contact h2";
    var raf = 0;
    function hits(r, els) {
      for (var i = 0; i < els.length; i++) {
        var b = els[i].getBoundingClientRect();
        if (!b.width || b.bottom < 0 || b.top > innerHeight) continue;
        if (getComputedStyle(els[i]).opacity === "0") continue;
        if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) return true;
      }
      return false;
    }
    function check() {
      raf = 0;
      if (!ring.classList.contains("label")) { ring.classList.remove("a-fx", "a-fy"); return; }
      var els = document.querySelectorAll(SEL);
      // the pill's resting box (no flip), from the ring's own position
      var tr = (ring.style.translate || "0px 0px").split(" "), x = parseFloat(tr[0]) || 0, y = parseFloat(tr[1]) || 0;
      var w = ring.offsetWidth, h = ring.offsetHeight;
      var opts = [[false, false], [true, false], [false, true], [true, true]];
      for (var k = 0; k < opts.length; k++) {
        var fx = opts[k][0], fy = opts[k][1];
        var left = fx ? x - 20 - w : x + 20, top = fy ? y - 20 - h : y + 20;
        if (left < 0 || top < 0 || left + w > innerWidth || top + h > innerHeight) continue;
        if (!hits({ left: left, top: top, right: left + w, bottom: top + h }, els)) {
          ring.classList.toggle("a-fx", fx); ring.classList.toggle("a-fy", fy); return;
        }
      }
      ring.classList.remove("a-fx", "a-fy");
    }
    function queue() { if (!raf) raf = requestAnimationFrame(check); }
    window.addEventListener("mousemove", queue, { passive: true });
    window.addEventListener("scroll", queue, { passive: true });
    new MutationObserver(queue).observe(ring, { attributes: true, attributeFilter: ["class"] });
  });

  /* ---------- 3. flood, tinted ---------- */
  safe(function aFlood() {
    var GROUND = "#0f0f0e";
    function tint(v) { return v && /^#|^rgb/.test(v) ? "color-mix(in oklab, " + v + " 14%, " + GROUND + ")" : v; }
    function patch(layer) {
      if (!layer || layer.__aTint) return; layer.__aTint = true;
      var proto = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "backgroundColor");
      var st = layer.style;
      Object.defineProperty(st, "backgroundColor", {
        configurable: true,
        get: function () { return proto && proto.get ? proto.get.call(st) : st.getPropertyValue("background-color"); },
        set: function (v) { st.setProperty("background-color", tint(v)); }
      });
      if (st.getPropertyValue("background-color")) st.setProperty("background-color", tint(st.getPropertyValue("background-color")));
    }
    patch(document.querySelector(".flood-bg"));
    new MutationObserver(function () { patch(document.querySelector(".flood-bg")); }).observe(document.body, { childList: true });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) new MutationObserver(function () { if (meta.getAttribute("content") !== GROUND) meta.setAttribute("content", GROUND); }).observe(meta, { attributes: true, attributeFilter: ["content"] });
  });
  /* ---------- B. project view: depth-of-field scrim between the phones and the title ---------- */
  safe(function bScrim() {
    var pin = document.querySelector(".pv .reel-pin"), stage = pin && pin.querySelector(".reel-stage");
    if (!stage || pin.querySelector(".b-scrim")) return;
    var sc = document.createElement("div");
    sc.className = "b-scrim"; sc.setAttribute("aria-hidden", "true");
    stage.parentNode.insertBefore(sc, stage.nextSibling);
  });

  var root = document.documentElement;

  /* ---------- C1. name intro: letters rise once the curtain push is done ---------- */
  safe(function cName() {
    var h1 = document.getElementById("heroName"), side = h1 && h1.closest(".hero-side"), curtain = document.getElementById("curtain");
    if (!h1 || reduce) return;
    var chs = h1.querySelectorAll(".ch"), n = chs.length; if (!n) return;
    // gaps shrink 80ms -> 60ms, so the name reads as one wave instead of a metronome
    var d = 0;
    for (var i = 0; i < n; i++) {
      chs[i].style.setProperty("--c-d", Math.round(d) + "ms");
      if (i < n - 1) d += 80 - 20 * (n > 2 ? i / (n - 2) : 0);
    }
    if (side) side.style.setProperty("--c-follow", Math.round(d + 300) + "ms");
    var safety = 0;
    function check() {
      var ready = root.classList.contains("ready");
      var cleared = !curtain || curtain.style.display === "none" || getComputedStyle(curtain).display === "none";
      if (!ready) { if (root.classList.contains("c-name-go")) root.classList.remove("c-name-go"); clearTimeout(safety); safety = 0; return; }
      if (cleared) { clearTimeout(safety); safety = 0; if (!root.classList.contains("c-name-go")) root.classList.add("c-name-go"); return; }
      // the push normally ends ~2.1s after the hand-off; never leave the name hidden if something stalls
      if (!safety) safety = setTimeout(function () { if (root.classList.contains("ready") && !root.classList.contains("c-name-go")) root.classList.add("c-name-go"); }, 4000);
    }
    new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ["class"] });
    if (curtain) new MutationObserver(check).observe(curtain, { attributes: true, attributeFilter: ["style"] });
    check();
  });

  /* ---------- C2. caps word: masked line roll ---------- */
  safe(function cWord() {
    var rot = document.getElementById("rot"); if (!rot || reduce) return;
    var ws = rot.querySelectorAll(".rot-w");
    function split(el) {
      var first = el.firstElementChild;
      if (first && first.classList.contains("c-sr")) return;
      var txt = el.textContent; if (!txt) return;
      var frag = document.createDocumentFragment(), sr = document.createElement("span"), vis = document.createElement("span"), k = 0;
      sr.className = "c-sr"; sr.textContent = txt; vis.setAttribute("aria-hidden", "true");
      txt.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { vis.appendChild(document.createTextNode(" ")); return; }
        var wd = document.createElement("span"); wd.className = "c-wd";
        w.split("").forEach(function (ch) { var l = document.createElement("span"); l.className = "c-l"; l.style.setProperty("--i", k++); l.textContent = ch; wd.appendChild(l); });
        vis.appendChild(wd);
      });
      frag.appendChild(sr); frag.appendChild(vis);
      el.textContent = ""; el.appendChild(frag);
    }
    // the first word is already on screen when the hero lands: no roll for it
    ws.forEach(function (el) { el.classList.add("c-still"); split(el); });
    var mo = new MutationObserver(function () { ws.forEach(function (el) { if (el.classList.contains("c-still")) el.classList.remove("c-still"); split(el); }); });
    ws.forEach(function (el) { mo.observe(el, { childList: true }); });
    // off screen the word still changes (page timer), but nothing animates
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { if (rot.classList.contains("c-off") === es[0].isIntersecting) rot.classList.toggle("c-off", !es[0].isIntersecting); }).observe(rot);
  });

  /* ---------- C3. project open: clip-path wipe from the clicked card ---------- */
  safe(function cOpen() {
    var pv = document.getElementById("pv"); if (!pv || reduce) return;
    var ORDER = ["whoop", "coinbase", "rho", "cs2", "veraitas", "swap"];
    function cardFor(key) { return document.querySelector('.pcard[href="#project/' + key + '"]'); }
    function rectOf(el) {
      if (!el) return null;
      var r = el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
      if (r.width < 2 || r.bottom <= 0 || r.top >= H) return null;
      return [Math.max(0, r.top), Math.max(0, W - r.right), Math.max(0, H - r.bottom), Math.max(0, r.left)];
    }
    function setVars(v, instant) {
      var s = pv.style;
      if (instant) s.transition = "none";
      if (v) { s.setProperty("--c-t", v[0].toFixed(1) + "px"); s.setProperty("--c-r", v[1].toFixed(1) + "px"); s.setProperty("--c-b", v[2].toFixed(1) + "px"); s.setProperty("--c-l", v[3].toFixed(1) + "px"); s.setProperty("--c-rad", "14px"); }
      else { s.setProperty("--c-t", "100%"); s.setProperty("--c-r", "0px"); s.setProperty("--c-b", "0px"); s.setProperty("--c-l", "0px"); s.setProperty("--c-rad", "0px"); }
      if (instant) { void pv.offsetWidth; s.transition = ""; }
    }
    // capture: runs before the page's click handler opens the view, so the wipe starts from this card.
    // A phone tap arrives as the same click event, so it takes the same path.
    document.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0 || pv.classList.contains("open")) return;
      var a = e.target.closest && e.target.closest('a[href^="#project/"]'); if (!a) return;
      setVars(rectOf(a.closest(".pcard") || a), true);
    }, true);
    // back/forward or a typed hash: start from that project's card if it is on screen, else wipe up from the bottom.
    // (A direct #project link opens during page load, before this script: it uses the bottom wipe, the CSS default.)
    function fromHash() {
      if (pv.classList.contains("open")) return;
      var m = /^#project\/([a-z0-9]+)/.exec(location.hash); if (m) setVars(rectOf(cardFor(m[1])), true);
    }
    window.addEventListener("hashchange", fromHash, true);
    window.addEventListener("popstate", fromHash, true);
    // closing: wipe back into the card of the project being shown (it may differ from the one clicked)
    // mix (m-): C left the closed view clipped to the card's rect and relied on visibility: hidden, but the reel
    // posters set their own visibility, so they stayed painted (and clickable) over the card. Once the wipe has
    // finished, the view is clipped away completely.
    var was = pv.classList.contains("open"), mShut = 0;
    new MutationObserver(function () {
      var now = pv.classList.contains("open");
      if (now !== was) clearTimeout(mShut);
      if (was && !now) {
        var k = parseInt((document.getElementById("pvIdx") || {}).textContent, 10) - 1;
        setVars(rectOf(cardFor(ORDER[k])), false);
        mShut = setTimeout(function shut() {
          if (pv.classList.contains("open")) return;
          // still wiping (a slowed or throttled tab): look again shortly
          if (pv.getAnimations && pv.getAnimations().some(function (an) { return an.playState === "running"; })) { mShut = setTimeout(shut, 120); return; }
          setVars(null, true);
        }, 740);
      }
      was = now;
    }).observe(pv, { attributes: true, attributeFilter: ["class"] });
  });
})();
