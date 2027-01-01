/*
 * Satis product reviews on Salla stores. Added to every page of stores that install the Satis app
 * (a Salla "App Snippet"):
 *   <script src="https://satis-app.com/salla.js" async></script>
 *
 * On a product page it adds the product's rating and the Satis seal under its title, and a
 * "Customer reviews" section: the score, an AI summary of what customers say, and the published
 * reviews as cards that scroll sideways. Nothing shows until the store turns product reviews on in
 * Satis, or while a product has no ratings yet.
 *
 * Themes can choose where each part goes with empty elements:
 *   <div data-satis-summary></div>   <div data-satis-reviews></div>
 * Any other page can show one product's reviews with:
 *   <div data-satis-reviews data-store="123" data-product="456"></div>
 *
 * Renders inside shadow roots so the store's styles can't change it. All text comes translated
 * from the Satis server; this file holds none.
 */
(function () {
  var script = document.currentScript;
  var origin = script && script.src ? new URL(script.src).origin : "https://satis-app.com";
  var SEAL =
    "47.5,24.0 46.4,26.0 44.2,27.6 42.8,29.0 43.3,31.0 44.4,33.5 44.4,35.8 42.4,36.9 39.7,37.2 37.8,37.8 37.2,39.7 36.9,42.4 35.8,44.4 33.5,44.4 31.0,43.3 29.0,42.8 27.6,44.2 26.0,46.4 24.0,47.5 22.0,46.4 20.4,44.2 19.0,42.8 17.0,43.3 14.5,44.4 12.3,44.4 11.1,42.4 10.8,39.7 10.2,37.8 8.3,37.2 5.6,36.9 3.6,35.8 3.6,33.5 4.7,31.0 5.2,29.0 3.8,27.6 1.6,26.0 0.5,24.0 1.6,22.0 3.8,20.4 5.2,19.0 4.7,17.0 3.6,14.5 3.6,12.2 5.6,11.1 8.3,10.8 10.2,10.2 10.8,8.3 11.1,5.6 12.2,3.6 14.5,3.6 17.0,4.7 19.0,5.2 20.4,3.8 22.0,1.6 24.0,0.5 26.0,1.6 27.6,3.8 29.0,5.2 31.0,4.7 33.5,3.6 35.7,3.6 36.9,5.6 37.2,8.3 37.8,10.2 39.7,10.8 42.4,11.1 44.4,12.3 44.4,14.5 43.3,17.0 42.8,19.0 44.2,20.4 46.4,22.0";
  var MARK = ["40,4 98,4 68.3,30 10.3,30", "11.1,34 57.1,34 94.9,58 48.9,58", "66,88 8,88 37.7,62 95.7,62"];
  var STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z";
  var NS = "http://www.w3.org/2000/svg";
  var uid = 0;

  function svg(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function el(tag, cls, value) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (value !== undefined && value !== null) e.textContent = value;
    return e;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }

  function seal(size) {
    var s = svg("svg", { viewBox: "0 0 48 48", width: size, height: size, "aria-hidden": "true" });
    s.appendChild(svg("polygon", { fill: "#FFCF28", points: SEAL }));
    var g = svg("g", { transform: "translate(11.5 13.4) scale(0.23)", fill: "#0B0D12" });
    MARK.forEach(function (p) {
      g.appendChild(svg("polygon", { points: p }));
    });
    s.appendChild(g);
    return s;
  }

  function stars(value, size, empty) {
    var wrap = el("span", "stars");
    wrap.setAttribute("dir", "ltr");
    for (var i = 1; i <= 5; i++) {
      var fill = Math.max(0, Math.min(1, value - (i - 1)));
      var id = "satis-pstar-" + ++uid;
      var s = svg("svg", { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true" });
      var grad = svg("linearGradient", { id: id });
      grad.appendChild(svg("stop", { offset: fill, "stop-color": "#FFCF28" }));
      grad.appendChild(svg("stop", { offset: fill, "stop-color": empty || "#E5DFD5" }));
      var defs = svg("defs", {});
      defs.appendChild(grad);
      s.appendChild(defs);
      s.appendChild(svg("path", { d: STAR, fill: "url(#" + id + ")" }));
      wrap.appendChild(s);
    }
    return wrap;
  }

  // Small line icons (lucide shapes), drawn in the current text colour.
  function icon(paths, size) {
    var s = svg("svg", { viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
    paths.forEach(function (d) { s.appendChild(svg("path", { d: d })); });
    return s;
  }
  var SPARK = ["M9.9 15.5A2 2 0 0 0 8.5 14.1L2.4 12.5a.5.5 0 0 1 0-1l6.1-1.6a2 2 0 0 0 1.4-1.4l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z"];
  var CHECK = ["M20 6 9 17l-5-5"];
  var MINUS = ["M5 12h14"];
  var ARROW = ["m9 18 6-6-6-6"];

  var CSS =
    ":host{all:initial;display:block;font-family:inherit;color:#0B0D12;line-height:1.45;font-size:14px}" +
    "*{box-sizing:border-box}.stars{display:inline-flex;gap:2px}.num{font-weight:800;font-variant-numeric:tabular-nums}" +
    "a,button{font:inherit;color:inherit}a:focus-visible,button:focus-visible{outline:2px solid #FFCF28;outline-offset:2px;box-shadow:0 0 0 4px #0B0D12;border-radius:10px}" +
    // Under the product title: stars, score, count and the seal.
    ".sum{display:inline-flex;align-items:center;gap:8px;margin:6px 0;cursor:pointer;background:none;border:0;padding:0}" +
    ".sum .n{text-decoration:underline;text-decoration-color:#FFCF28;text-decoration-thickness:2px;text-underline-offset:3px;color:#5B6475;font-weight:600}" +
    ".sum .seal{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 4px;border-radius:999px;background:#0B0D12;color:#fff;font-size:12px;font-weight:700}" +
    "[dir=rtl] .sum .seal{padding:3px 4px 3px 9px}" +
    // The section: an Ink card, so Satis reviews look the same on every theme.
    ".box{background:#0B0D12;color:#fff;border-radius:24px;padding:24px;margin:28px 0;overflow:hidden}" +
    ".head{display:flex;align-items:center;gap:12px;margin-bottom:20px}.head h2{margin:0;font-size:20px;font-weight:800;flex:1}" +
    ".badge{display:inline-flex;align-items:center;gap:6px;color:#FFCF28;font-size:12px;font-weight:700;text-decoration:none}" +
    ".grid{display:grid;grid-template-columns:minmax(200px,260px) 1fr;gap:20px}@media (max-width:640px){.grid{grid-template-columns:1fr}}" +
    ".score{display:flex;flex-direction:column;gap:10px}.score .stars{align-self:flex-start}" +
    ".plate{display:inline-flex;align-items:baseline;gap:6px;align-self:flex-start;background:#FFCF28;color:#0B0D12;padding:6px 22px;clip-path:polygon(12px 0,100% 0,calc(100% - 12px) 100%,0 100%)}" +
    ".big{font-size:46px;line-height:1;letter-spacing:-0.02em}.of{font-weight:700;font-size:14px}" +
    ".dim{color:#A9B0BE}.bars{display:flex;flex-direction:column;gap:5px;margin-top:4px}" +
    ".bar{display:flex;align-items:center;gap:8px;font-size:11px;color:#A9B0BE}.bar span{min-width:44px}.bar span:last-child{min-width:32px;text-align:end}.bar i{flex:1;height:6px;border-radius:9px;background:#232A36;overflow:hidden}.bar b{display:block;height:100%;background:#FFCF28;border-radius:9px}" +
    ".ai{align-self:start;background:#161A22;border:1px solid #232A36;border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:12px}" +
    ".ai .label{display:flex;align-items:center;gap:6px;color:#FFCF28;font-size:12px;font-weight:700}" +
    ".ai p{margin:0;font-size:17px;line-height:1.6;font-weight:600}" +
    ".chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.chips em{font-style:normal;font-size:12px;color:#A9B0BE;margin-inline-end:2px}" +
    ".chip{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:4px 10px;font-size:13px;font-weight:600}" +
    ".good{background:#0FA968;color:#0B0D12}.bad{background:#FF6B4A;color:#0B0D12}.note{font-size:11px;color:#7D8596}" +
    // Reviews: cards in a row that scroll sideways.
    ".rail{position:relative;margin-top:20px}" +
    ".track{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:2px;margin:-2px;overscroll-behavior-x:contain}.track::-webkit-scrollbar{display:none}" +
    ".card{flex:0 0 min(280px,82%);scroll-snap-align:start;background:#fff;color:#0B0D12;border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:10px;min-height:190px}" +
    ".card p{margin:0;flex:1;font-size:15px;line-height:1.6;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}" +
    ".who{display:flex;align-items:center;gap:8px;font-size:12px;color:#5B6475;border-top:1px solid #ECEEF2;padding-top:10px}.who b{color:#0B0D12;font-size:13px}.who .at{margin-inline-start:auto}" +
    ".card.more{align-items:center;justify-content:center;background:#161A22;color:#fff;border:1px dashed #3C4658;cursor:pointer;font-weight:700;text-align:center}.card.more:hover{border-color:#FFCF28}" +
    ".nav{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;align-items:center}.nav .note{margin-inline-end:auto}" +
    ".arrow{width:40px;height:40px;border-radius:999px;border:1px solid #3C4658;background:transparent;color:#fff;display:grid;place-items:center;cursor:pointer}.arrow:hover{background:#FFCF28;border-color:#FFCF28;color:#0B0D12}.arrow:disabled{opacity:.35;cursor:default;background:transparent;color:#fff;border-color:#3C4658}" +
    "[dir=rtl] .arrow svg{transform:scaleX(-1)}.arrow.back svg{transform:scaleX(-1)}[dir=rtl] .arrow.back svg{transform:none}" +
    ".empty{color:#A9B0BE;margin:16px 0 0}" +
    // Phones: score and stars on one line, no bars, so the reviews come sooner.
    "@media (max-width:640px){.box{padding:18px;border-radius:20px}.score{flex-direction:row;flex-wrap:wrap;align-items:center;gap:8px 14px}.bars{display:none}.big{font-size:38px}.ai p{font-size:16px}}" +
    "@media (prefers-reduced-motion:no-preference){.box,.sum{animation:in .2s ease-out}.track{scroll-behavior:smooth}@keyframes in{from{opacity:0;transform:translateY(4px)}}}";

  function mount(host, lang) {
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var style = el("style");
    style.textContent = CSS;
    root.appendChild(style);
    var box = el("div");
    box.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    box.setAttribute("lang", lang);
    root.appendChild(box);
    return box;
  }

  // Under the product title. The seal says the ratings come from Satis.
  function summary(d, target) {
    var b = el("button", "sum");
    b.type = "button";
    b.setAttribute("aria-label", d.text.label);
    var badge = el("span", "seal");
    add(badge, seal(18), el("span", null, d.text.seal));
    add(b, stars(d.stars || 0, 16), el("span", "num", d.score), el("span", "n", d.text.ratings), badge);
    b.addEventListener("click", function () {
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return b;
  }

  function card(r) {
    var c = el("article", "card");
    var who = add(el("div", "who"), seal(18), el("b", null, r.name), el("span", "at", r.at));
    add(c, stars(r.rating, 16), el("p", null, r.comment), who);
    return c;
  }

  function chips(label, items, cls, mark) {
    if (!items || !items.length) return null;
    var row = add(el("div", "chips"), el("em", null, label));
    items.forEach(function (t) {
      row.appendChild(add(el("span", "chip " + cls), icon(mark, 12), el("span", null, t)));
    });
    return row;
  }

  function section(d, load) {
    var box = el("section", "box");
    box.setAttribute("aria-label", d.text.title);

    var verified = el("a", "badge", null);
    verified.href = d.url;
    verified.target = "_blank";
    verified.rel = "noopener";
    verified.title = d.text.about;
    add(verified, el("span", null, d.text.verified));
    add(box, add(el("div", "head"), seal(40), el("h2", null, d.text.title), verified));

    // Score and stars, then the AI summary beside them.
    var score = el("div", "score");
    var plate = add(el("div", "plate"), el("span", "num big", d.score), el("span", "of", d.text.outOf5));
    var bars = el("div", "bars");
    d.bars.forEach(function (pct, i) {
      var track = add(el("i"), el("b"));
      track.firstChild.style.width = pct + "%";
      bars.appendChild(add(el("div", "bar"), el("span", null, d.text.stars[i]), track, el("span", null, pct + "%")));
    });
    add(score, plate, stars(d.stars || 0, 20, "#3C4658"), el("span", "dim", d.text.ratings), bars);
    var grid = add(el("div", "grid"), score);
    if (d.summary) {
      var ai = el("div", "ai");
      add(ai, add(el("span", "label"), icon(SPARK, 14), el("span", null, d.text.aiLabel)), el("p", null, d.summary.summary),
        chips(d.text.likes, d.summary.pros, "good", CHECK), chips(d.text.mentions, d.summary.cons, "bad", MINUS));
      grid.appendChild(ai);
    }
    box.appendChild(grid);

    if (!d.reviews.length) {
      box.appendChild(el("p", "empty", d.text.noComments));
      return box;
    }
    var track = el("div", "track");
    track.setAttribute("role", "list");
    track.tabIndex = 0;
    var fill = function (list) {
      track.textContent = "";
      list.forEach(function (r) {
        var c = card(r);
        c.setAttribute("role", "listitem");
        track.appendChild(c);
      });
    };
    fill(d.reviews);
    if (d.reviews.length >= 6 && load) {
      var more = el("button", "card more", d.text.more);
      more.type = "button";
      more.addEventListener("click", function () {
        more.disabled = true;
        load(30).then(function (all) {
          var x = track.scrollLeft;
          fill(all.reviews);
          track.scrollLeft = x;
          update();
        });
      });
      track.appendChild(more);
    }
    var back = el("button", "arrow back");
    var next = el("button", "arrow");
    back.type = next.type = "button";
    back.setAttribute("aria-label", d.text.prev);
    next.setAttribute("aria-label", d.text.next);
    back.appendChild(icon(ARROW, 18));
    next.appendChild(icon(ARROW, 18));
    var step = function (dir) {
      var first = track.firstElementChild;
      var w = first ? first.getBoundingClientRect().width + 12 : 280;
      track.scrollBy({ left: dir * w * (isRtl() ? -1 : 1) });
    };
    function isRtl() { return getComputedStyle(track).direction === "rtl"; }
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      var pos = Math.abs(track.scrollLeft);
      back.disabled = pos <= 2;
      next.disabled = pos >= max - 2;
    }
    back.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    track.addEventListener("scroll", update, { passive: true });
    var nav = add(el("div", "nav"), el("span", "note", d.summary ? d.text.aiNote : d.text.about), back, next);
    add(box, add(el("div", "rail"), track), nav);
    setTimeout(update, 0);
    return box;
  }

  function fetchReviews(store, product, lang, limit) {
    var url = origin + "/api/salla/reviews?store=" + encodeURIComponent(store) + "&product=" + encodeURIComponent(product) + "&lang=" + lang + "&limit=" + limit;
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("off");
      return r.json();
    });
  }

  function place(selector, fallback, where) {
    var host = document.createElement("div");
    host.setAttribute("data-satis", "");
    var slot = document.querySelector(selector);
    if (slot && !slot.hasAttribute("data-store")) return slot.appendChild(host) && host;
    var anchor = fallback();
    if (!anchor) return null;
    anchor.insertAdjacentElement(where, host);
    return host;
  }

  function render(store, product, lang, opts) {
    fetchReviews(store, product, lang, 6)
      .then(function (d) {
        if (!d || !d.ratings) return;
        var load = function (n) { return fetchReviews(store, product, lang, n); };
        var host = opts.host || place("[data-satis-reviews]", function () {
          return document.querySelector("salla-comments") || document.querySelector(".product-single__details, .product-details, main");
        }, opts.host ? "beforeend" : document.querySelector("salla-comments") ? "beforebegin" : "beforeend");
        if (!host) return;
        mount(host, lang).appendChild(section(d, load));
        if (opts.summary) {
          var sHost = place("[data-satis-summary]", function () {
            return document.querySelector(".product-single h1, .product__title, .product-title, main h1");
          }, "afterend");
          if (sHost) mount(sHost, lang).appendChild(summary(d, host));
        }
      })
      .catch(function () {});
  }

  function start() {
    var lang = (window.salla && salla.lang && salla.lang.locale) || document.documentElement.lang || "ar";
    lang = String(lang).slice(0, 2) === "en" ? "en" : "ar";
    // Reviews placed by hand for a given product.
    var manual = document.querySelectorAll("[data-satis-reviews][data-store][data-product]");
    for (var i = 0; i < manual.length; i++) {
      render(manual[i].getAttribute("data-store"), manual[i].getAttribute("data-product"), lang, { host: manual[i] });
    }
    // Salla product pages.
    var S = window.salla;
    if (!S || !S.config || !window.Salla || !Salla.url || !Salla.url.is_page("product.single")) return;
    var store = S.config.get("store.id");
    var product = S.config.get("page.id");
    if (store && product && !document.querySelector("[data-satis]")) render(String(store), String(product), lang, { summary: true });
  }

  if (window.salla && typeof salla.onReady === "function") salla.onReady(start);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
