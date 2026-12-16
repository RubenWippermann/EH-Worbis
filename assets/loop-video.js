/* Bildschleifen: starten erst im Sichtfeld, pausieren ausserhalb. Bei prefers-reduced-motion,
   saveData oder 2g bleibt das Standbild. Stumm, mit Pause-Knopf. */
(function () {
  var boxes = document.querySelectorAll(".loop-video");
  var c = navigator.connection || {};
  if (!boxes.length || !window.IntersectionObserver) return;
  if (c.saveData || /(^|slow-)2g$/.test(c.effectiveType || "")) return;
  if (window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  Array.prototype.forEach.call(boxes, function (box) {
    var v = box.querySelector("video"), btn = box.querySelector(".loop-video-pause"), stop = false;
    if (!v || !btn) return;
    function play() {
      v.muted = true;
      if (!v.getAttribute("src")) v.src = v.getAttribute("data-src");
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    }
    v.addEventListener("playing", function () { v.classList.add("an"); btn.hidden = false; });
    btn.addEventListener("click", function () {
      stop = !v.paused;
      if (stop) v.pause(); else play();
      btn.setAttribute("aria-label", stop ? "Video abspielen" : "Video pausieren");
      btn.setAttribute("data-state", stop ? "pause" : "play");
    });
    new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) v.pause(); else if (!stop) play();
    }, { threshold: 0.25 }).observe(box);
  });
})();
