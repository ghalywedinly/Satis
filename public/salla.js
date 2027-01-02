/*
 * Satis product reviews on Salla stores. Added to every page of stores that install the Satis app
 * (a Salla "App Snippet"):
 *   <script src="https://satis-app.com/salla.js" async></script>
 *
 * On a product page it adds the product's rating and the Satis seal under its title, and a
 * "Customer reviews" section in the store's own look: the overall rating, an AI summary of what
 * customers say, and the published reviews as cards that scroll sideways. Nothing shows until the store turns product reviews on in
 * Satis, or while a product has no ratings yet.
 *
 * When the store turns them on, every page can also show pop-ups with recent reviews (never on the
 * cart or checkout), and the homepage a Satis seal: a pill on the top banner ("hero") or a trust
 * section right after it ("section").
 *
 * Themes can choose where each part goes with empty elements:
 *   <div data-satis-summary></div>   <div data-satis-reviews></div>   <div data-satis-seal></div>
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

  // Neutral styles that take the store's font, text colour and Salla's primary colour
  // (--color-primary), so the reviews look like part of the store.
  var CSS =
    ":host{display:block;font:inherit;color:inherit;line-height:1.5;font-size:14px;--p:var(--color-primary,#0B0D12);--line:rgba(0,0,0,.1);--soft:rgba(0,0,0,.035);--muted:rgba(0,0,0,.55)}" +
    "*{box-sizing:border-box}.stars{display:inline-flex;gap:2px}.num{font-weight:700;font-variant-numeric:tabular-nums}" +
    "a,button{font:inherit;color:inherit}a:focus-visible,button:focus-visible{outline:2px solid var(--p);outline-offset:2px;border-radius:8px}" +
    // Under the product title: stars, score, count and the seal.
    ".sum{display:inline-flex;align-items:center;flex-wrap:wrap;gap:8px;margin:6px 0;cursor:pointer;background:none;border:0;padding:0}" +
    ".sum .n{text-decoration:underline;text-underline-offset:3px;color:var(--muted)}" +
    ".seal{display:inline-flex;align-items:center;gap:4px;color:var(--muted);font-size:12px}" +
    // The section.
    ".box{margin:28px 0;padding-top:24px;border-top:1px solid var(--line)}" +
    ".head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-bottom:16px}.head h2{margin:0;font-size:20px;font-weight:700;margin-inline-end:auto}" +
    ".overall{display:inline-flex;align-items:center;gap:8px}.overall .num{font-size:18px}.dim{color:var(--muted)}" +
    ".ai{background:var(--soft);border-radius:12px;padding:16px 18px;display:flex;flex-direction:column;gap:10px}" +
    ".ai .label{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700}.ai .label svg{color:var(--p)}" +
    ".ai p{margin:0;font-size:15px;line-height:1.7}" +
    ".chips{display:flex;flex-wrap:wrap;gap:6px}" +
    ".chip{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);background:#fff;border-radius:999px;padding:3px 10px;font-size:13px}" +
    ".good svg{color:#0A6F45}.bad svg{color:#A8321F}" +
    // Reviews: cards in a row that scroll sideways.
    ".rail{margin-top:16px}" +
    ".track{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:2px;margin:-2px;overscroll-behavior-x:contain}.track::-webkit-scrollbar{display:none}" +
    ".card{flex:0 0 min(270px,82%);scroll-snap-align:start;background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:8px;min-height:170px}" +
    ".card p{margin:0;flex:1;font-size:14px;line-height:1.65;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}" +
    ".who{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted)}.who b{color:inherit;font-weight:600}.who .at{margin-inline-start:auto}" +
    ".card.more{align-items:center;justify-content:center;background:var(--soft);border-style:dashed;cursor:pointer;font-weight:600;text-align:center}.card.more:hover{border-color:var(--p)}" +
    ".nav{display:flex;gap:8px;align-items:center;margin-top:12px}.nav .note{margin-inline-end:auto;font-size:12px;color:var(--muted)}" +
    ".arrow{width:36px;height:36px;border-radius:999px;border:1px solid var(--line);background:#fff;display:grid;place-items:center;cursor:pointer}.arrow:hover{border-color:var(--p);color:var(--p)}.arrow:disabled{opacity:.35;cursor:default;border-color:var(--line);color:inherit}" +
    "[dir=rtl] .arrow svg{transform:scaleX(-1)}.arrow.back svg{transform:scaleX(-1)}[dir=rtl] .arrow.back svg{transform:none}" +
    ".empty{color:var(--muted);margin:12px 0 0}" +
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
    add(badge, seal(16), el("span", null, d.text.seal));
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

  function chips(items, cls, mark) {
    if (!items || !items.length) return null;
    var row = el("div", "chips");
    items.forEach(function (t) {
      row.appendChild(add(el("span", "chip " + cls), icon(mark, 13), el("span", null, t)));
    });
    return row;
  }

  function section(d, load) {
    var box = el("section", "box");
    box.setAttribute("aria-label", d.text.title);

    // Title, overall rating and the seal, on one line.
    var verified = el("a", "seal");
    verified.href = d.url;
    verified.target = "_blank";
    verified.rel = "noopener";
    verified.title = d.text.about;
    add(verified, seal(16), el("span", null, d.text.verified));
    var overall = add(el("span", "overall"), stars(d.stars || 0, 16), el("span", "num", d.score), el("span", "dim", d.text.ratings));
    add(box, add(el("div", "head"), el("h2", null, d.text.title), overall, verified));

    if (d.summary) {
      var ai = el("div", "ai");
      add(ai, add(el("span", "label"), icon(SPARK, 14), el("span", null, d.text.aiLabel)), el("p", null, d.summary.summary),
        chips(d.summary.pros, "good", CHECK), chips(d.summary.cons, "bad", MINUS));
      box.appendChild(ai);
    }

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

  // ───────── Store-wide: homepage seal and pop-up reviews ─────────

  var STORE_CSS =
    ":host{display:block;font:inherit;color:inherit;line-height:1.5;font-size:14px;--p:var(--color-primary,#0B0D12);--line:rgba(0,0,0,.1);--soft:rgba(0,0,0,.035);--muted:rgba(0,0,0,.55)}" +
    "*{box-sizing:border-box}.stars{display:inline-flex;gap:2px}.num{font-weight:700;font-variant-numeric:tabular-nums}" +
    "a,button{font:inherit;color:inherit}a:focus-visible,button:focus-visible{outline:2px solid var(--p);outline-offset:2px;border-radius:8px}" +
    // In the hero: a pill that sits on the bottom edge of the top banner.
    ".pillwrap{display:flex;justify-content:center;padding:0 16px}" +
    ".pill{display:inline-flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:6px 12px;background:#fff;color:#0B0D12;border:1px solid var(--line);border-radius:999px;padding:8px 18px 8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.08);text-decoration:none}" +
    "[dir=rtl] .pill{padding:8px 10px 8px 18px}.pill .sep{width:1px;height:18px;background:var(--line)}.pill .dim{color:var(--muted);font-size:13px}" +
    // Second section: the store's satisfaction in numbers.
    ".trust{max-width:1200px;margin:0 auto;padding:40px 16px;text-align:center}" +
    ".trust h2{margin:0;font-size:26px;font-weight:700}.trust .body{margin:8px auto 0;max-width:560px;color:var(--muted)}" +
    ".stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:24px}@media (max-width:640px){.stats{grid-template-columns:1fr}}" +
    ".stat{background:var(--soft);border-radius:16px;padding:22px 16px;display:flex;flex-direction:column;align-items:center;gap:6px}" +
    ".stat .big{font-size:34px;line-height:1.1;color:var(--p)}.stat .dim{color:var(--muted)}" +
    ".by{display:inline-flex;align-items:center;gap:8px;margin-top:18px;color:var(--muted);font-size:13px;text-decoration:none}.by b{color:inherit}" +
    // Pop-up: a small card in the bottom corner.
    ".pop{position:fixed;bottom:16px;inset-inline-start:16px;z-index:2147483000;width:min(340px,calc(100vw - 32px));background:#fff;color:#0B0D12;border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.14);padding:12px;display:flex;gap:12px;align-items:flex-start}" +
    ".pop img,.pop .ph{width:52px;height:52px;border-radius:10px;object-fit:cover;flex-shrink:0;background:var(--soft);display:grid;place-items:center}" +
    ".pop .txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.pop .who{font-size:12px;color:var(--muted);display:flex;align-items:center;gap:5px}.pop .who b{color:#0B0D12}" +
    ".pop .prod{font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pop .row{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--muted)}" +
    ".pop p{margin:0;font-size:13px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
    ".x{background:none;border:0;padding:2px;cursor:pointer;color:var(--muted);line-height:0}.x:hover{color:#0B0D12}" +
    ".pop{opacity:0;transform:translateY(8px);transition:opacity .2s ease-out,transform .2s ease-out}.pop.on{opacity:1;transform:none}" +
    "@media (prefers-reduced-motion:reduce){.pop{transition:none;transform:none}}";
  var CLOSE = ["M18 6 6 18", "m6 6 12 12"];

  function storeMount(host, lang) {
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var style = el("style");
    style.textContent = STORE_CSS;
    root.appendChild(style);
    var box = el("div");
    box.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    box.setAttribute("lang", lang);
    root.appendChild(box);
    return box;
  }

  function sealLink(d, cls) {
    var a = el("a", cls);
    a.href = d.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.title = d.text.body;
    return a;
  }

  function heroSeal(d) {
    var pill = sealLink(d, "pill");
    add(pill, seal(28), stars(d.stars || 0, 14), el("span", "num", d.score), el("span", "sep"), el("span", "num", d.text.satisfied), el("span", "sep"), el("span", "dim", d.text.seal));
    return add(el("div", "pillwrap"), pill);
  }

  function trustSection(d) {
    var box = el("section", "trust");
    box.setAttribute("aria-label", d.text.title);
    var stat = function (big, label, extra) {
      return add(el("div", "stat"), el("span", "num big", big), extra, el("span", "dim", label));
    };
    var stats = add(el("div", "stats"),
      stat(d.text.satisfiedNumber, d.text.satisfiedLabel),
      stat(d.score, d.text.ratingLabel, stars(d.stars || 0, 16)),
      stat(d.text.verifiedNumber, d.text.verifiedLabel));
    var by = add(sealLink(d, "by"), seal(24), el("b", null, d.text.seal));
    add(box, el("h2", null, d.text.title), el("p", "body", d.text.body), stats, by);
    return box;
  }

  // The homepage's top banner: the theme's first block, or a slot the theme placed.
  function placeSeal(d, lang) {
    var host = document.createElement("div");
    host.setAttribute("data-satis-store", "");
    var slot = document.querySelector("[data-satis-seal]");
    if (slot) slot.appendChild(host);
    else {
      var hero = document.querySelector("main .s-block, .s-block, main > section, main > div > section");
      if (!hero) return;
      hero.insertAdjacentElement("afterend", host);
      // In the hero: the pill overlaps the banner's bottom edge.
      if (d.seal === "hero") {
        host.style.position = "relative";
        host.style.zIndex = "2";
        host.style.marginTop = "-24px";
        host.style.marginBottom = "8px";
      }
    }
    storeMount(host, lang).appendChild(d.seal === "hero" ? heroSeal(d) : trustSection(d));
  }

  function popups(d, lang) {
    var list = d.popups;
    var KEY = "satis-popups";
    var state;
    try { state = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { state = {}; }
    if (state.off || !list.length) return;
    var host = document.createElement("div");
    host.setAttribute("data-satis-store", "");
    document.body.appendChild(host);
    var box = storeMount(host, lang);
    var shown = 0;
    var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ } };
    var timer;
    function show() {
      if (shown >= 3 || document.hidden) return;
      var r = list[(state.i || 0) % list.length];
      state.i = (state.i || 0) + 1;
      save();
      shown++;
      var pop = el("div", "pop");
      pop.setAttribute("role", "status");
      pop.setAttribute("aria-label", d.text.popupLabel);
      var pic;
      if (r.image) {
        pic = el("img");
        pic.src = r.image;
        pic.alt = "";
        pic.loading = "lazy";
      } else pic = add(el("span", "ph"), seal(30));
      var who = add(el("span", "who"), seal(14), el("b", null, r.name), el("span", null, d.text.buyer));
      var row = add(el("span", "row"), stars(r.rating, 12), el("span", null, r.at));
      var txt = add(el("div", "txt"), who, el("span", "prod", r.product), row, el("p", null, r.comment));
      var x = el("button", "x");
      x.type = "button";
      x.setAttribute("aria-label", d.text.close);
      x.appendChild(icon(CLOSE, 16));
      x.addEventListener("click", function () {
        state.off = true;
        save();
        clearTimeout(timer);
        box.textContent = "";
      });
      add(pop, pic, txt, x);
      box.textContent = "";
      box.appendChild(pop);
      requestAnimationFrame(function () { pop.classList.add("on"); });
      timer = setTimeout(function () {
        pop.classList.remove("on");
        timer = setTimeout(function () {
          box.textContent = "";
          timer = setTimeout(show, 18000);
        }, 250);
      }, 7000);
    }
    timer = setTimeout(show, 6000);
  }

  function renderStore(store, lang) {
    var S = window.Salla;
    var is = function (p) { return !!(S && S.url && S.url.is_page && S.url.is_page(p)); };
    // Never on the cart or checkout.
    if (is("cart") || is("checkout") || /\/(cart|checkout)(\/|$)/.test(location.pathname)) return;
    var url = origin + "/api/salla/store?store=" + encodeURIComponent(store) + "&lang=" + lang;
    fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error("off");
        return r.json();
      })
      .then(function (d) {
        if (d.seal !== "off" && (is("index") || document.querySelector("[data-satis-seal]")) && !document.querySelector("[data-satis-store]")) placeSeal(d, lang);
        if (d.popups && d.popups.length) popups(d, lang);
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
    var S = window.salla;
    var store = S && S.config && S.config.get("store.id");
    if (!store) return;
    // Every page: the homepage seal and pop-up reviews, when the store turned them on.
    renderStore(String(store), lang);
    // Salla product pages.
    if (!window.Salla || !Salla.url || !Salla.url.is_page("product.single")) return;
    var product = S.config.get("page.id");
    if (product && !document.querySelector("[data-satis]")) render(String(store), String(product), lang, { summary: true });
  }

  if (window.salla && typeof salla.onReady === "function") salla.onReady(start);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
