/*!
 * Satis in-app feedback widget. Shows surveys inside a software product.
 *
 *   <script src="https://satis-app.com/widget.js" data-key="INSTALL_CODE" async></script>
 *
 * One install code per business. Each touchpoint's rule, set in Satis without code, decides when
 * its survey appears (from the feedback button, after time on a page, or after an action), who
 * sees it, on which pages and how often.
 *
 * Options (attributes on the script tag):
 *   data-key       the business's install code from Satis
 *   data-survey    instead of data-key: one survey code, opened only from the button or "open"
 *   data-lang      "ar" or "en" (default: the page's language, else the survey's default)
 *   data-position  "end" (default) or "start": which bottom corner the button sits in
 *   data-button    "false" to hide the floating button and open the survey from your own menu
 *
 * From your app's code:
 *   window.Satis = window.Satis || [];
 *   Satis.push(["identify", { user: "u_1842", plan: "pro", version: "4.2.0" }]); // who is using the app
 *   Satis.push(["track", "exported_report"]);  // an action that a rule can react to
 *   Satis.push(["open"]);                      // open the feedback-button survey from your own menu
 *   Satis.push(["close"]);
 *
 * Send an internal ID, never an email or a name: details are shown to your team next to the answer.
 */
(function () {
  "use strict";
  var script = document.currentScript || document.querySelector('script[src*="widget.js"][data-key], script[src*="widget.js"][data-survey]');
  if (!script || window.__satisWidget) return;
  window.__satisWidget = true;

  var key = script.getAttribute("data-key") || "";
  if (!/^[a-z0-9]{12,32}$/.test(key)) key = "";
  // The survey the button and "open" show: the touchpoint set to the feedback button.
  var code = script.getAttribute("data-survey") || "";
  if (!/^[A-Za-z0-9]{8,16}$/.test(code)) code = "";
  if (!key && !code) return;
  var origin = new URL(script.src, location.href).origin;
  var pageLang = (script.getAttribute("data-lang") || document.documentElement.lang || "").slice(0, 2).toLowerCase();
  var lang = pageLang === "ar" || pageLang === "en" ? pageLang : "";
  var rtl = lang === "ar" || document.documentElement.dir === "rtl";
  var side = (script.getAttribute("data-position") || "end") === "start" ? (rtl ? "right" : "left") : rtl ? "left" : "right";
  var showButton = script.getAttribute("data-button") !== "false";
  var label = lang === "ar" ? "رأيك" : "Feedback";
  var closeLabel = lang === "ar" ? "إغلاق" : "Close";
  var details = {};
  var overlay, frame, button, lastFocus;

  // Details are IDs and attributes, never personal data: names, emails and phones are dropped.
  var PERSONAL_KEY = /(^|_)(email|e_mail|mail|name|phone|mobile|tel)(_|$)/;
  var EMAIL = /[^@\s]+@[^@\s]+\.[^@\s]+/;

  function clean(input) {
    var out = {};
    var count = 0;
    for (var key in input) {
      if (!Object.prototype.hasOwnProperty.call(input, key) || count >= 10) continue;
      var value = input[key];
      if (!/^[a-z][a-z0-9_]{0,31}$/.test(key) || PERSONAL_KEY.test(key) || (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean")) continue;
      value = String(value).trim().slice(0, 120);
      if (EMAIL.test(value)) continue;
      if (value) { out[key] = value; count++; }
    }
    return out;
  }

  function surveyUrl(survey) {
    var query = new URLSearchParams(details);
    query.set("embed", "1");
    return origin + "/s/" + survey + (lang ? "/" + lang : "") + "?" + query.toString();
  }

  function css(el, styles) { for (var k in styles) el.style[k] = styles[k]; }

  function open(survey) {
    survey = typeof survey === "string" && /^[A-Za-z0-9]{8,16}$/.test(survey) ? survey : code;
    if (overlay || !survey) return false;
    lastFocus = document.activeElement;
    var small = window.matchMedia("(max-width: 520px)").matches;
    overlay = document.createElement("div");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", label);
    // Physical left/right are worked out above, so lay out without the page's text direction.
    css(overlay, { direction: "ltr", position: "fixed", inset: "0", zIndex: "2147483646", background: "rgba(11,13,18,.45)", display: "flex", alignItems: small ? "stretch" : "flex-end", justifyContent: small ? "stretch" : side === "right" ? "flex-end" : "flex-start", padding: small ? "0" : "24px" });
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });

    var panel = document.createElement("div");
    css(panel, { position: "relative", width: small ? "100%" : "400px", height: small ? "100%" : "min(640px, calc(100vh - 48px))", background: "#fff", borderRadius: small ? "0" : "20px", overflow: "hidden", border: "2px solid #0B0D12", boxShadow: small ? "none" : "8px 8px 0 #0B0D12" });

    var x = document.createElement("button");
    x.type = "button";
    x.setAttribute("aria-label", closeLabel);
    x.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    css(x, { position: "absolute", top: "10px", [rtl ? "left" : "right"]: "10px", width: "36px", height: "36px", border: "0", borderRadius: "999px", background: "#F4F5F7", color: "#0B0D12", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: "1" });
    x.addEventListener("click", close);

    frame = document.createElement("iframe");
    frame.src = surveyUrl(survey);
    frame.title = label;
    css(frame, { width: "100%", height: "100%", border: "0", display: "block" });

    panel.appendChild(x);
    panel.appendChild(frame);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    if (button) button.setAttribute("aria-expanded", "true");
    x.focus();
    return true;
  }

  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = frame = null;
    if (button) button.setAttribute("aria-expanded", "false");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ───────── Rules (install code only) ─────────
  var DAY = 86400000;
  var config = null;
  var storeKey = "satis:" + key;
  var seen = { events: {}, details: {} };
  var reportTimer;
  var pageSince = Date.now();
  var pagePath = location.pathname + location.search;
  var firedOnPage = {};
  var early = [];

  function load() {
    try { return JSON.parse(localStorage.getItem(storeKey)) || {}; } catch { return {}; }
  }
  function save(state) {
    try { localStorage.setItem(storeKey, JSON.stringify(state)); } catch { /* private mode: rules still work for this page */ }
  }

  function matches(rule) {
    if (rule.page && pagePath.indexOf(rule.page) === -1) return false;
    for (var i = 0; i < rule.audience.length; i++) {
      var c = rule.audience[i];
      var v = details[c.key];
      // A rule about a detail the app hasn't sent doesn't apply.
      if (v === undefined) return false;
      var same = String(v).toLowerCase() === c.value.toLowerCase();
      if (c.op === "is" ? !same : same) return false;
    }
    var state = load();
    var now = Date.now();
    if (config.capDays > 0 && state.last && now - state.last < config.capDays * DAY) return false;
    var shown = state.shown || {};
    if (shown[rule.code] && now - shown[rule.code] < rule.repeatDays * DAY) return false;
    // Sampling: each customer is in or out of a touchpoint for good, not re-rolled on every page.
    state.bucket = state.bucket || {};
    if (state.bucket[rule.code] === undefined) {
      state.bucket[rule.code] = Math.floor(Math.random() * 100);
      save(state);
    }
    return state.bucket[rule.code] < rule.sample;
  }

  function show(rule) {
    if (overlay || !open(rule.code)) return;
    var state = load();
    state.last = Date.now();
    state.shown = state.shown || {};
    state.shown[rule.code] = state.last;
    save(state);
  }

  // Time on the current page, also in single-page apps where the address changes without a reload.
  function tick() {
    if (!config || document.visibilityState !== "visible") return;
    var path = location.pathname + location.search;
    if (path !== pagePath) {
      pagePath = path;
      pageSince = Date.now();
      firedOnPage = {};
    }
    var spent = (Date.now() - pageSince) / 1000;
    for (var i = 0; i < config.rules.length; i++) {
      var rule = config.rules[i];
      if (rule.trigger !== "time" || firedOnPage[rule.code] || spent < rule.delay) continue;
      firedOnPage[rule.code] = true;
      if (matches(rule)) return show(rule);
    }
  }

  function track(name) {
    if (typeof name !== "string" || !/^[a-z][a-z0-9_]{0,39}$/.test(name)) return;
    note("events", [name]);
    // Actions sent before the rules arrived are checked once they do.
    if (!config) return early.push(name);
    for (var i = 0; i < config.rules.length; i++) {
      var rule = config.rules[i];
      if (rule.trigger === "event" && rule.event === name && matches(rule)) {
        setTimeout(function (r) { return function () { show(r); }; }(rule), 800);
        return;
      }
    }
  }

  // Tells Satis the widget runs and which action and detail names it received (never values).
  function note(kind, names) {
    if (!key) return;
    var fresh = false;
    for (var i = 0; i < names.length; i++) if (!seen[kind][names[i]]) { seen[kind][names[i]] = true; fresh = true; }
    if (!fresh) return;
    clearTimeout(reportTimer);
    reportTimer = setTimeout(report, 2000);
  }
  function report() {
    var body = JSON.stringify({ host: location.hostname, events: Object.keys(seen.events).slice(0, 40), details: Object.keys(seen.details).slice(0, 20) });
    try {
      if (sessionStorage.getItem(storeKey + ":sent") === body) return;
      sessionStorage.setItem(storeKey + ":sent", body);
    } catch { /* send anyway */ }
    fetch(origin + "/api/widget/" + key + "/seen", { method: "POST", body: body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(function () {});
  }

  function start(data) {
    config = data;
    var buttonRule = null;
    for (var i = 0; i < data.rules.length; i++) if (data.rules[i].trigger === "button") { buttonRule = data.rules[i]; break; }
    if (buttonRule && !code) code = buttonRule.code;
    if (code && showButton) whenReady(mountButton);
    setInterval(tick, 1000);
    early.splice(0).forEach(track);
  }

  function run(command) {
    if (!command || !command.length) return;
    if (command[0] === "identify" && command[1] && typeof command[1] === "object") {
      details = clean(command[1]);
      note("details", Object.keys(details));
    } else if (command[0] === "track") track(command[1]);
    else if (command[0] === "open") open(command[1]);
    else if (command[0] === "close") close();
  }

  // The survey tells us when the customer has answered; close a moment after the thank-you screen.
  window.addEventListener("message", function (e) {
    if (e.origin !== origin || !frame || e.source !== frame.contentWindow) return;
    if (e.data && e.data.source === "satis" && e.data.type === "done") setTimeout(close, 2600);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

  function mountButton() {
    button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-expanded", "false");
    button.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg><span>' + label + "</span>";
    css(button, { position: "fixed", bottom: "20px", [side]: "20px", zIndex: "2147483645", display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 18px", border: "0", borderRadius: "999px", background: "#FFCF28", color: "#0B0D12", font: "600 15px/1 system-ui, -apple-system, Segoe UI, sans-serif", cursor: "pointer", boxShadow: "0 0 0 2px #0B0D12, 4px 4px 0 2px #0B0D12" });
    button.addEventListener("click", function () { open(); });
    document.body.appendChild(button);
  }
  function whenReady(fn) {
    if (document.body) fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  if (key) {
    fetch(origin + "/api/widget/" + key)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { if (data && Array.isArray(data.rules)) start(data); })
      .catch(function () {});
    whenReady(function () { report(); });
  } else if (showButton) {
    whenReady(mountButton);
  }

  // Commands pushed before the script loaded, then everything after.
  var queue = Array.isArray(window.Satis) ? window.Satis : [];
  window.Satis = { push: run };
  for (var i = 0; i < queue.length; i++) run(queue[i]);
})();
