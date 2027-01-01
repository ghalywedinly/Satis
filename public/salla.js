/*
 * Satis product reviews on Salla stores. Added to every page of stores that install the Satis app
 * (a Salla "App Snippet"):
 *   <script src="https://satis-app.com/salla.js" async></script>
 *
 * On a product page it adds the product's rating under its title, and a "Customer reviews"
 * section with the published reviews. Nothing shows until the store turns product reviews on in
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

  function stars(value, size) {
    var wrap = el("span", "stars");
    wrap.setAttribute("dir", "ltr");
    for (var i = 1; i <= 5; i++) {
      var fill = Math.max(0, Math.min(1, value - (i - 1)));
      var id = "satis-pstar-" + ++uid;
      var s = svg("svg", { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true" });
      var grad = svg("linearGradient", { id: id });
      grad.appendChild(svg("stop", { offset: fill, "stop-color": "#FFCF28" }));
      grad.appendChild(svg("stop", { offset: fill, "stop-color": "#E5DFD5" }));
      var defs = svg("defs", {});
      defs.appendChild(grad);
      s.appendChild(defs);
      s.appendChild(svg("path", { d: STAR, fill: "url(#" + id + ")" }));
      wrap.appendChild(s);
    }
    return wrap;
  }

  var CSS =
    ":host{all:initial;display:block;font-family:inherit;color:#0B0D12;line-height:1.45;font-size:14px}" +
    "*{box-sizing:border-box}.stars{display:inline-flex;gap:2px}.num{font-weight:800;font-variant-numeric:tabular-nums}" +
    "a,button{font:inherit;color:inherit}a:focus-visible,button:focus-visible{outline:2px solid #FFCF28;outline-offset:2px;box-shadow:0 0 0 4px #0B0D12;border-radius:10px}" +
    ".sum{display:inline-flex;align-items:center;gap:8px;text-decoration:none;margin:6px 0;cursor:pointer;background:none;border:0;padding:0}" +
    ".sum .n{text-decoration:underline;text-decoration-color:#FFCF28;text-decoration-thickness:2px;text-underline-offset:3px;color:#5B6475;font-weight:600}" +
    ".box{border:1px solid #ECEEF2;border-radius:20px;padding:24px;margin:24px 0;background:#fff}" +
    "h2{margin:0 0 16px;font-size:20px;font-weight:800}" +
    ".top{display:flex;flex-wrap:wrap;gap:20px 32px;align-items:center;padding-bottom:18px;border-bottom:1px solid #ECEEF2}" +
    ".score{display:flex;flex-direction:column;gap:6px}.big{font-size:48px;line-height:1}.of{color:#5B6475;font-weight:600;font-size:14px;margin-inline-start:6px}" +
    ".muted{color:#5B6475}.bars{flex:1;min-width:200px;display:flex;flex-direction:column;gap:6px}" +
    ".bar{display:flex;align-items:center;gap:10px;font-size:12px;color:#5B6475}.bar span{min-width:52px}.bar i{flex:1;height:8px;border-radius:9px;background:#F4F5F7;overflow:hidden}.bar b{display:block;height:100%;background:#FFCF28;border-radius:9px}" +
    ".ok{display:flex;align-items:flex-start;gap:10px;margin-top:14px;font-size:12px;color:#5B6475}.ok strong{display:block;color:#0B0D12;font-size:13px}" +
    "ul{list-style:none;margin:0;padding:0}li{padding:16px 0;border-bottom:1px solid #ECEEF2;display:flex;flex-direction:column;gap:6px}li:last-child{border-bottom:0}" +
    "li p{margin:0;line-height:1.6;overflow-wrap:anywhere;font-size:15px}.who{font-size:12px;color:#5B6475;display:flex;gap:6px;align-items:center;flex-wrap:wrap}.who b{color:#0B0D12}" +
    ".v{display:inline-flex;align-items:center;gap:4px;color:#0A6F45;font-weight:600}" +
    ".more{margin-top:12px;height:44px;padding:0 18px;border-radius:10px;border:1px solid #DCE0E8;background:#fff;font-weight:700;cursor:pointer}.more:hover{background:#F4F5F7}" +
    "@media (prefers-reduced-motion:no-preference){.box,.sum{animation:in .2s ease-out}@keyframes in{from{opacity:0;transform:translateY(4px)}}}";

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

  function summary(d, target) {
    var b = el("button", "sum");
    b.type = "button";
    b.setAttribute("aria-label", d.text.label);
    add(b, stars(d.stars || 0, 16), el("span", "num", d.score), el("span", "n", d.text.ratings));
    b.addEventListener("click", function () {
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return b;
  }

  function reviewItem(r) {
    var li = el("li");
    add(li, stars(r.rating, 14), el("p", null, r.comment));
    var who = add(el("span", "who"), el("b", null, r.name), el("span", null, r.at));
    var v = el("span", "v");
    add(v, seal(14));
    li.appendChild(add(who, v));
    return li;
  }

  function section(d, load) {
    var box = el("section", "box");
    box.setAttribute("aria-label", d.text.title);
    add(box, el("h2", null, d.text.title));
    var top = el("div", "top");
    var score = el("div", "score");
    var line = el("div");
    add(line, el("span", "num big", d.score), el("span", "of", d.text.outOf5));
    add(score, line, stars(d.stars || 0, 20), el("span", "muted", d.text.ratings));
    var bars = el("div", "bars");
    d.bars.forEach(function (pct, i) {
      var row = el("div", "bar");
      var track = el("i");
      var fill = el("b");
      fill.style.width = pct + "%";
      track.appendChild(fill);
      add(row, el("span", null, d.text.stars[i]), track, el("span", null, pct + "%"));
      bars.appendChild(row);
    });
    add(top, score, bars);
    var ok = el("a", "ok");
    ok.href = d.url;
    ok.target = "_blank";
    ok.rel = "noopener";
    var okText = el("span");
    add(okText, el("strong", null, d.text.verified), el("span", null, d.text.about));
    add(ok, seal(32), okText);
    add(box, top, ok);

    var list = el("ul");
    if (d.reviews.length) d.reviews.forEach(function (r) { list.appendChild(reviewItem(r)); });
    else list.appendChild(el("li", "muted", d.text.noComments));
    box.appendChild(list);
    if (d.reviews.length >= 6 && load) {
      var more = el("button", "more", d.text.more);
      more.type = "button";
      more.addEventListener("click", function () {
        more.disabled = true;
        load(30).then(function (all) {
          list.textContent = "";
          all.reviews.forEach(function (r) { list.appendChild(reviewItem(r)); });
          more.remove();
        });
      });
      box.appendChild(more);
    }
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
