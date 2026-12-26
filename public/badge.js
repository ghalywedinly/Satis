/*
 * Satis Score badges and widgets. Brands paste:
 *   <script src="https://satis-app.com/badge.js" async></script>
 *   <div data-satis-score="your-page" data-style="badge"></div>
 *
 * data-style   badge (default) · small · pill · hero · section · card · line · seal
 *              carousel · wall · masonry · scroll · spotlight · summary
 * data-lang    ar · en (default: the page's language)
 * data-theme   light (default) · dark: the background the widget sits on
 * data-size    small · medium (default) · large
 * data-number  satisfied (default) · ratings · none
 * data-refresh off: don't update the numbers while the page is open (default: every 3 minutes)
 *
 * Every widget opens the brand's Satis Score page. Renders inside a shadow root so the brand's
 * styles can't change it. All text comes translated from the Satis server; this file holds none.
 */
(function () {
  var script = document.currentScript;
  var origin = script && script.src ? new URL(script.src).origin : "https://satis-app.com";
  var REFRESH_MS = 180000;
  var REVIEW_STYLES = { pill: 1, carousel: 1, wall: 1, masonry: 1, scroll: 1, spotlight: 1, summary: 1 };
  var STYLES = { badge: 1, small: 1, hero: 1, section: 1, card: 1, line: 1, seal: 1 };
  var SEAL =
    "47.5,24.0 46.4,26.0 44.2,27.6 42.8,29.0 43.3,31.0 44.4,33.5 44.4,35.8 42.4,36.9 39.7,37.2 37.8,37.8 37.2,39.7 36.9,42.4 35.8,44.4 33.5,44.4 31.0,43.3 29.0,42.8 27.6,44.2 26.0,46.4 24.0,47.5 22.0,46.4 20.4,44.2 19.0,42.8 17.0,43.3 14.5,44.4 12.3,44.4 11.1,42.4 10.8,39.7 10.2,37.8 8.3,37.2 5.6,36.9 3.6,35.8 3.6,33.5 4.7,31.0 5.2,29.0 3.8,27.6 1.6,26.0 0.5,24.0 1.6,22.0 3.8,20.4 5.2,19.0 4.7,17.0 3.6,14.5 3.6,12.2 5.6,11.1 8.3,10.8 10.2,10.2 10.8,8.3 11.1,5.6 12.2,3.6 14.5,3.6 17.0,4.7 19.0,5.2 20.4,3.8 22.0,1.6 24.0,0.5 26.0,1.6 27.6,3.8 29.0,5.2 31.0,4.7 33.5,3.6 35.7,3.6 36.9,5.6 37.2,8.3 37.8,10.2 39.7,10.8 42.4,11.1 44.4,12.3 44.4,14.5 43.3,17.0 42.8,19.0 44.2,20.4 46.4,22.0";
  var MARK = ["40,4 98,4 68.3,30 10.3,30", "11.1,34 57.1,34 94.9,58 48.9,58", "66,88 8,88 37.7,62 95.7,62"];
  var STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z";
  var NS = "http://www.w3.org/2000/svg";
  var uid = 0;

  function svg(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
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

  function mark(g) {
    MARK.forEach(function (p) {
      g.appendChild(svg("polygon", { points: p }));
    });
    return g;
  }

  /** The Satis seal. With `ring`, the verified text turns around it and the score sits inside. */
  function seal(size, ring, score) {
    var s = svg("svg", { viewBox: "0 0 48 48", width: size, height: size, "aria-hidden": "true", class: "seal" });
    s.appendChild(svg("polygon", { fill: "#FFCF28", points: SEAL }));
    if (!ring) {
      s.appendChild(mark(svg("g", { transform: "translate(11.5 13.4) scale(0.23)", fill: "#0B0D12" })));
      return s;
    }
    var id = "satis-ring-" + ++uid;
    var defs = svg("defs", {});
    defs.appendChild(svg("path", { id: id, d: "M24,24 m-16.2,0 a16.2,16.2 0 1,1 32.4,0 a16.2,16.2 0 1,1 -32.4,0" }));
    s.appendChild(defs);
    var t = svg("text", { "font-size": "3.1", "font-weight": "800", fill: "#0B0D12", "letter-spacing": "0.4" });
    var path = svg("textPath", { href: "#" + id, textLength: "100", lengthAdjust: "spacing" });
    path.textContent = ring + " · " + ring + " · ";
    t.appendChild(path);
    var g = svg("g", { class: "spin" });
    g.appendChild(t);
    s.appendChild(g);
    var num = svg("text", { x: "24", y: "27.6", "text-anchor": "middle", "font-size": "10.5", "font-weight": "800", fill: "#0B0D12" });
    num.textContent = score;
    s.appendChild(num);
    return s;
  }

  function stars(value, size) {
    var wrap = el("span", "stars");
    wrap.setAttribute("dir", "ltr");
    for (var i = 1; i <= 5; i++) {
      var fill = Math.max(0, Math.min(1, value - (i - 1)));
      var id = "satis-star-" + ++uid;
      var s = svg("svg", { viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true" });
      var grad = svg("linearGradient", { id: id });
      grad.appendChild(svg("stop", { offset: fill, "stop-color": "#FFCF28" }));
      grad.appendChild(svg("stop", { offset: fill, class: "empty" }));
      var defs = svg("defs", {});
      defs.appendChild(grad);
      s.appendChild(defs);
      s.appendChild(svg("path", { d: STAR, fill: "url(#" + id + ")" }));
      wrap.appendChild(s);
    }
    return wrap;
  }

  var CSS =
    ":host{all:initial;display:block;--fg:#0B0D12;--muted:#5B6475;--card:#fff;--line:#ECEEF2;--empty:#E5DFD5;--link:#0B0D12;--ul:#FFCF28;--k:1;" +
    "font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;color:var(--fg);line-height:1.4;font-size:calc(14px*var(--k))}" +
    ":host([data-inline]){display:inline-block}" +
    ".box{color:var(--fg)}.dark{--fg:#fff;--muted:#B9BDC8;--card:#161A22;--line:#2A3040;--empty:#3C4658;--link:#FFCF28;--ul:transparent}" +
    ".empty{stop-color:var(--empty)}" +
    "a{color:inherit;text-decoration:none}a:focus-visible{outline:2px solid #FFCF28;outline-offset:2px;box-shadow:0 0 0 4px #0B0D12;border-radius:12px}" +
    ".stars{display:inline-flex;gap:2px}.num{font-weight:800;letter-spacing:.01em;font-variant-numeric:tabular-nums}" +
    ".b{font-weight:700;letter-spacing:.012em}.muted{color:var(--muted)}.row{display:flex;align-items:center;gap:10px}" +
    ".col{display:flex;flex-direction:column;gap:4px}.link{color:var(--link);font-weight:600;text-decoration:underline;text-decoration-color:var(--ul);text-decoration-thickness:2px;text-underline-offset:3px}" +
    ".spin{animation:spin 48s linear infinite;transform-origin:24px 24px}@keyframes spin{to{transform:rotate(360deg)}}" +
    /* badge and small */
    ".badge{display:inline-flex;align-items:center;gap:12px;background:#fff;color:#0B0D12;border-radius:999px;padding:6px 22px 6px 6px;box-shadow:0 0 0 1px #ECEEF2}" +
    ".badge[dir=rtl]{padding:6px 6px 6px 22px}.badge .score{font-size:calc(26px*var(--k))}.badge .empty{stop-color:#E5DFD5}" +
    ".badge .meta{font-size:calc(12px*var(--k));color:#5B6475;white-space:nowrap}.badge .meta b{color:#0B0D12}" +
    ".small{gap:8px;padding:4px 14px 4px 4px}.small[dir=rtl]{padding:4px 4px 4px 14px}.small .score{font-size:calc(17px*var(--k))}" +
    ".small .sat{font-size:calc(12px*var(--k));font-weight:700;white-space:nowrap}" +
    /* hero: no box */
    ".hero{display:inline-flex;align-items:center;gap:12px}.hero .score{font-size:calc(24px*var(--k))}" +
    /* section */
    ".section{display:flex;flex-wrap:wrap;align-items:center;gap:24px 32px;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:28px 32px}" +
    ".section .big{font-size:calc(52px*var(--k));line-height:1.15}.section .lbl{font-size:calc(20px*var(--k))}" +
    ".section .main{flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px}" +
    ".section .side{display:flex;flex-direction:column;gap:10px;padding-inline-start:32px;border-inline-start:1px solid var(--line)}" +
    ".section .score{font-size:calc(40px*var(--k));line-height:1.15}" +
    "@media (max-width:560px){.section .side{padding-inline-start:0;border:0}}" +
    /* card */
    ".card{display:flex;flex-direction:column;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px;max-width:320px}" +
    ".card .score{font-size:calc(44px*var(--k));line-height:1.15}.bar{display:flex;align-items:center;gap:8px;font-size:12px}" +
    ".bar i{flex:1;height:8px;border-radius:9px;background:var(--line);overflow:hidden}.bar i b{display:block;height:100%}" +
    ".dot{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#0A6F45}.dark .dot{color:#6FE0AE}" +
    ".dot:before{content:'';width:7px;height:7px;border-radius:9px;background:#0FA968}" +
    /* line */
    ".line{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}" +
    /* reviews */
    ".rv{display:flex;flex-direction:column;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;box-sizing:border-box;color:var(--fg)}" +
    ".rv p{margin:0;line-height:1.55;overflow-wrap:anywhere}.rv .who{font-size:12px;color:var(--muted)}" +
    ".rv .ok{display:flex;align-items:center;gap:6px;border-top:1px solid var(--line);padding-top:8px;font-size:12px;font-weight:700}" +
    ".grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}" +
    ".masonry{columns:240px;column-gap:12px}.masonry .rv{break-inside:avoid;margin-bottom:12px}" +
    ".head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}.head .score{font-size:calc(22px*var(--k))}" +
    ".track{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:4px}" +
    ".track::-webkit-scrollbar{display:none}.track .rv{flex:0 0 min(300px,80%);scroll-snap-align:start}" +
    ".marquee{overflow:hidden;display:flex;flex-direction:column;gap:12px}.lane{display:flex;gap:12px;width:max-content;animation:lane 60s linear infinite}" +
    ".lane.rev{animation-direction:reverse}.marquee:hover .lane{animation-play-state:paused}.lane .rv{width:260px}" +
    "@keyframes lane{to{transform:translateX(-50%)}}" +
    ".spot{max-width:420px;border:2px solid var(--fg);box-shadow:5px 5px 0 var(--fg)}.spot p{font-size:calc(18px*var(--k))}" +
    ".summary{display:grid;grid-template-columns:minmax(200px,260px) 1fr;gap:16px;align-items:start}" +
    "@media (max-width:620px){.summary{grid-template-columns:1fr}}" +
    ".pill{position:fixed;bottom:20px;z-index:2147483000}.pill .badge{box-shadow:0 0 0 2px #0B0D12,4px 4px 0 2px #0B0D12}" +
    ".pill .tip{display:none;position:absolute;bottom:calc(100% + 10px);width:240px;background:#0B0D12;color:#fff;border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.5}" +
    ".pill.still{position:relative;bottom:auto;display:inline-block;margin-top:90px}.pill.still .tip{display:block}" +
    ".pill:hover .tip,.pill:focus-within .tip{display:block}.pill .tip .muted{color:#B9BDC8}" +
    "@media (prefers-reduced-motion:reduce){.spin,.lane{animation:none}.marquee{overflow-x:auto}}";

  function numberText(data, number) {
    if (number === "none") return "";
    return number === "ratings" ? data.text.ratings : data.text.satisfied;
  }

  function linkTo(data, cls) {
    var a = el("a", cls);
    a.href = data.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.setAttribute("aria-label", data.text.label);
    return a;
  }

  // Customers write in either language, so each comment takes its own direction.
  function comment(value) {
    var p = el("p", "", value);
    p.dir = "auto";
    return p;
  }

  function review(data, r, cls) {
    var card = linkTo(data, "rv" + (cls ? " " + cls : ""));
    card.removeAttribute("aria-label");
    add(
      card,
      stars(r.rating, 13),
      comment(r.comment),
      el("span", "who", r.name + " · " + r.at),
      add(el("span", "ok"), seal(16), el("span", "", data.text.verifiedReview)),
    );
    return card;
  }

  function badge(data, number, small) {
    var a = linkTo(data, "badge" + (small ? " small" : ""));
    a.dir = data.lang === "ar" ? "rtl" : "ltr";
    add(a, seal(small ? 28 : 42), el("span", "num score", data.score));
    var n = numberText(data, number);
    if (small) return add(a, stars(1, 13).firstChild, n ? el("span", "sat", n) : null);
    var meta = el("span", "meta");
    if (n) add(meta, el("b", "", n), document.createTextNode(" · "));
    meta.appendChild(document.createTextNode(data.text.verified));
    return add(a, add(el("span", "col"), stars(data.stars, 13), meta));
  }

  function scoreBlock(data) {
    return add(el("span", "row"), el("span", "num score", data.score), el("span", "muted", data.text.outOf5));
  }

  var BUILD = {
    badge: function (d, n) {
      return badge(d, n, false);
    },
    small: function (d, n) {
      return badge(d, n, true);
    },
    hero: function (d) {
      return add(linkTo(d, "hero"), seal(36), el("span", "num score", d.score), stars(d.stars, 17));
    },
    section: function (d, n) {
      var big = n === "ratings" ? d.ratingsCount : d.satisfiedCount;
      var main = add(el("div", "main"));
      if (n !== "none") add(main, el("span", "num big", big), el("span", "b lbl", n === "ratings" ? d.text.ratingsLabel : d.text.satisfiedLabel));
      add(main, el("span", "muted", d.text.verifiedReviews + " · " + d.text.live));
      var side = add(el("div", "side"), scoreBlock(d), stars(d.stars, 20), el("span", "link", d.text.seeAll));
      return add(linkTo(d, "section"), seal(84), main, side);
    },
    card: function (d, n) {
      var bars = el("div", "col");
      var colors = ["#0FA968", "#0FA968", "#FFCF28", "#FF6B4A", "#FF6B4A"];
      d.bars.forEach(function (pct, i) {
        var fill = el("b");
        fill.style.width = pct + "%";
        fill.style.background = colors[i];
        add(bars, add(el("span", "bar"), el("span", "", String(5 - i)), add(el("i"), fill)));
      });
      var top = add(el("span", "row"), seal(30), el("span", "dot", d.text.live));
      top.style.justifyContent = "space-between";
      return add(linkTo(d, "card"), top, scoreBlock(d), stars(d.stars, 17), bars, numberText(d, n) ? el("span", "muted", numberText(d, n)) : null);
    },
    line: function (d, n) {
      var n2 = numberText(d, n);
      return add(linkTo(d, "line"), seal(22), el("span", "num", d.score), el("span", "muted", d.text.outOf5 + (n2 ? " · " : "")), n2 ? el("span", "b", n2) : null, el("span", "link", d.text.seeAll));
    },
    seal: function (d) {
      return add(linkTo(d, "sealbox"), seal(130, d.text.verified.toUpperCase(), d.score));
    },
    pill: function (d) {
      var wrap = el("div", "pill" + (d.preview ? " still" : ""));
      if (!d.preview) wrap.style[d.lang === "ar" ? "left" : "right"] = "20px";
      var a = linkTo(d, "badge small");
      add(a, seal(30), el("span", "num score", d.score), stars(1, 14).firstChild);
      if (d.reviews && d.reviews.length) {
        var r = d.reviews[0];
        var tip = add(el("span", "tip"), document.createTextNode(r.comment + " "), el("span", "muted", "· " + r.name));
        // The tip opens towards the middle of the page: from the corner on a site, from the start in the preview.
        tip.style[(d.lang === "ar") !== !!d.preview ? "left" : "right"] = "0";
        add(wrap, tip);
      }
      return add(wrap, a);
    },
    carousel: function (d) {
      var track = el("div", "track");
      d.reviews.forEach(function (r) {
        track.appendChild(review(d, r));
      });
      // Moves on by itself every few seconds; stops while the visitor hovers or with reduced motion.
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        var paused = false;
        track.addEventListener("mouseenter", function () { paused = true; });
        track.addEventListener("mouseleave", function () { paused = false; });
        setInterval(function () {
          if (paused || !track.isConnected) return;
          var rtl = d.lang === "ar";
          var end = Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 4;
          if (end) track.scrollTo({ left: 0, behavior: "smooth" });
          else track.scrollBy({ left: (rtl ? -1 : 1) * (track.firstChild.offsetWidth + 12), behavior: "smooth" });
        }, 5000);
      }
      return track;
    },
    wall: function (d, n) {
      var grid = el("div", "grid");
      d.reviews.forEach(function (r) {
        grid.appendChild(review(d, r));
      });
      return add(el("div"), header(d, n), grid);
    },
    masonry: function (d) {
      var box = el("div", "masonry");
      d.reviews.forEach(function (r) {
        box.appendChild(review(d, r));
      });
      return box;
    },
    scroll: function (d) {
      var box = el("div", "marquee");
      box.setAttribute("dir", "ltr");
      var half = Math.ceil(d.reviews.length / 2);
      [d.reviews.slice(0, half), d.reviews.slice(half).length ? d.reviews.slice(half) : d.reviews].forEach(function (items, i) {
        var lane = el("div", "lane" + (i ? " rev" : ""));
        // Twice, so the row loops without a gap.
        items.concat(items).forEach(function (r, j) {
          var card = review(d, r);
          card.setAttribute("dir", d.lang === "ar" ? "rtl" : "ltr");
          if (j >= items.length) {
            card.setAttribute("aria-hidden", "true");
            card.tabIndex = -1;
          }
          lane.appendChild(card);
        });
        box.appendChild(lane);
      });
      return box;
    },
    spotlight: function (d) {
      var best = d.reviews.slice().sort(function (a, b) { return b.rating - a.rating || b.comment.length - a.comment.length; })[0];
      return review(d, best, "spot");
    },
    summary: function (d, n) {
      var list = el("div", "col");
      list.style.gap = "12px";
      d.reviews.slice(0, 3).forEach(function (r) {
        list.appendChild(review(d, r));
      });
      var all = linkTo(d, "link");
      all.textContent = d.text.seeAll;
      list.appendChild(all);
      var card = BUILD.card(d, n);
      card.style.maxWidth = "none";
      return add(el("div", "summary"), card, list);
    },
  };

  function header(d, n) {
    var n2 = numberText(d, n);
    return add(el("div", "head"), el("span", "num score", d.score), stars(d.stars, 15), el("span", "muted", (n2 ? n2 + " · " : "") + d.text.verified));
  }

  function render(host, data, opts) {
    var root = host.shadowRoot || host.attachShadow({ mode: "open" });
    root.textContent = "";
    var style = opts.style;
    if (REVIEW_STYLES[style] && style !== "pill" && !(data.reviews && data.reviews.length)) style = "badge";
    var inline = { badge: 1, small: 1, hero: 1, line: 1, seal: 1 };
    if (inline[style]) host.setAttribute("data-inline", "");
    else host.removeAttribute("data-inline");
    var css = el("style", "", CSS);
    var box = el("div", "box" + (opts.theme === "dark" ? " dark" : ""));
    box.dir = data.lang === "ar" ? "rtl" : "ltr";
    box.lang = data.lang;
    box.style.setProperty("--k", opts.size === "small" ? "0.86" : opts.size === "large" ? "1.18" : "1");
    data.preview = opts.preview;
    if (data.score === null) {
      var wait = linkTo(data, "badge");
      add(wait, seal(32), el("span", "b", data.text.collecting));
      box.appendChild(wait);
    } else {
      box.appendChild(BUILD[style](data, opts.number));
    }
    add(root, css, box);
  }

  function options(host) {
    var style = host.getAttribute("data-style") || "badge";
    if (style === "full") style = "badge";
    if (!STYLES[style] && !REVIEW_STYLES[style]) style = "badge";
    var size = host.getAttribute("data-size");
    var number = host.getAttribute("data-number");
    return {
      style: style,
      theme: host.getAttribute("data-theme") === "dark" ? "dark" : "light",
      size: size === "small" || size === "large" ? size : "medium",
      number: number === "ratings" || number === "none" ? number : "satisfied",
      // The Satis app's own preview: the floating pill stays in place instead of floating.
      preview: host.hasAttribute("data-preview"),
    };
  }

  function load(host) {
    if (host.getAttribute("data-satis-ready")) return;
    host.setAttribute("data-satis-ready", "1");
    var slug = host.getAttribute("data-satis-score") || "";
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return;
    var lang = host.getAttribute("data-lang") || (document.documentElement.lang || "ar").slice(0, 2);
    var opts = options(host);
    var url = origin + "/api/score/" + slug + "?lang=" + (lang === "en" ? "en" : "ar") + (REVIEW_STYLES[opts.style] ? "&reviews=1" : "");
    function refresh() {
      fetch(url)
        .then(function (r) {
          return r.ok ? r.json() : null;
        })
        .then(function (data) {
          if (data && data.text) render(host, data, opts);
        })
        .catch(function () {});
    }
    refresh();
    // Live numbers: fetch again every few minutes while the page is visible.
    if (host.getAttribute("data-refresh") !== "off") {
      setInterval(function () {
        if (document.visibilityState === "visible" && host.isConnected) refresh();
      }, REFRESH_MS);
    }
  }

  function scan() {
    document.querySelectorAll("[data-satis-score]").forEach(load);
  }

  // Lets the Satis app's preview draw widgets added after the page loaded.
  window.SatisScore = { scan: scan };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan);
  else scan();
})();
