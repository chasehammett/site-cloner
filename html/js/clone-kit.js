// clone-kit.js: scroll behaviour for the plain-HTML target, no dependencies.
// Mirrors src/components/clone-kit. Wire it up with data attributes:
//
//   <section data-pinned data-boundaries="0.122,0.657"
//            data-boundaries-mobile="0.303,0.744" data-mobile-query="(max-width: 800px)" style="height:440vh">
//     <div data-stage style="position:sticky; top:72px; height:calc(100vh - 72px)">
//       <div data-scene>...scene 1...</div>
//       <div data-scene>...scene 2...</div>
//       <canvas data-sequence="/sites/x/sequences/home-desktop-scene1" data-frames="87"
//               data-sequence-mobile="/sites/x/sequences/home-mobile-scene1" data-frames-mobile="87"
//               data-mobile-query="(max-width: 800px)" width="696" height="696"></canvas>
//     </div>
//   </section>
//
// The active scene gets the class "is-active"; the stage gets --progress (0-1)
// and data-active-scene, so CSS can do the rest.
//
// For sources that crossfade with scroll, add the brief's opacity curves:
//   data-curves='[[[0,1],[0.28,1],[0.31,0]],[[0.28,0],[0.33,1]]]'  (one curve per scene)
//   data-curves-mobile='...'  (optional, uses data-mobile-query)
// Scenes then follow the curves exactly instead of switching at boundaries.
(function () {
  "use strict";

  function activeScene(progress, boundaries) {
    var active = 0;
    for (var i = 0; i < boundaries.length; i++) if (progress >= boundaries[i]) active++;
    return active;
  }

  function curveAt(curve, progress) {
    if (!curve || !curve.length) return 1;
    if (progress <= curve[0][0]) return curve[0][1];
    for (var i = 1; i < curve.length; i++) {
      if (progress <= curve[i][0]) {
        var x0 = curve[i - 1][0], y0 = curve[i - 1][1], x1 = curve[i][0], y1 = curve[i][1];
        return x1 === x0 ? y1 : y0 + ((y1 - y0) * (progress - x0)) / (x1 - x0);
      }
    }
    return curve[curve.length - 1][1];
  }

  function progressOf(track, stage) {
    var stickyTop = parseFloat(getComputedStyle(stage).top) || 0;
    var start = track.getBoundingClientRect().top + window.scrollY - stickyTop;
    var range = track.offsetHeight - stage.offsetHeight;
    return range > 0 ? Math.min(1, Math.max(0, (window.scrollY - start) / range)) : 0;
  }

  function sequence(canvas) {
    var ctx = canvas.getContext("2d");
    var images = [];
    var current = null;
    function source() {
      var q = canvas.getAttribute("data-mobile-query");
      var mobile = q && canvas.hasAttribute("data-sequence-mobile") && window.matchMedia(q).matches;
      return {
        path: canvas.getAttribute(mobile ? "data-sequence-mobile" : "data-sequence"),
        frames: Number(canvas.getAttribute(mobile ? "data-frames-mobile" : "data-frames")),
        format: canvas.getAttribute("data-format") || "webp",
      };
    }
    function load() {
      var s = source();
      if (current && current.path === s.path) return;
      current = s;
      images = [];
      for (var i = 0; i < s.frames; i++) {
        var img = new Image();
        img.decoding = "async";
        img.src = s.path + "/frame-" + String(i + 1).padStart(3, "0") + "." + s.format;
        images.push(img);
      }
    }
    function draw(progress) {
      if (!current) return;
      var target = Math.round(progress * (current.frames - 1));
      for (var d = 0; d < current.frames; d++) {
        var picks = [target - d, target + d];
        for (var k = 0; k < 2; k++) {
          var img = images[picks[k]];
          if (img && img.complete && img.naturalWidth) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            return;
          }
        }
      }
      var wanted = images[target];
      if (wanted) wanted.addEventListener("load", function () { draw(progress); }, { once: true });
    }
    load();
    window.addEventListener("resize", load);
    return draw;
  }

  function pinned(track) {
    var stage = track.querySelector("[data-stage]");
    if (!stage) return;
    var list = function (attr) { return (track.getAttribute(attr) || "").split(",").filter(Boolean).map(Number); };
    var query = track.getAttribute("data-mobile-query");
    var mobile = function (attr) { return query && track.hasAttribute(attr + "-mobile") && window.matchMedia(query).matches; };
    var boundaries = function () {
      return mobile("data-boundaries") ? list("data-boundaries-mobile") : list("data-boundaries");
    };
    var curves = function () {
      var attr = mobile("data-curves") ? "data-curves-mobile" : "data-curves";
      return track.hasAttribute(attr) ? JSON.parse(track.getAttribute(attr)) : null;
    };
    var scenes = stage.querySelectorAll("[data-scene]");
    var draws = Array.prototype.map.call(stage.querySelectorAll("canvas[data-sequence]"), sequence);
    var frame = 0;
    function update() {
      frame = 0;
      var p = progressOf(track, stage);
      var active = activeScene(p, boundaries());
      stage.style.setProperty("--progress", String(p));
      stage.setAttribute("data-active-scene", String(active));
      var c = curves();
      for (var i = 0; i < scenes.length; i++) {
        scenes[i].classList.toggle("is-active", i === active);
        scenes[i].setAttribute("aria-hidden", i === active ? "false" : "true");
        if (c && c[i]) {
          var o = curveAt(c[i], p);
          scenes[i].style.transition = "none";
          scenes[i].style.opacity = String(o);
          scenes[i].style.visibility = o > 0.01 ? "visible" : "hidden";
        }
      }
      draws.forEach(function (draw) { draw(p); });
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-pinned]"), pinned);
  }
  window.CloneKit = { init: init, activeScene: activeScene, curveAt: curveAt };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
