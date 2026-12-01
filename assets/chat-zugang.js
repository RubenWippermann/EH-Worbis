/* WA-033 (Web-Totalprüfung): Chat-Fenster per Escape schließen, Fokus in das Fenster bzw. zurück zum Knopf. Wrapper von außen, das Widget bleibt unverändert. */
(function () {
  "use strict";
  function knopf() { return document.querySelector("#eh-assistent .eha-knopf"); }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var k = knopf();
    if (k && k.getAttribute("aria-expanded") === "true") { k.click(); k.focus(); }
  });
  function beobachte() {
    var k = knopf();
    if (!k) return false;
    new MutationObserver(function () {
      if (k.getAttribute("aria-expanded") === "true") {
        var f = document.querySelector("#eh-assistent textarea, #eh-assistent input[type=text], #eh-assistent input:not([type])");
        if (f) setTimeout(function () { f.focus(); }, 50);
      }
    }).observe(k, { attributes: true, attributeFilter: ["aria-expanded"] });
    return true;
  }
  if (!beobachte()) {
    var n = 0, t = setInterval(function () { if (beobachte() || ++n > 40) clearInterval(t); }, 250);
  }
})();
