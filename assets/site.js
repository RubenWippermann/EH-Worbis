(function(){"use strict";try{var o=localStorage.getItem("ehd-theme");(o==="dark"||o==="light")&&document.documentElement.setAttribute("data-theme",o)}catch(t){}function d(){var t=document.documentElement.getAttribute("data-theme");t||(t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var r=t==="dark"?"light":"dark";document.documentElement.setAttribute("data-theme",r);try{localStorage.setItem("ehd-theme",r)}catch(e){}}function f(){var t=document.querySelector(".menu-toggle");t&&(t.addEventListener("click",function(){var n=document.body.classList.toggle("menu-open");t.setAttribute("aria-expanded",n?"true":"false"),t.setAttribute("aria-label",n?"Men\xFC schlie\xDFen":"Men\xFC \xF6ffnen")}),Array.prototype.forEach.call(document.querySelectorAll(".nav-links a"),function(n){n.addEventListener("click",function(){document.body.classList.remove("menu-open"),t.setAttribute("aria-expanded","false")})}),document.addEventListener("keydown",function(n){n.key==="Escape"&&(document.body.classList.remove("menu-open"),t.setAttribute("aria-expanded","false"))}));var r=document.querySelector(".site-header");if(r){var e=function(){r.classList.toggle("is-stuck",window.scrollY>6)};e(),window.addEventListener("scroll",e,{passive:!0})}Array.prototype.forEach.call(document.querySelectorAll("[data-theme-toggle]"),function(n){n.addEventListener("click",d)})}function m(t){var r=t.querySelectorAll?t.querySelectorAll(".stat b"):[];Array.prototype.forEach.call(r,function(e){var n=(e.textContent||"").trim();if(!/^\d{1,5}$/.test(n)||e.dataset.gezaehlt)return;e.dataset.gezaehlt="1";var a=parseInt(n,10),i=null;e.style.fontVariantNumeric="tabular-nums",e.textContent="0";function l(u){i===null&&(i=u);var s=Math.min((u-i)/600,1);e.textContent=String(Math.round(a*s)),s<1&&requestAnimationFrame(l)}requestAnimationFrame(l)})}function h(){var t=document.querySelectorAll(".rv");if(t.length){if(!("IntersectionObserver"in window)||window.matchMedia("(prefers-reduced-motion: reduce)").matches){Array.prototype.forEach.call(t,function(e){e.classList.add("in")});return}var r=new IntersectionObserver(function(e){e.forEach(function(n){n.isIntersecting&&(n.target.classList.add("in"),m(n.target),r.unobserve(n.target))})},{rootMargin:"0px 0px -8% 0px",threshold:.06});Array.prototype.forEach.call(t,function(e,n){e.style.transitionDelay=Math.min(n%4,3)*70+"ms",r.observe(e)}),setTimeout(function(){Array.prototype.forEach.call(t,function(e){e.getBoundingClientRect().top<window.innerHeight&&e.classList.add("in")})},2500)}}function y(){var t=document.getElementById("koopHinweis");if(!t)return;var r=document.querySelectorAll('input[name="kursart"][data-traeger]');if(!r.length)return;function e(){var n=!1;Array.prototype.forEach.call(r,function(a){a.checked&&a.getAttribute("data-traeger")==="bww"&&(n=!0)}),t.hidden=!n}Array.prototype.forEach.call(r,function(n){n.addEventListener("change",e)}),e()}function g(){var t=String(new Date().getFullYear());Array.prototype.forEach.call(document.querySelectorAll("[data-year]"),function(r){r.textContent=t})}function p(){if(location.hash){var t=document.getElementById(location.hash.slice(1));t&&setTimeout(function(){t.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})},120)}}function c(){f(),h(),y(),g(),p()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",c):c()})();
/* UTM-Durchreichung (Website Manager/BL 20.10.): kommt ein Besucher mit utm_* auf die Seite, gehen genau diese Werte an Links nach software-wippermann.de/buchen und /inhouse. Nie eigene utm_*, keine Speicherung. quelle=erstehilfe-worbis fuer /inhouse. */
(function(){"use strict";var K=["utm_source","utm_medium","utm_campaign","utm_term","utm_content"],Q="erstehilfe-worbis",P;function r(){if(P)return P;P=[];try{var u=new URLSearchParams(location.search);K.forEach(function(k){var v=(u.get(k)||"").toLowerCase();/^[a-z0-9-]{1,80}$/.test(v)&&P.push([k,v])})}catch(e){}return P}function d(a){try{if(!a||!a.href||a.dataset.utmOk)return;var u=new URL(a.href);if(u.hostname!=="software-wippermann.de"||!/^\/(buchen|inhouse)(\/|$)/.test(u.pathname))return;var c=!1;r().forEach(function(p){u.searchParams.has(p[0])||(u.searchParams.set(p[0],p[1]),c=!0)});/^\/inhouse(\/|$)/.test(u.pathname)&&!u.searchParams.has("quelle")&&(u.searchParams.set("quelle",Q),c=!0);c&&(a.href=u.toString());a.dataset.utmOk="1"}catch(e){}}function t(e){var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;a&&d(a)}function i(){document.querySelectorAll('a[href*="software-wippermann.de/"]').forEach(d)}["mousedown","touchstart","keydown","focusin"].forEach(function(n){document.addEventListener(n,t,{capture:!0,passive:!0})});document.readyState==="loading"?document.addEventListener("DOMContentLoaded",i):i()})();

/* WA-054 (Web-Totalprüfung): Links, die in einem neuen Tab öffnen, für Screenreader ankündigen (auch dynamisch erzeugte Terminzeilen). */
(function () {
  var T = " (öffnet in neuem Tab)";
  function f() {
    var l = document.querySelectorAll('a[target="_blank"]:not([data-ext])');
    for (var i = 0; i < l.length; i++) {
      var a = l[i]; a.setAttribute("data-ext", "1");
      var tx = (a.textContent || "").toLowerCase(), al = (a.getAttribute("aria-label") || "").toLowerCase();
      if (tx.indexOf("neuem tab") > -1 || tx.indexOf("neuen tab") > -1 || tx.indexOf("neues fenster") > -1 || al.indexOf("neu") > -1) continue;
      var s = document.createElement("span"); s.className = "sr-only"; s.textContent = T; a.appendChild(s);
    }
  }
  f();
  if (window.MutationObserver && document.body) {
    var t; new MutationObserver(function () { clearTimeout(t); t = setTimeout(f, 150); }).observe(document.body, { childList: true, subtree: true });
  }
})();

;(function(){/* Keine Textwände (Ruben 11.12.): lange Absatzfolgen klappen unter „Mehr Infos“ ein; Text bleibt im HTML. */
function los(){var m=document.querySelector("main")||document.body;
if(/(agb|datenschutz|impressum|widerruf|barriere)/i.test(location.pathname)||m.__mehr)return;m.__mehr=1;
var st=document.createElement("style");st.textContent="details.mehr{margin:.25em 0 1em;text-align:inherit}details.mehr>summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center;gap:.4em;text-decoration:underline;text-underline-offset:3px}";document.head.appendChild(st);
function passt(e){return e&&/^(P|UL|OL|H3|H4|TABLE|BLOCKQUOTE)$/.test(e.tagName)&&!e.querySelector("input,button,select,textarea,img,[data-termine]")&&!/(^| )(btn|knopf|stand|status|btn-row)/.test(e.className)}
function w(e){return e.textContent.trim().split(/\s+/).length}
m.querySelectorAll("h2").forEach(function(h){if(h.closest("details,form,nav,footer,aside,[role=dialog]"))return;
var r=[],e=h.nextElementSibling;while(passt(e)){r.push(e);e=e.nextElementSibling}
/* T-1934: unter der Überschrift bleibt immer der erste Inhalt sichtbar (Zwischenüberschriften und kurze Einleitungen zählen nicht allein); nur Listen über 120 Wörter klappen ganz ein und sagen, was dahinter steckt. */
var start=0,sicht=0;while(start<r.length&&(sicht<15||/^H/.test(r[start-1].tagName))){if(!/^H/.test(r[start].tagName))sicht+=w(r[start]);start++}
var lang=r.length&&/^(UL|OL)$/.test(r[0].tagName)&&w(r[0])>120;if(lang)start=0;
var rest=r.slice(start),n=rest.reduce(function(s,x){return s+w(x)},0);if(n<60)return;
var d=document.createElement("details"),s=document.createElement("summary");d.className="mehr";s.textContent=lang?"Alle "+r[0].children.length+" Punkte anzeigen":"Mehr Infos";d.appendChild(s);h.parentNode.insertBefore(d,rest[0]);rest.forEach(function(x){d.appendChild(x)})});
function auf(){var t=location.hash&&document.getElementById(location.hash.slice(1));var d=t&&t.closest("details.mehr");if(d){d.open=true;t.scrollIntoView()}}
auf();addEventListener("hashchange",auf);addEventListener("beforeprint",function(){document.querySelectorAll("details.mehr").forEach(function(d){d.open=true})})}
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",los):los()})();

/* T-1545: vorgerenderte Terminzeilen mit Beginn vor heute ausblenden (nur Anzeige, keine Daten) */
(function(){var M={Jan:0,Feb:1,"Mär":2,Apr:3,Mai:4,Jun:5,Jul:6,Aug:7,Sep:8,Okt:9,Nov:10,Dez:11},h=new Date();h.setHours(0,0,0,0);
function los(){document.querySelectorAll("[data-prerendered] .termin-row").forEach(function(r){var b=r.querySelector(".termin-date b"),m=b&&/^(\d{1,2})\.\s*(\S{3})\S*\.?\s*(\d{4})/.exec(b.textContent.trim());
if(m&&m[2] in M&&new Date(+m[3],M[m[2]],+m[1])<h)r.style.display="none"})}
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",los):los()})();
