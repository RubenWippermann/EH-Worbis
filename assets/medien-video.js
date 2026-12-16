/* medien-16-12: Videos starten automatisch, sobald sichtbar; bei reduzierter Bewegung bleibt das Poster. */
(function(){var vs=document.querySelectorAll("video.mv");if(!vs.length)return;
if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches){vs.forEach(function(v){v.removeAttribute("autoplay")});return;}
function lade(v){if(v.dataset.geladen)return;v.dataset.geladen="1";v.querySelectorAll("source[data-src]").forEach(function(s){s.src=s.dataset.src});v.load();}
if(!("IntersectionObserver" in window)){vs.forEach(function(v){lade(v);v.play().catch(function(){})});return;}
var io=new IntersectionObserver(function(es){es.forEach(function(e){var v=e.target;if(e.isIntersecting){lade(v);var p=v.play();if(p)p.catch(function(){})}else if(!v.paused)v.pause();})},{rootMargin:"200px 0px"});
vs.forEach(function(v){io.observe(v)});})();
