// ABKO site build: wraps each fragment in src/pages with the shared layout and writes
// plain .html files to the project root. Run:  node build.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PAGES = path.join(ROOT, "src/pages");
const sizes = JSON.parse(fs.readFileSync(path.join(ROOT, "src/sizes.json"), "utf8"));

const hash = (f) =>
  crypto.createHash("md5").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 8);

const NAV = [
  ["hakkimizda", "Hakkımızda"],
  ["koleksiyonlar", "Davines Ürün Ailesi"],
  ["davines-dunyasi", "Davines Dünyası"],
  ["akademi", "Akademi"],
  ["galeri", "Galeri"],
];

const navLinks = (active, cls = "") =>
  NAV.map(
    ([slug, label]) =>
      `<a href="/${slug}"${active === slug ? ' aria-current="page"' : ""}${cls ? ` class="${cls}"` : ""}>${label}</a>`
  ).join("\n        ");

// Photos: use the light WebP copy (images/t/) unless the tag is marked data-hq or data-parallax
// (large hero-type images). Also add width/height and async decoding.
const thumb = (src) => (sizes["t/" + src.replace(/\.jpe?g$/i, ".webp")] ? "t/" + src.replace(/\.jpe?g$/i, ".webp") : src);

const withSizes = (html) =>
  html
    .replace(/(<figure class="doc__cover"[^>]*>\s*<img)\b/g, "$1 data-hq")
    .replace(/data-img="\/images\/([^"]+)"/g, (m, src) => `data-img="/images/${thumb(src)}"`)
    .replace(/<img\b([^>]*?)src="\/images\/([^"]+)"([^>]*?)>/g, (m, a, src, b) => {
      const rest = a + b;
      const use = /data-hq|data-parallax/.test(rest) ? src : thumb(src);
      const dims = !/\bwidth=/.test(rest) && sizes[use] ? ` width="${sizes[use][0]}" height="${sizes[use][1]}"` : "";
      const dec = /\bdecoding=/.test(rest) ? "" : ' decoding="async"';
      return `<img${a}src="/images/${use}"${dims}${dec}${b}>`;
    });

function layout(slug, meta, body) {
  const isHome = slug === "index";
  const url = isHome ? "" : slug;
  return `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>${meta.title}</title>
    <meta name="description" content="${meta.desc}" />
    <meta name="theme-color" content="#f4f1eb" />
    <meta property="og:title" content="${meta.title}" />
    <meta property="og:description" content="${meta.desc}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://www.abko.com.tr/${url}" />
    <meta property="og:image" content="https://www.abko.com.tr/images/dv/village-su.jpg" />
    <link rel="canonical" href="https://www.abko.com.tr/${url}" />
    <link rel="icon" type="image/png" href="/abko-mark.png" />
    <link rel="preload" href="/fonts/instrument-serif-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/instrument-serif-normal-latin-ext.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/instrument-sans-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/instrument-serif-italic-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/instrument-serif-italic-latin-ext.woff2" as="font" type="font/woff2" crossorigin />${
      isHome
        ? `
    <link rel="preload" href="/fonts/jost-normal-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/jost-italic-latin.woff2" as="font" type="font/woff2" crossorigin />`
        : ""
    }
    <link rel="stylesheet" href="/css/fonts.css?v=${hash("css/fonts.css")}" />
    <link rel="stylesheet" href="/css/site.css?v=${hash("css/site.css")}" />
    <script>
      (function () {
        var d = document.documentElement, s;
        d.classList.add("js");
        try { s = window.sessionStorage; } catch (e) {}
        var w = s && s.getItem("abko-nav");
        if (w) {
          d.classList.add("is-entering");
          // the curtain shows the page name from the very first frame (no flash of another word)
          if (w !== "1") d.style.setProperty("--cw", JSON.stringify(w));
        }
        else if (${isHome} && !(s && s.getItem("abko-seen"))) d.classList.add("is-loading");
      })();
    </script>
    <script defer src="/js/vendor/gsap.min.js"></script>
    <script defer src="/js/vendor/ScrollTrigger.min.js"></script>
    <script defer src="/js/vendor/lenis.min.js"></script>
    <script type="speculationrules">
      { "prefetch": [{ "where": { "href_matches": "/*" }, "eagerness": "moderate" }] }
    </script>
    <script defer src="/js/site.js?v=${hash("js/site.js")}"></script>
  </head>
  <body class="${meta.body || ""}" data-page="${slug}">
    <a class="skip" href="#icerik">İçeriğe geç</a>
${
  isHome
    ? `
    <div class="loader" aria-hidden="true">
      <img class="loader__mark" src="/abko-mark.png" alt="" width="96" height="96" />
      <span class="loader__count" data-loader-count>0</span>
    </div>
`
    : ""
}
    <div class="curtain" aria-hidden="true">
      <div class="curtain__panel curtain__panel--a"></div>
      <div class="curtain__panel curtain__panel--b"><span class="curtain__word"></span></div>
    </div>
    <div class="cursor" aria-hidden="true"><span class="cursor__label"></span></div>

    <header class="nav" data-nav>
      <a class="nav__brand" href="/" aria-label="ABKO — ana sayfa">
        <img src="/abko-mark.png" alt="" width="44" height="44" />
        <span class="nav__brand-text">ABKO</span>
      </a>
      <nav class="nav__links" aria-label="Ana menü">
        ${navLinks(meta.nav)}
      </nav>
      <a class="nav__cta" href="/iletisim"${meta.nav === "iletisim" ? ' aria-current="page"' : ""}>İletişim</a>
      <button class="nav__toggle" type="button" aria-label="Menüyü aç" aria-expanded="false" data-menu-toggle>
        <span></span><span></span>
      </button>
    </header>

    <div class="menu" data-menu hidden>
      <nav aria-label="Mobil menü">
        <a href="/"${isHome ? ' aria-current="page"' : ""}>Ana sayfa</a>
        ${navLinks(meta.nav)}
        <a href="/iletisim"${meta.nav === "iletisim" ? ' aria-current="page"' : ""}>İletişim</a>
      </nav>
      <p class="menu__foot"><a href="mailto:abko@outlook.com.tr">abko@outlook.com.tr</a> · <a href="https://www.instagram.com/davinesturkiye/" target="_blank" rel="noopener">@davinesturkiye</a></p>
    </div>

    <main id="icerik">
${body.trim()}
    </main>

    <footer class="footer">
      <div class="wrap">
        <div class="footer__top">
          <div class="footer__brand">
            <img class="footer__logo" src="/abko-logo-fagl-white.png" alt="ABKO · Davines For a Good Life" width="1169" height="301" loading="lazy" />
            <p>2008'den bu yana Davines'in Türkiye'deki tek yetkili distribütörü.</p>
          </div>
          <nav class="footer__col" aria-label="Site">
            <h2>Site</h2>
            ${navLinks("")}
            <a href="/iletisim">İletişim</a>
          </nav>
          <nav class="footer__col" aria-label="Davines Dünyası">
            <h2><span lang="en">Davines</span> Dünyası</h2>
            <a href="/for-a-good-life">For a Good Life</a>
            <a href="/davines-hikayesi">Davines Hikayesi</a>
            <a href="/davines-village">Davines Köyü</a>
            <a href="/b-corp">B-Corp</a>
            <a href="/carbon-footprint">Carbon Footprint</a>
          </nav>
          <div class="footer__col">
            <h2>İletişim</h2>
            <a href="mailto:abko@outlook.com.tr">abko@outlook.com.tr</a>
            <a href="https://www.instagram.com/davinesturkiye/" target="_blank" rel="noopener">Instagram · @davinesturkiye</a>
            <a href="https://www.davines.com.tr/" target="_blank" rel="noopener">davines.com.tr</a>
            <span>Pazartesi – Cuma, 09:00 – 18:00</span>
          </div>
        </div>
      </div>
      <div class="wrap footer__bottom">
        <span>© <span data-year>2026</span> ABKO İç ve Dış Ticaret Ltd. Şti.</span>
        <span>Dünya için en iyi olmak.</span>
      </div>
    </footer>
  </body>
</html>
`;
}

/* ---------- partials: {{star}}, {{arrow}}, {{cta}}, {{gallery}} ---------- */

const STAR =
  '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.3 7.2L20.5 3.5l-3.7 6.2L24 12l-7.2 2.3 3.7 6.2-6.2-3.7L12 24l-2.3-7.2-6.2 3.7 3.7-6.2L0 12l7.2-2.3L3.5 3.5l6.2 3.7z"/></svg>';

const CTA = `<section class="cta">
        <span class="sticker sticker--terracotta cta__sticker cta__sticker--1" data-drift="30" aria-hidden="true">Salon</span>
        <span class="sticker sticker--circle cta__sticker cta__sticker--2" data-drift="55" aria-hidden="true">Bayi</span>
        <span class="sticker sticker--ink sticker--pill cta__sticker cta__sticker--3" data-drift="22" aria-hidden="true">Eğitim</span>
        <div class="wrap cta__inner">
          <p class="eyebrow eyebrow--center">İletişim</p>
          <h2 class="display-xl" data-split>Birlikte <em>çalışalım</em>.</h2>
          <p class="cta__lead" data-reveal>
            Salonunuza Davines getirmek, bayimiz olmak ya da eğitimlerimize katılmak için bize yazın.
          </p>
          <a class="pill pill--dark" href="/iletisim" data-reveal>
            <span>Bize ulaşın</span><span class="pill__icon" aria-hidden="true">→</span>
          </a>
        </div>
      </section>`;

// [image, category, caption]
const GALLERY = {
  salon: [
    ["kolaj/salon", "Salonda bakım"], ["galeri/salon-yikama", "Salonda yıkama"], ["dv/salon-pelerin", "Salonda"],
    ["kolaj/orgu", "Örgü"], ["kolaj/uzun-sac", "Uzun saç"], ["galeri/bukle", "Bukleler"], ["galeri/sari-sac", "Sarı saç"],
    ["galeri/model-1", "Koleksiyon çekimi"], ["galeri/model-2", "Koleksiyon çekimi"], ["dv/pasta-tiras", "Tıraş"],
  ],
  kampanya: [
    ["dv/fagl-cim", "For a Good Life"], ["dv/fagl-ruh", "For a Good Life"], ["kolaj/sahil", "Sahil"],
    ["dv/fagl-camasir", "For a Good Life"], ["kolaj/bahce", "Bahar sofrası"], ["dv/oi-dans", "OI"],
    ["dv/fagl-oda", "For a Good Life"], ["kolaj/love", "LOVE"], ["dv/pasta-bisiklet", "Pasta & Love"],
    ["dv/fagl-ekmek", "For a Good Life"], ["galeri/love-yazi", "LOVE"], ["dv/fagl-el", "For a Good Life"], ["galeri/deniz", "Deniz"],
  ],
  koy: [
    ["dv/village-su", "Davines Köyü"], ["dv/village-hava", "Davines Köyü, bahçe"], ["dv/village-gece", "Davines Köyü, gece"],
    ["dv/bahce-kadin", "Bilimsel bahçe"], ["dv/village-sera", "Sera"], ["dv/village-restoran", "Restoran"],
    ["dv/village-bahce", "Bahçe"], ["dv/world-raf", "Davines Köyü"], ["dv/village-avlu", "Avlu"],
    ["dv/bahce-bilim", "Bilimsel bahçe"], ["dv/village-toplanti", "Toplantı odası"],
  ],
  urun: [
    ["dv/oi", "OI"], ["dv/naturaltech-raf", "Naturaltech"], ["dv/more-inside", "More Inside"], ["dv/su-plaj", "SU"],
    ["dv/authentic", "Authentic Formulas"], ["dv/enginar", "Naturaltech"], ["dv/circle", "The Circle Chronicles"],
    ["dv/aycicegi", "Authentic Formulas"], ["dv/essential", "Essential Haircare"], ["dv/ekinezya", "Naturaltech"],
    ["dv/pasta", "Pasta & Love"], ["dv/portakal", "SU"], ["dv/alchemic", "Alchemic"], ["dv/authentic-cizim-1", "Authentic Formulas"],
  ],
  etkinlik: [
    ["film-poster-crop", "Essential HairCare lansmanı"], ["kolaj/seminer", "Seminer"], ["kolaj/hair-tour", "World Wide Hair Tour"],
    ["dv/fuorisalone-1", "Fuorisalone, Milano"], ["kolaj/orman", "Ağaçlandırma"], ["dv/fuorisalone-2", "Fuorisalone, Milano"],
    ["galeri/temizlik", "Temizlik günü"], ["dv/fuorisalone-3", "Fuorisalone, Milano"],
  ],
};

function galleryHtml() {
  // round-robin across categories so the wall is mixed
  const cats = Object.keys(GALLERY);
  const max = Math.max(...cats.map((c) => GALLERY[c].length));
  const out = [];
  for (let i = 0; i < max; i++)
    for (const c of cats) {
      const it = GALLERY[c][i];
      if (!it) continue;
      out.push(
        `<button class="gitem" type="button" data-cat="${c}" data-cap="${it[1]}" data-full="/images/${it[0]}.jpg"><img src="/images/${it[0]}.jpg" alt="${it[1]}" loading="lazy" /><span class="gitem__cap">${it[1]}</span></button>`
      );
    }
  return out.join("\n          ");
}

const partials = (html) =>
  html
    .replaceAll("{{star}}", STAR)
    .replaceAll("{{cta}}", CTA)
    .replaceAll("{{gallery}}", galleryHtml())
    .replaceAll("{{arrow}}", '<span class="pill__icon" aria-hidden="true">→</span>');

let n = 0;
for (const file of fs.readdirSync(PAGES).filter((f) => f.endsWith(".html"))) {
  const slug = file.replace(/\.html$/, "");
  const raw = fs.readFileSync(path.join(PAGES, file), "utf8");
  const m = raw.match(/^<!--(\{[\s\S]*?\})-->\r?\n?/);
  if (!m) throw new Error("missing meta comment: " + file);
  const meta = JSON.parse(m[1]);
  const html = withSizes(layout(slug, meta, partials(raw.slice(m[0].length))));
  fs.writeFileSync(path.join(ROOT, slug + ".html"), html);
  n++;
}
console.log("built " + n + " pages");
