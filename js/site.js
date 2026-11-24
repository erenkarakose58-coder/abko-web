/* ABKO — site interactions.
   Works without GSAP (content stays visible); GSAP + ScrollTrigger add the motion. */
(function () {
  "use strict";

  var html = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var motion = !!(gsap && ST) && !reduce;
  var lenis = null;
  var store = null;
  try { store = window.sessionStorage; } catch (e) {}

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  if (motion) gsap.registerPlugin(ST);

  /* ------------------------------------------------------------------ year */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------------------------------------------------------- smooth scroll */
  // comparison switch: add ?kaydirma=normal to any address to turn the gliding scroll off for
  // this browser session, ?kaydirma=yumusak to turn it back on
  var q = /[?&]kaydirma=(normal|yumusak)/.exec(location.search);
  if (q && store) { q[1] === "normal" ? store.setItem("abko-native", "1") : store.removeItem("abko-native"); }
  var nativeScroll = !!(store && store.getItem("abko-native"));
  if (motion && window.Lenis && !nativeScroll) {
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on("scroll", ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ------------------------------------------------------------------- nav */
  var nav = $("[data-nav]");
  var lastY = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    if (nav && !body.classList.contains("menu-open")) {
      nav.classList.toggle("is-hidden", y > lastY && y > 400);
    }
    lastY = y;
  }, { passive: true });

  var toggle = $("[data-menu-toggle]");
  var menu = $("[data-menu]");
  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
    menu.hidden = !open;
    body.classList.toggle("menu-open", open);
    if (lenis) { open ? lenis.stop() : lenis.start(); }
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  }

  /* -------------------------------------------------------- text splitting */
  function splitWords(el) {
    if (el.dataset.splitDone) return $$(".wi", el);
    el.dataset.splitDone = "1";
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.nodeValue.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "w";
            var wi = document.createElement("span"); wi.className = "wi"; wi.textContent = p;
            w.appendChild(wi); frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          walk(child);
        }
      });
    };
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    walk(el);
    return $$(".wi", el);
  }

  /* ------------------------------------------------------ scroll animations */
  function initScroll() {
    if (!motion) return;

    // headlines: words rise out of a mask
    $$("[data-split]").forEach(function (el) {
      var words = splitWords(el);
      gsap.set(words, { yPercent: 115 });
      ST.create({
        trigger: el, start: "top 88%", once: true,
        onEnter: function () {
          gsap.to(words, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.045 });
        },
      });
    });

    // generic fade-up, batched so neighbours stagger
    var reveals = $$("[data-reveal]");
    gsap.set(reveals, { opacity: 0, y: 36 });
    ST.batch(reveals, {
      start: "top 90%", once: true,
      onEnter: function (els) {
        gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.09, overwrite: true });
      },
    });

    // images: wipe open
    $$("[data-img]").forEach(function (fig) {
      gsap.set(fig, { clipPath: "inset(0% 0% 100% 0% round 28px)" });
      ST.create({
        trigger: fig, start: "top 88%", once: true,
        onEnter: function () {
          gsap.to(fig, {
            clipPath: "inset(0% 0% 0% 0% round 28px)", duration: 1.3, ease: "expo.inOut",
            onComplete: function () { gsap.set(fig, { clearProps: "clipPath" }); },
          });
        },
      });
    });

    // parallax inside a clipped frame
    $$("[data-parallax]").forEach(function (img) {
      var amt = parseFloat(img.dataset.parallax) || 8;
      gsap.fromTo(img, { yPercent: -amt, scale: 1 + amt / 45 }, {
        yPercent: amt, scale: 1 + amt / 45, ease: "none",
        scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true },
      });
    });

    // free-floating drift (stickers, tilted photos)
    $$("[data-drift]").forEach(function (el) {
      var amt = parseFloat(el.dataset.drift) || 40;
      gsap.fromTo(el, { y: amt }, {
        y: -amt, ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: 0.6 },
      });
    });

    // statement: words light up as you scroll
    $$("[data-scrub-text]").forEach(function (el) {
      var words = splitWords(el);
      gsap.fromTo(words, { opacity: 0.16 }, {
        opacity: 1, ease: "none", stagger: 0.08,
        scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 55%", scrub: 0.4 },
      });
    });

    // numbers count up
    $$("[data-count]").forEach(function (el) {
      var end = parseFloat(el.dataset.count);
      var pre = el.dataset.pre || "";
      var plain = el.hasAttribute("data-plain");
      var from = parseFloat(el.dataset.from || "0");
      var o = { v: from };
      var fmt = function (n) { return pre + (plain ? String(n) : n.toLocaleString("tr-TR")); };
      el.textContent = fmt(from);
      ST.create({
        trigger: el, start: "top 90%", once: true,
        onEnter: function () {
          gsap.to(o, {
            v: end, duration: 1.8, ease: "power3.out",
            onUpdate: function () { el.textContent = fmt(Math.round(o.v)); },
          });
        },
      });
    });

    // horizontal pinned track (desktop)
    $$("[data-hscroll]").forEach(function (sec) {
      var track = $("[data-hscroll-track]", sec);
      if (!track || !fine || window.innerWidth < 920) return;
      sec.classList.add("is-pinned");
      var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
      gsap.to(track, {
        x: function () { return -dist(); }, ease: "none",
        scrollTrigger: {
          trigger: sec, start: "top top", end: function () { return "+=" + dist(); },
          pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
        },
      });
    });

    window.addEventListener("load", function () { ST.refresh(); });
  }

  /* ------------------------------------------------------------ hero intro */
  function heroIntro() {
    var hero = $("[data-hero]");
    if (!hero || !motion) return null;
    var title = $("[data-hero-title]", hero);
    var words = title ? splitWords(title) : [];
    var floats = $$(".float", hero);
    var rest = $$(".hero__inner > *:not([data-hero-title])", hero);
    var badge = $(".badge", hero);

    var tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
    tl.from(words, { yPercent: 120, duration: 1.3, stagger: 0.07 }, 0)
      .from(floats, { opacity: 0, scale: 0.5, y: 90, rotation: 0, duration: 1.2, stagger: 0.09, ease: "back.out(1.5)" }, 0.25)
      .from(rest, { opacity: 0, y: 26, duration: 1, stagger: 0.08 }, 0.6);
    if (badge) tl.from(badge, { scale: 0, rotation: -120, duration: 1, ease: "back.out(1.8)" }, 0.9);

    // photos lean away from the cursor
    if (fine) {
      var movers = floats.map(function (f) {
        var img = $("img", f);
        var depth = parseFloat(f.dataset.float) || 1;
        return { x: gsap.quickTo(img, "x", { duration: 0.9, ease: "power3" }), y: gsap.quickTo(img, "y", { duration: 0.9, ease: "power3" }), d: depth };
      });
      hero.addEventListener("mousemove", function (e) {
        var nx = e.clientX / window.innerWidth - 0.5;
        var ny = e.clientY / window.innerHeight - 0.5;
        movers.forEach(function (m) { m.x(nx * -34 * m.d); m.y(ny * -26 * m.d); });
      });
    }
    // and drift apart as the hero scrolls away
    floats.forEach(function (f) {
      var depth = parseFloat(f.dataset.float) || 1;
      gsap.to(f, {
        yPercent: -40 * depth, ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.4 },
      });
    });
    return tl;
  }

  /* --------------------------------------------- marquee: duplicate content */
  $$(".marquee__track, .gteaser__row").forEach(function (track) {
    var kids = Array.prototype.slice.call(track.children);
    kids.forEach(function (k) {
      var c = k.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      if (c.tagName === "IMG") c.alt = "";
      track.appendChild(c);
    });
  });

  /* ------------------------------ pause endless animations while off screen */
  if ("IntersectionObserver" in window) {
    var loopIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle("is-offscreen", !en.isIntersecting); });
    }, { rootMargin: "80px" });
    $$(".marquee, .gteaser__rows, .badge").forEach(function (el) { loopIO.observe(el); });
  }

  /* ------------------------------------------------- collage (existing piece) */
  $$("[data-collage]").forEach(function (box) {
    var show = function () {
      box.classList.add("is-in");
      setTimeout(function () { box.classList.add("is-ready"); }, 1800);
    };
    if (reduce || !("IntersectionObserver" in window)) return show();
    var co = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { show(); co.disconnect(); }
    }, { threshold: 0.25 });
    co.observe(box);
  });

  /* ------------------------------------------- collections list hover preview */
  (function () {
    var list = $("[data-clist]");
    if (!list || !fine || !motion) return;
    var box = document.createElement("div");
    box.className = "clist__preview";
    box.setAttribute("aria-hidden", "true");
    var imgs = {};
    $$("a[data-img]", list).forEach(function (a) {
      var im = new Image();
      im.src = a.dataset.img; im.alt = "";
      box.appendChild(im); imgs[a.dataset.img] = im;
      a.addEventListener("mouseenter", function () {
        Object.keys(imgs).forEach(function (k) { imgs[k].classList.toggle("is-on", k === a.dataset.img); });
        box.classList.add("is-on");
      });
    });
    body.appendChild(box);
    var qx = gsap.quickTo(box, "x", { duration: 0.5, ease: "power3" });
    var qy = gsap.quickTo(box, "y", { duration: 0.5, ease: "power3" });
    list.addEventListener("mousemove", function (e) { qx(e.clientX); qy(e.clientY); });
    list.addEventListener("mouseleave", function () { box.classList.remove("is-on"); });
  })();

  /* ---------------------------------------------------------- cursor bubble */
  (function () {
    var cur = $(".cursor");
    if (!cur || !fine || !motion) return;
    var label = $(".cursor__label", cur);
    var qx = gsap.quickTo(cur, "x", { duration: 0.35, ease: "power3" });
    var qy = gsap.quickTo(cur, "y", { duration: 0.35, ease: "power3" });
    window.addEventListener("mousemove", function (e) { qx(e.clientX); qy(e.clientY); }, { passive: true });
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest("[data-cursor]");
      if (t) { label.textContent = t.dataset.cursor; cur.classList.add("is-on"); }
      else cur.classList.remove("is-on");
    });
  })();

  /* --------------------------------------------------------------- magnetic */
  if (fine && motion) {
    $$("[data-magnetic]").forEach(function (el) {
      var qx = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.5)" });
      var qy = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.5)" });
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        qx((e.clientX - r.left - r.width / 2) * 0.35);
        qy((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener("mouseleave", function () { qx(0); qy(0); });
    });
  }

  /* ------------------------------------------------------------------ video */
  $$("[data-video]").forEach(function (box) {
    box.addEventListener("click", function () {
      if (box.classList.contains("is-playing")) return;
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + box.getAttribute("data-video") + "?autoplay=1&rel=0";
      f.title = "Davines film";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      box.appendChild(f);
      box.classList.add("is-playing");
      var btn = $(".video__play", box);
      if (btn) btn.remove();
    });
  });

  /* ---------------------------------------------------------------- gallery */
  (function () {
    var grid = $("[data-gallery]");
    if (!grid) return;
    var items = $$(".gitem", grid);
    var buttons = $$("[data-filter]");
    var visible = items.slice();

    buttons.forEach(function (b) {
      var cat = b.dataset.filter;
      var n = cat === "all" ? items.length : items.filter(function (i) { return i.dataset.cat === cat; }).length;
      var sup = document.createElement("sup"); sup.textContent = n; b.appendChild(sup);
      b.addEventListener("click", function () {
        buttons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        visible = [];
        items.forEach(function (i) {
          var on = cat === "all" || i.dataset.cat === cat;
          i.hidden = !on;
          if (on) visible.push(i);
        });
        if (motion) {
          gsap.fromTo(visible, { opacity: 0, y: 30, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "expo.out", stagger: 0.025, overwrite: true });
          ST.refresh();
        }
      });
    });

    // lightbox
    var lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Fotoğraf görüntüleyici");
    lb.innerHTML =
      '<button class="circle lightbox__close" type="button" aria-label="Kapat">✕</button>' +
      '<img class="lightbox__img" alt="" />' +
      '<div class="lightbox__bar">' +
      '<button class="circle" type="button" data-lb="-1" aria-label="Önceki">←</button>' +
      '<span class="lightbox__cap" aria-live="polite"></span>' +
      '<button class="circle" type="button" data-lb="1" aria-label="Sonraki">→</button>' +
      "</div>";
    body.appendChild(lb);
    var lbImg = $(".lightbox__img", lb);
    var lbCap = $(".lightbox__cap", lb);
    var idx = 0;
    var opener = null;
    function show(i) {
      idx = (i + visible.length) % visible.length;
      var it = visible[idx];
      var im = $("img", it);
      lbImg.src = it.dataset.full || im.currentSrc || im.src;
      lbImg.alt = im.alt;
      lbCap.textContent = (it.dataset.cap || im.alt) + "  ·  " + (idx + 1) + " / " + visible.length;
    }
    function open(i) {
      opener = document.activeElement;
      show(i);
      lb.classList.add("is-open");
      if (lenis) lenis.stop();
      $(".lightbox__close", lb).focus();
    }
    function close() {
      lb.classList.remove("is-open");
      if (lenis) lenis.start();
      if (opener) opener.focus();
    }
    items.forEach(function (it) {
      it.addEventListener("click", function () { open(visible.indexOf(it)); });
    });
    lb.addEventListener("click", function (e) {
      var step = e.target.closest("[data-lb]");
      if (step) return show(idx + Number(step.dataset.lb));
      if (e.target === lb || e.target.closest(".lightbox__close")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") show(idx + 1);
      if (e.key === "ArrowLeft") show(idx - 1);
    });
  })();

  /* ------------------------------------------- page start: loader / curtain */
  var prepped = false;
  var started = false;
  var heroTl = null;
  function prep() {
    if (prepped) return;
    prepped = true;
    heroTl = heroIntro();
    initScroll();
  }
  function start() {
    if (started) return;
    started = true;
    prep();
    if (heroTl) heroTl.play();
  }

  function leaveCurtain() {
    prep();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        html.classList.add("curtain--out");
        setTimeout(start, 250);
        setTimeout(function () {
          html.classList.add("curtain-off");
          html.classList.remove("is-entering", "curtain--out");
        }, 1000);
      });
    });
  }

  if (html.classList.contains("is-loading")) {
    // first visit of the session on the home page
    var loader = $(".loader");
    var count = $("[data-loader-count]");
    var t0 = performance.now();
    var done = false;
    var dur = reduce ? 200 : 1500;
    html.classList.add("curtain-off");
    prep();
    var finish = function () {
      if (done) return;
      done = true;
      if (store) store.setItem("abko-seen", "1");
      loader.classList.add("is-done");
      setTimeout(start, 350);
      setTimeout(function () { html.classList.remove("is-loading"); }, 1100);
    };
    var tick = function (now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      if (count) count.textContent = Math.round(eased * 100);
      if (p < 1) requestAnimationFrame(tick); else finish();
    };
    requestAnimationFrame(tick);
    setTimeout(finish, dur + 1200);
  } else if (html.classList.contains("is-entering")) {
    if (store) store.removeItem("abko-nav");
    leaveCurtain();
  } else {
    html.classList.add("curtain-off");
    start();
  }

  /* ---------------------------------------------------- page-to-page curtain */
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target === "_blank" || a.hasAttribute("download")) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;

    var samePage = url.pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "");
    if (samePage) {
      if (url.hash) {
        var target = document.getElementById(url.hash.slice(1));
        if (target) {
          e.preventDefault();
          setMenu(false);
          if (lenis) lenis.scrollTo(target, { offset: -90 });
          else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        }
      }
      return;
    }
    if (reduce) return;

    e.preventDefault();
    var word = (a.dataset.title || a.textContent || "").replace(/[→↗←]/g, "").replace(/\s+/g, " ").trim();
    if (!word || word.length > 22) word = "ABKO";
    html.style.setProperty("--cw", JSON.stringify(word));
    if (store) store.setItem("abko-nav", word);
    html.classList.remove("curtain-off", "curtain--out", "is-entering");
    void body.offsetWidth;
    html.classList.add("curtain--in");
    setTimeout(function () { location.href = url.href; }, 760);
  });

  // back/forward cache: never come back to a closed curtain
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      html.classList.add("curtain-off");
      html.classList.remove("curtain--in", "curtain--out", "is-entering");
      setMenu(false);
    }
  });
})();
