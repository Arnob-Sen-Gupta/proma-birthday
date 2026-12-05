/* ==========================================================================
   animations.js — ambient particles, confetti, scroll reveal
   Exposes window.Proma.fx = { Ambient, Confetti, Reveal }
   Everything here respects prefers-reduced-motion.
   ========================================================================== */
(function () {
  'use strict';

  var Proma = (window.Proma = window.Proma || {});
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var reduced = function () { return motionQuery.matches; };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  /* ------------------------------------------------------------------ *
   * AMBIENT — soft glowing dots, tiny sparkles and a few drifting hearts
   * drawn on ONE fixed canvas. Sprites are pre-rendered for speed.
   * ------------------------------------------------------------------ */
  var Ambient = (function () {
    var canvas, ctx, dpr, w, h, items = [], raf = 0, last = 0, running = false, density = 1;
    var sprites = {};
    var COLORS = ['232,161,179', '216,183,122', '245,200,214', '255,255,255'];

    function sprite(rgb) {
      if (sprites[rgb]) return sprites[rgb];
      var c = document.createElement('canvas');
      c.width = c.height = 64;
      var g = c.getContext('2d');
      var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(' + rgb + ',.95)');
      grad.addColorStop(.35, 'rgba(' + rgb + ',.35)');
      grad.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      sprites[rgb] = c;
      return c;
    }

    function make(kind) {
      return {
        kind: kind,
        x: rand(0, w), y: rand(0, h),
        size: kind === 'glow' ? rand(14, 46) : kind === 'heart' ? rand(9, 15) : rand(3, 7),
        vx: rand(-.12, .12), vy: -rand(.1, .4),
        a: kind === 'glow' ? rand(.25, .6) : rand(.3, .8),
        phase: rand(0, 6.28), speed: rand(.4, 1.2),
        rgb: kind === 'heart' ? '232,161,179' : kind === 'spark' ? '216,183,122' : COLORS[(Math.random() * COLORS.length) | 0]
      };
    }

    function populate() {
      var total = Math.round(Math.min(46, Math.max(14, w / 38)) * density);
      items = [];
      for (var i = 0; i < total; i++) {
        var r = Math.random();
        items.push(make(r < .58 ? 'glow' : r < .86 ? 'spark' : 'heart'));
      }
    }

    function drawHeart(x, y, s, a, rgb) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s / 16, s / 16);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(-14, -3, -7, -12, 0, -5);
      ctx.bezierCurveTo(7, -12, 14, -3, 0, 6);
      ctx.fill();
      ctx.restore();
    }

    function drawSpark(x, y, s, a, rgb) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgb(' + rgb + ')';
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * .14, -s * .14, s, 0);
      ctx.quadraticCurveTo(s * .14, s * .14, 0, s); ctx.quadraticCurveTo(-s * .14, s * .14, -s, 0);
      ctx.quadraticCurveTo(-s * .14, -s * .14, 0, -s); ctx.fill();
      ctx.restore();
    }

    function frame(t) {
      raf = requestAnimationFrame(frame);
      var minGap = w < 700 ? 32 : 16; /* ~30fps on phones */
      if (t - last < minGap) return;
      var dt = Math.min((t - last) / 16.7, 3);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        p.x += p.vx * dt + Math.sin(t / 1800 * p.speed + p.phase) * .12 * dt;
        p.y += p.vy * dt;
        if (p.y < -60) { p.y = h + 40; p.x = rand(0, w); }
        if (p.x < -60) p.x = w + 40; else if (p.x > w + 60) p.x = -40;
        var tw = .55 + .45 * Math.sin(t / 900 * p.speed + p.phase);
        if (p.kind === 'glow') {
          ctx.globalAlpha = p.a * (.7 + .3 * tw);
          ctx.drawImage(sprite(p.rgb), p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
        } else if (p.kind === 'spark') {
          drawSpark(p.x, p.y, p.size * (.6 + .5 * tw), p.a * tw, p.rgb);
        } else {
          drawHeart(p.x, p.y, p.size, .2 + .18 * tw, p.rgb);
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawStatic() {
      ctx.clearRect(0, 0, w, h);
      items.forEach(function (p) {
        if (p.kind === 'glow') { ctx.globalAlpha = p.a * .8; ctx.drawImage(sprite(p.rgb), p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); }
      });
      ctx.globalAlpha = 1;
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var nw = window.innerWidth, nh = window.innerHeight;
      var firstRun = !w;
      /* mobile browsers fire resize when the URL bar hides — ignore small height changes */
      if (!firstRun && nw === w && Math.abs(nh - h) < 140) return;
      w = nw; h = nh;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      populate();
      if (reduced()) drawStatic();
    }

    function start() {
      if (running || reduced()) return;
      running = true; last = 0; raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; cancelAnimationFrame(raf); }

    return {
      init: function (opts) {
        canvas = document.getElementById('ambient');
        if (!canvas || !canvas.getContext) return;
        ctx = canvas.getContext('2d');
        density = (opts && opts.density) || 1;
        resize();
        var timer;
        window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(resize, 150); });
        document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
        if (reduced()) { drawStatic(); } else { start(); }
        if (motionQuery.addEventListener) {
          motionQuery.addEventListener('change', function () { if (reduced()) { stop(); drawStatic(); } else { start(); } });
        }
      }
    };
  })();

  /* ------------------------------------------------------------------ *
   * CONFETTI — one lazily-created overlay canvas, auto-stops when empty
   * ------------------------------------------------------------------ */
  var Confetti = (function () {
    var canvas, ctx, w, h, dpr, parts = [], raf = 0, running = false;
    var COLORS = ['#E8A1B3', '#F5DCE3', '#D8B77A', '#FFFFFF', '#F3C0CE', '#EBD3A4', '#CF7E98'];
    var MAX = 420;

    function ensure() {
      if (canvas) return true;
      canvas = document.createElement('canvas');
      canvas.className = 'confetti-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
      return !!ctx;
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function add(x, y, vx, vy) {
      if (parts.length > MAX) return;
      parts.push({
        x: x, y: y, vx: vx, vy: vy, rot: rand(0, 6.28), vr: rand(-.25, .25),
        w: rand(6, 11), h: rand(4, 7), color: COLORS[(Math.random() * COLORS.length) | 0],
        shape: Math.random() < .25 ? 'dot' : 'rect', flutter: rand(0, 6.28), fs: rand(.08, .2), life: rand(140, 230)
      });
    }
    function loop() {
      raf = requestAnimationFrame(loop);
      ctx.clearRect(0, 0, w, h);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.vy += .13; p.vx *= .985; p.vy *= .985;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.flutter += p.fs; p.life -= 1;
        if (p.y > h + 24 || p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, p.life / 40);
        ctx.fillStyle = p.color;
        if (p.shape === 'dot') { ctx.beginPath(); ctx.arc(0, 0, p.h * .6, 0, 6.28); ctx.fill(); }
        else { ctx.scale(1, Math.cos(p.flutter)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        ctx.restore();
      }
      if (!parts.length) { running = false; cancelAnimationFrame(raf); ctx.clearRect(0, 0, w, h); }
    }
    function kick() { if (!running) { running = true; raf = requestAnimationFrame(loop); } }

    return {
      burst: function (x, y, count) {
        if (reduced() || !ensure()) return;
        count = count || 90;
        for (var i = 0; i < count; i++) {
          var ang = rand(0, 6.28), sp = rand(3, 11);
          add(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp - 4);
        }
        kick();
      },
      rain: function (ms) {
        if (reduced() || !ensure()) return;
        var end = performance.now() + (ms || 2600);
        (function drip() {
          if (performance.now() > end) return;
          var n = w < 700 ? 3 : 5;
          for (var i = 0; i < n; i++) add(rand(0, w), -12, rand(-1.5, 1.5), rand(1, 4));
          kick();
          setTimeout(drip, 90);
        })();
      }
    };
  })();

  /* ------------------------------------------------------------------ *
   * REVEAL — [data-reveal] fades in as it enters the viewport, staggered
   * ------------------------------------------------------------------ */
  var Reveal = (function () {
    function show(el) {
      el.classList.add('is-in');
      el.dispatchEvent(new CustomEvent('reveal', { bubbles: true }));
      /* hand hover transitions back once the entrance has finished */
      setTimeout(function () { el.style.transitionDelay = ''; }, 1500);
    }
    return {
      init: function (root) {
        var els = Array.prototype.slice.call((root || document).querySelectorAll('[data-reveal]:not(.is-in)'));
        if (!els.length) return;
        if (!('IntersectionObserver' in window) || reduced()) { els.forEach(show); return; }
        var io = new IntersectionObserver(function (entries) {
          var batch = entries.filter(function (e) { return e.isIntersecting; });
          batch.forEach(function (entry, i) {
            entry.target.style.transitionDelay = Math.min(i, 9) * 70 + 'ms';
            show(entry.target);
            io.unobserve(entry.target);
          });
        }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
        els.forEach(function (el) { io.observe(el); });
      }
    };
  })();

  Proma.fx = { Ambient: Ambient, Confetti: Confetti, Reveal: Reveal, reducedMotion: reduced };
})();
