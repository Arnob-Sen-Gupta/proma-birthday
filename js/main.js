/* ==========================================================================
   main.js — shared behaviour for every page
   Modules: Photos · Nav · Transitions · Lightbox · Music · BackToTop · Toast
            Letter · Cake · Quotes · Reasons · Celebrate
   Depends on animations.js (window.Proma.fx) which loads first.
   ========================================================================== */
(function () {
  'use strict';

  var Proma = (window.Proma = window.Proma || {});
  var fx = Proma.fx || {};
  var qs = function (s, r) { return (r || document).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = function () { return fx.reducedMotion ? fx.reducedMotion() : false; };
  var wait = function (ms) { return new Promise(function (res) { setTimeout(res, reduced() ? 0 : ms); }); };

  /* ======================================================================
     PHOTO CONFIGURATION — the ONE place that maps photographs to files.
     To use a different file name or extension, edit the `file` value only.
     ====================================================================== */
  var PHOTO_CONFIG = {
    folder: 'images/',
    /* If proma-01.jpg is not found, quietly try proma-01.jpeg / .png / .webp.
       Set to false if you want only the exact file names below. */
    tryOtherExtensions: true,
    photos: {
      '01': { file: 'proma-01.jpg', position: '50% 25%', alt: 'Proma — the featured portrait' },
      '02': { file: 'proma-02.jpg', position: '50% 30%', alt: 'Proma — photograph two' },
      '03': { file: 'proma-03.jpg', position: '50% 30%', alt: 'Proma — photograph three' },
      '04': { file: 'proma-04.jpg', position: '50% 30%', alt: 'Proma — photograph four' },
      '05': { file: 'proma-05.jpg', position: '50% 30%', alt: 'Proma — photograph five' },
      '06': { file: 'proma-06.jpg', position: '50% 30%', alt: 'Proma — photograph six' }
    }
  };

  /* ---------------------------------------------------------------- Toast */
  var Toast = (function () {
    var el, timer;
    return {
      show: function (text) {
        if (!el) {
          el = document.createElement('div');
          el.className = 'toast';
          el.setAttribute('role', 'status');
          el.setAttribute('aria-live', 'polite');
          document.body.appendChild(el);
        }
        el.textContent = text;
        requestAnimationFrame(function () { el.classList.add('is-visible'); });
        clearTimeout(timer);
        timer = setTimeout(function () { el.classList.remove('is-visible'); }, 2600);
      }
    };
  })();

  /* --------------------------------------------------------------- Photos
     Every `.photo[data-photo="NN"]` gets a real <img> inserted from the
     config above. If the file is missing the pretty placeholder stays and
     NO broken-image icon is ever shown.                                   */
  var Photos = (function () {
    var state = {};          /* id -> { status:'loaded'|'missing', url, w, h } */
    var EXT_FALLBACKS = ['jpeg', 'png', 'webp', 'JPG'];

    function candidates(id) {
      var cfg = PHOTO_CONFIG.photos[id];
      var list = [PHOTO_CONFIG.folder + cfg.file];
      if (PHOTO_CONFIG.tryOtherExtensions) {
        var base = cfg.file.replace(/\.[^.]+$/, '');
        var own = (cfg.file.match(/\.([^.]+)$/) || [])[1];
        EXT_FALLBACKS.forEach(function (ext) { if (ext !== own) list.push(PHOTO_CONFIG.folder + base + '.' + ext); });
      }
      return list;
    }

    function attach(el) {
      var id = el.getAttribute('data-photo');
      var cfg = PHOTO_CONFIG.photos[id];
      if (!cfg || el.querySelector('.photo__img')) return;
      if (state[id] && state[id].status === 'missing') { el.classList.add('has-error'); return; }

      var list = state[id] && state[id].url ? [state[id].url] : candidates(id);
      var tries = 0;
      var img = document.createElement('img');
      img.className = 'photo__img';
      img.alt = cfg.alt;
      img.decoding = 'async';
      img.loading = el.getAttribute('data-loading') === 'eager' ? 'eager' : 'lazy';
      img.style.objectPosition = cfg.position;

      img.addEventListener('load', function () {
        state[id] = { status: 'loaded', url: img.currentSrc || img.src, w: img.naturalWidth, h: img.naturalHeight };
        if (el.getAttribute('data-fit') === 'natural' && img.naturalWidth) {
          el.style.setProperty('--ratio', img.naturalWidth + ' / ' + img.naturalHeight);
        }
        el.classList.add('is-loaded');
        el.removeAttribute('role');
        el.removeAttribute('aria-label');
        el.dispatchEvent(new CustomEvent('photo:loaded', { bubbles: true }));
      });
      img.addEventListener('error', function () {
        tries += 1;
        if (tries < list.length) { img.src = list[tries]; return; }
        state[id] = { status: 'missing' };
        img.remove();                      /* no broken icon, ever */
        el.classList.add('has-error');
      });

      el.appendChild(img);
      img.src = list[0];
    }

    return {
      state: state,
      init: function () { qsa('.photo[data-photo]').forEach(attach); }
    };
  })();

  /* ------------------------------------------------------------------ Nav */
  var Nav = (function () {
    var header, toggle, panel, links, bp;

    function setOpen(open) {
      header.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (!open) { /* links drop out of the tab order when the panel is hidden */ }
    }
    function isOpen() { return header.classList.contains('is-open'); }

    return {
      init: function () {
        header = qs('.site-header');
        if (!header) return;
        toggle = qs('.nav-toggle', header);
        panel = qs('.site-nav', header);
        links = qsa('a', panel);
        bp = window.matchMedia('(min-width: 1140px)');

        /* shadow/blur after scrolling */
        var ticking = false;
        function onScroll() {
          if (ticking) return;
          ticking = true;
          requestAnimationFrame(function () { header.classList.toggle('is-scrolled', window.scrollY > 8); ticking = false; });
        }
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        if (!toggle) return;
        toggle.addEventListener('click', function () { setOpen(!isOpen()); });
        links.forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });

        document.addEventListener('keydown', function (e) {
          if (!isOpen()) return;
          if (e.key === 'Escape') { setOpen(false); toggle.focus(); return; }
          if (e.key === 'Tab') {                                  /* focus trap */
            var f = [toggle].concat(links);
            var i = f.indexOf(document.activeElement);
            if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
            else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
          }
        });
        var onBp = function () { if (bp.matches && isOpen()) setOpen(false); };
        if (bp.addEventListener) bp.addEventListener('change', onBp); else bp.addListener(onBp);
      }
    };
  })();

  /* ---------------------------------------------------------- Transitions */
  var Transitions = {
    init: function () {
      document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        var url;
        try { url = new URL(a.href, window.location.href); } catch (err) { return; }
        if (url.protocol !== window.location.protocol || url.host !== window.location.host) return;
        if (url.pathname === window.location.pathname && url.hash) return;
        if (!/\.html?$/i.test(url.pathname) && !/\/$/.test(url.pathname)) return;
        e.preventDefault();
        document.documentElement.classList.add('is-leaving');
        setTimeout(function () { window.location.href = a.href; }, reduced() ? 0 : 340);
      });
      /* coming back with the browser's back button */
      window.addEventListener('pageshow', function (e) {
        if (e.persisted) document.documentElement.classList.remove('is-leaving');
      });
    }
  };

  /* ------------------------------------------------------------- Lightbox */
  var Lightbox = (function () {
    var root, stage, media, caption, count, btnPrev, btnNext, btnClose;
    var items = [], index = 0, opener = null, touchX = null;

    var ICON = {
      close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
      prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
      next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'
    };

    function build() {
      root = document.createElement('div');
      root.className = 'lightbox';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', 'Photo viewer');
      root.innerHTML =
        '<button class="lb-btn lb-btn--close" type="button" aria-label="Close photo viewer">' + ICON.close + '</button>' +
        '<button class="lb-btn lb-btn--prev" type="button" aria-label="Previous photo">' + ICON.prev + '</button>' +
        '<div class="lightbox__stage"><div class="lightbox__media"></div>' +
        '<div class="lightbox__caption" aria-live="polite"><b></b><span></span></div></div>' +
        '<button class="lb-btn lb-btn--next" type="button" aria-label="Next photo">' + ICON.next + '</button>' +
        '<div class="lightbox__count" aria-hidden="true"></div>';
      document.body.appendChild(root);
      stage = qs('.lightbox__stage', root);
      media = qs('.lightbox__media', root);
      caption = qs('.lightbox__caption', root);
      count = qs('.lightbox__count', root);
      btnClose = qs('.lb-btn--close', root);
      btnPrev = qs('.lb-btn--prev', root);
      btnNext = qs('.lb-btn--next', root);

      btnClose.addEventListener('click', close);
      btnPrev.addEventListener('click', function () { go(-1); });
      btnNext.addEventListener('click', function () { go(1); });
      root.addEventListener('click', function (e) { if (e.target === root || e.target === stage) close(); });
      root.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
      root.addEventListener('touchend', function (e) {
        if (touchX === null) return;
        var dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }, { passive: true });
      document.addEventListener('keydown', onKey);
    }

    function onKey(e) {
      if (!root.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'Tab') {
        var f = [btnClose, btnPrev, btnNext];
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[2].focus(); }
        else if (!e.shiftKey && (i === 2 || i === -1)) { e.preventDefault(); f[0].focus(); }
      }
    }

    function render() {
      var item = items[index];
      var id = item.id;
      var st = Photos.state[id];
      media.innerHTML = '';
      if (st && st.status === 'loaded') {
        var img = document.createElement('img');
        img.src = st.url;
        img.alt = PHOTO_CONFIG.photos[id].alt + (item.text ? ' — ' + item.text : '');
        media.appendChild(img);
      } else {
        var clone = item.photo.cloneNode(true);       /* placeholder version */
        var stray = qs('.photo__img', clone);
        if (stray) stray.remove();
        clone.classList.remove('is-loaded');
        clone.removeAttribute('data-photo');
        var ratio = (clone.style.getPropertyValue('--ratio') || '4 / 5').split('/');
        clone.style.setProperty('--lb-ratio', (parseFloat(ratio[0]) / parseFloat(ratio[1] || 1)).toFixed(3));
        media.appendChild(clone);
      }
      qs('b', caption).textContent = item.no;
      qs('span', caption).textContent = item.text;
      count.textContent = (index + 1) + ' / ' + items.length;
    }

    function go(step) {
      index = (index + step + items.length) % items.length;
      stage.classList.add('is-swapping');
      setTimeout(function () { render(); stage.classList.remove('is-swapping'); }, reduced() ? 0 : 220);
    }

    function open(i, trigger) {
      if (!root) build();
      index = i; opener = trigger || null;
      render();
      root.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      btnClose.focus({ preventScroll: true });
    }
    function close() {
      root.classList.remove('is-open');
      document.body.style.overflow = '';
      if (opener) opener.focus({ preventScroll: true });
    }

    return {
      init: function () {
        var triggers = qsa('[data-lightbox]');
        if (!triggers.length) return;
        items = triggers.map(function (t) {
          var card = t.closest('.g-card');
          return {
            id: t.getAttribute('data-photo-id'),
            photo: qs('.photo', t),
            no: card ? qs('.g-card__no', card).textContent : '',
            text: card ? qs('.g-card__text', card).textContent : ''
          };
        });
        triggers.forEach(function (t, i) { t.addEventListener('click', function () { open(i, t); }); });
      }
    };
  })();

  /* ---------------------------------------------------------------- Music */
  var Music = (function () {
    var SRC = 'audio/background-music.mp3', KEY = 'proma-music', TIME_KEY = 'proma-music-time';
    var audio = null, ui = {}, prefs = { on: false, volume: 0.5 }, missing = false;

    function load() {
      try { var p = JSON.parse(localStorage.getItem(KEY) || 'null'); if (p) prefs = { on: !!p.on, volume: typeof p.volume === 'number' ? p.volume : .5 }; } catch (e) { /* ignore */ }
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ } }

    function setPlaying(on) {
      ui.root.classList.toggle('is-playing', on);
      ui.play.setAttribute('aria-pressed', String(on));
      ui.play.setAttribute('aria-label', on ? 'Pause background music' : 'Play background music');
    }
    function markMissing() {
      if (missing) return;
      missing = true; prefs.on = false; save();
      ui.root.classList.add('is-missing');
      setPlaying(false);
      Toast.show('Add audio/background-music.mp3 to turn the music on ♡');
    }
    function ensure() {
      if (audio) return audio;
      audio = new Audio();
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = prefs.volume;
      audio.addEventListener('error', markMissing);
      audio.addEventListener('loadedmetadata', function () {
        try { var t = parseFloat(sessionStorage.getItem(TIME_KEY)); if (t > 0 && t < audio.duration) audio.currentTime = t; } catch (e) { /* ignore */ }
      });
      audio.src = SRC;
      return audio;
    }
    function play(userInitiated) {
      var a = ensure();
      var p = a.play();
      if (!p || !p.then) { setPlaying(true); return; }
      p.then(function () { setPlaying(true); prefs.on = true; save(); })
        .catch(function (err) {
          if (err && (err.name === 'NotSupportedError' || missing)) markMissing();
          else if (err && err.name === 'NotAllowedError' && !userInitiated) waitForGesture();
        });
    }
    function pause() { if (audio) audio.pause(); setPlaying(false); prefs.on = false; save(); }
    function waitForGesture() {
      var once = function () { document.removeEventListener('pointerdown', once); document.removeEventListener('keydown', once); if (prefs.on && !missing) play(true); };
      document.addEventListener('pointerdown', once, { once: true });
      document.addEventListener('keydown', once, { once: true });
    }

    var I = {
      play: '<svg class="i-play" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.3-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
      pause: '<svg class="i-pause" viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>',
      vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>'
    };

    return {
      init: function () {
        load();
        var root = document.createElement('div');
        root.className = 'music';
        root.setAttribute('role', 'group');
        root.setAttribute('aria-label', 'Background music');
        root.innerHTML =
          '<button type="button" class="music__play" aria-pressed="false" aria-label="Play background music">' + I.play + I.pause + '</button>' +
          '<button type="button" class="music__vol" aria-expanded="false" aria-label="Volume">' + I.vol + '</button>' +
          '<div class="music__slider"><label class="sr-only" for="music-volume">Music volume</label>' +
          '<input id="music-volume" type="range" min="0" max="1" step="0.05" value="' + prefs.volume + '"></div>';
        document.body.appendChild(root);
        ui = { root: root, play: qs('.music__play', root), vol: qs('.music__vol', root), slider: qs('input', root) };

        ui.play.addEventListener('click', function () {
          if (ui.root.classList.contains('is-playing')) pause(); else play(true);
        });
        ui.vol.addEventListener('click', function () {
          var open = !root.classList.contains('is-vol-open');
          root.classList.toggle('is-vol-open', open);
          ui.vol.setAttribute('aria-expanded', String(open));
        });
        ui.slider.addEventListener('input', function () {
          prefs.volume = parseFloat(ui.slider.value);
          if (audio) audio.volume = prefs.volume;
          save();
        });
        window.addEventListener('pagehide', function () {
          if (audio && !audio.paused) { try { sessionStorage.setItem(TIME_KEY, String(audio.currentTime)); } catch (e) { /* ignore */ } }
        });
        if (prefs.on) play(false);     /* resume if she turned it on earlier — browsers may wait for a tap */
      }
    };
  })();

  /* ----------------------------------------------------------- BackToTop */
  var BackToTop = {
    init: function () {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'to-top';
      btn.setAttribute('aria-label', 'Back to top');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
      document.body.appendChild(btn);
      var ticking = false;
      window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () { btn.classList.toggle('is-visible', window.scrollY > 700); ticking = false; });
      }, { passive: true });
      btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); });
    }
  };

  /* ------------------------------------------------------------ Clipboard */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  /* --------------------------------------------------------------- Letter */
  var Letter = {
    init: function () {
      var env = qs('#envelope'), stage = qs('.letter-stage'), paper = qs('#letter-paper');
      if (!env || !stage || !paper) return;
      var reseal = qs('[data-reseal]');

      function openEnvelope() {
        if (env.classList.contains('is-open')) return;
        env.classList.add('is-open');
        env.setAttribute('aria-expanded', 'true');
        var r = env.getBoundingClientRect();
        if (fx.Confetti) fx.Confetti.burst(r.left + r.width / 2, r.top + r.height / 3, 38);
        wait(2300).then(readLetter);
      }
      function readLetter() {
        stage.classList.add('is-read');
        paper.hidden = false;
        paper.focus({ preventScroll: true });
        setTimeout(function () { paper.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }, 80);
      }
      function sealAgain() {
        paper.hidden = true;
        stage.classList.remove('is-read');
        env.classList.remove('is-open');
        env.setAttribute('aria-expanded', 'false');
        window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
        env.focus({ preventScroll: true });
      }
      env.addEventListener('click', openEnvelope);
      if (reseal) reseal.addEventListener('click', sealAgain);
    }
  };

  /* ----------------------------------------------------------------- Cake */
  var Cake = {
    init: function () {
      var btn = qs('.cake-btn');
      var status = qs('#wish-status');
      if (!btn) return;
      btn.addEventListener('click', function () {
        var out = !btn.classList.contains('is-out');
        btn.classList.toggle('is-out', out);
        btn.setAttribute('aria-pressed', String(out));
        if (status) status.textContent = out ? 'Wish made. I hope it finds its way to you.' : '';
        if (out && fx.Confetti) {
          var r = btn.getBoundingClientRect();
          fx.Confetti.burst(r.left + r.width / 2, r.top + r.height * .25, 80);
        }
      });
    }
  };

  /* --------------------------------------------------------------- Quotes */
  var Quotes = {
    init: function () {
      var stage = qs('#quote-stage');
      if (!stage) return;
      var cards = qsa('.quote-card');
      var quotes = cards.map(function (c) { return qs('blockquote', c).textContent.trim(); });
      var body = qs('.quote-stage__body', stage);
      var textEl = qs('.quote-stage__text', stage);
      var countEl = qs('.quote-stage__count', stage);
      var btnNext = qs('[data-next-quote]', stage);
      var btnCopy = qs('[data-copy-current]', stage);
      var current = -1, bag = [], busy = false;

      function refill() {
        bag = quotes.map(function (_, i) { return i; });
        for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
        if (bag[bag.length - 1] === current) { bag.unshift(bag.pop()); }
      }
      function pick() { if (!bag.length) refill(); return bag.pop(); }
      function show(i, animate) {
        current = i;
        var apply = function () {
          textEl.textContent = quotes[i];
          countEl.textContent = 'Quote ' + (i + 1) + ' of ' + quotes.length;
        };
        if (!animate) { apply(); return; }
        busy = true;
        body.classList.add('is-swapping');
        setTimeout(function () { apply(); body.classList.remove('is-swapping'); busy = false; }, reduced() ? 0 : 360);
      }
      function format(i) { return '“' + quotes[i] + '” — Arnob'; }

      show(pick(), false);
      btnNext.addEventListener('click', function () { if (!busy) show(pick(), true); });
      btnCopy.addEventListener('click', function () {
        Promise.resolve(copyText(format(current))).then(function (ok) { Toast.show(ok ? 'Quote copied ♡' : 'Couldn’t copy — try selecting the text'); });
      });
      cards.forEach(function (card, i) {
        var b = qs('[data-copy]', card);
        if (!b) return;
        b.addEventListener('click', function () {
          Promise.resolve(copyText(format(i))).then(function (ok) { Toast.show(ok ? 'Quote copied ♡' : 'Couldn’t copy — try selecting the text'); });
        });
      });
    }
  };

  /* -------------------------------------------------------------- Reasons */
  var Reasons = {
    init: function () {
      var grid = qs('#reasons-grid');
      if (!grid) return;
      var cards = qsa('.reason', grid);
      var fill = qs('.reasons-bar__fill');
      var readEl = qs('[data-read]');
      var lovedEl = qs('[data-loved]');
      var KEY = 'proma-loved-reasons';
      var loved = [];
      try { loved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { loved = []; }

      function saveLoved() { try { localStorage.setItem(KEY, JSON.stringify(loved)); } catch (e) { /* ignore */ } }
      function update() {
        var visible = cards.filter(function (c) { return !c.hidden; });
        var seen = visible.filter(function (c) { return c.classList.contains('is-in'); }).length;
        readEl.textContent = seen + ' of ' + visible.length + ' reasons';
        lovedEl.textContent = '♡ ' + loved.length + ' loved';
        fill.style.width = (visible.length ? seen / visible.length * 100 : 0) + '%';
      }

      cards.forEach(function (card) {
        var n = card.getAttribute('data-n');
        var b = qs('.reason__love', card);
        var on = loved.indexOf(n) > -1;
        b.setAttribute('aria-pressed', String(on));
        card.classList.toggle('is-loved', on);
        b.addEventListener('click', function () {
          var now = b.getAttribute('aria-pressed') !== 'true';
          b.setAttribute('aria-pressed', String(now));
          card.classList.toggle('is-loved', now);
          loved = now ? loved.concat(n) : loved.filter(function (x) { return x !== n; });
          saveLoved(); update();
        });
      });

      qsa('.chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
          qsa('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
          var f = chip.getAttribute('data-filter');
          cards.forEach(function (c) { c.hidden = !(f === 'all' || c.getAttribute('data-theme') === f); });
          update();
          if (fx.Reveal) fx.Reveal.init(grid);
        });
      });

      var pending = false;
      document.addEventListener('reveal', function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () { update(); pending = false; });
      });
      update();
    }
  };

  /* ------------------------------------------------------------ Celebrate */
  var Celebrate = {
    init: function () {
      qsa('[data-confetti]').forEach(function (el) {
        el.addEventListener('click', function () {
          var r = el.getBoundingClientRect();
          if (fx.Confetti) fx.Confetti.burst(r.left + r.width / 2, r.top + r.height / 2, 110);
        });
      });
      qsa('[data-lock]').forEach(function (el) {
        el.addEventListener('click', function () { if (window.PromaAuth) window.PromaAuth.lock(); });
      });
      if (document.body.hasAttribute('data-welcome-confetti') && fx.Confetti) {
        setTimeout(function () { fx.Confetti.rain(2600); }, 700);
      }
    }
  };

  /* ------------------------------------------------------------------ Boot */
  Proma.photoConfig = PHOTO_CONFIG;
  Proma.Photos = Photos;
  Proma.Toast = Toast;

  function boot() {
    if (fx.Ambient) fx.Ambient.init({ density: document.documentElement.getAttribute('data-page') === 'index' ? 1.35 : .8 });
    Photos.init();
    var isEntrance = document.documentElement.getAttribute('data-page') === 'index';
    if (!isEntrance) {
      Nav.init();
      BackToTop.init();
      Music.init();
      Lightbox.init();
      Letter.init();
      Cake.init();
      Quotes.init();
      Reasons.init();
    }
    Transitions.init();
    Celebrate.init();
    if (fx.Reveal) fx.Reveal.init();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
