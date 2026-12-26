/*!
 * Satis in-app feedback widget. Shows a survey inside a software product.
 *
 *   <script src="https://satis-app.com/widget.js" data-survey="SURVEY_CODE" async></script>
 *
 * Options (attributes on the script tag):
 *   data-survey    the survey code from Satis (required)
 *   data-lang      "ar" or "en" (default: the page's language, else the survey's default)
 *   data-position  "end" (default) or "start" — which bottom corner the button sits in
 *   data-button    "false" to hide the floating button and open the survey from your own menu
 *
 * From your app's code:
 *   window.Satis = window.Satis || [];
 *   Satis.push(["identify", { user: "u_1842", plan: "pro", version: "4.2.0" }]); // details saved with the answer
 *   Satis.push(["open"]);   // open the survey (for example from a "Give feedback" menu item)
 *   Satis.push(["close"]);
 *
 * Send an internal ID, never an email or a name: details are shown to your team next to the answer.
 */
(function () {
  "use strict";
  var script = document.currentScript || document.querySelector('script[src*="widget.js"][data-survey]');
  if (!script || window.__satisWidget) return;
  window.__satisWidget = true;

  var code = script.getAttribute("data-survey") || "";
  if (!/^[A-Za-z0-9]{8,16}$/.test(code)) return;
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

  function surveyUrl() {
    var query = new URLSearchParams(details);
    query.set("embed", "1");
    return origin + "/s/" + code + (lang ? "/" + lang : "") + "?" + query.toString();
  }

  function css(el, styles) { for (var k in styles) el.style[k] = styles[k]; }

  function open() {
    if (overlay) return;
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
    frame.src = surveyUrl();
    frame.title = label;
    css(frame, { width: "100%", height: "100%", border: "0", display: "block" });

    panel.appendChild(x);
    panel.appendChild(frame);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    if (button) button.setAttribute("aria-expanded", "true");
    x.focus();
  }

  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = frame = null;
    if (button) button.setAttribute("aria-expanded", "false");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function run(command) {
    if (!command || !command.length) return;
    if (command[0] === "identify" && command[1] && typeof command[1] === "object") details = clean(command[1]);
    else if (command[0] === "open") open();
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
    css(button, { position: "fixed", bottom: "20px", [side]: "20px", zIndex: "2147483645", display: "inline-flex", alignItems: "center", gap: "8px", padding: "12px 18px", border: "0", borderRadius: "999px", background: "#2B3AF3", color: "#fff", font: "600 15px/1 system-ui, -apple-system, Segoe UI, sans-serif", cursor: "pointer", boxShadow: "0 0 0 2px #0B0D12, 4px 4px 0 2px #0B0D12" });
    button.addEventListener("click", open);
    document.body.appendChild(button);
  }
  if (showButton) {
    if (document.body) mountButton();
    else document.addEventListener("DOMContentLoaded", mountButton);
  }

  // Commands pushed before the script loaded, then everything after.
  var queue = Array.isArray(window.Satis) ? window.Satis : [];
  window.Satis = { push: run };
  for (var i = 0; i < queue.length; i++) run(queue[i]);
})();
