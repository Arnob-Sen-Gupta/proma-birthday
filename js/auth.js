/* ==========================================================================
   auth.js — session-based entrance + page protection
   Loaded synchronously in <head> of EVERY page so that protected pages
   redirect before anything is painted.

   ⚠ SECURITY NOTE: this is a *client-side* gate. The password lives in this
   file, so anyone who opens the browser's developer tools can read it.
   It is a sweet "secret door" for a surprise — not real security.
   ========================================================================== */
(function () {
  'use strict';

  /* ---- Easy settings ---------------------------------------------------- */
  var CONFIG = {
    password: 'Happy Birthday Proma',            // the secret word (case-insensitive)
    storageKey: 'proma-unlocked', // sessionStorage key
    entrancePage: 'index.html',
    nextPage: 'birthday.html',
    hintAfterAttempts: 2,         // show the hint after this many wrong tries
    unlockDelay: 1500             // ms of unlock animation before redirecting
  };

  var root = document.documentElement;
  root.classList.add('js');

  /* ---- Storage with a graceful fallback ---------------------------------
     sessionStorage is used; if the browser blocks it (some private modes),
     window.name carries the flag between pages of the same tab.           */
  var store = {
    get: function () {
      try { if (sessionStorage.getItem(CONFIG.storageKey) === 'yes') return true; } catch (e) { /* blocked */ }
      return window.name === CONFIG.storageKey;
    },
    set: function () {
      try { sessionStorage.setItem(CONFIG.storageKey, 'yes'); } catch (e) { /* blocked */ }
      window.name = CONFIG.storageKey;
    },
    clear: function () {
      try { sessionStorage.removeItem(CONFIG.storageKey); } catch (e) { /* blocked */ }
      if (window.name === CONFIG.storageKey) window.name = '';
    }
  };

  var isEntrance = root.getAttribute('data-page') === 'index';
  var unlocked = store.get();

  window.PromaAuth = {
    isUnlocked: function () { return store.get(); },
    lock: function () { store.clear(); window.location.replace(CONFIG.entrancePage); }
  };

  /* ---- Guard: protected pages bounce to the entrance --------------------- */
  if (!isEntrance && !unlocked) {
    root.style.visibility = 'hidden';
    window.location.replace(CONFIG.entrancePage);
    return;
  }
  if (!isEntrance) return;

  /* ---- Entrance wiring --------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    var door = document.getElementById('door');
    var page = document.querySelector('.door-page');
    var form = document.getElementById('door-form');
    var input = document.getElementById('secret');
    var msg = document.getElementById('door-msg');
    var hint = document.getElementById('door-hint');
    var toggle = document.querySelector('.field__toggle');
    var resume = document.querySelector('.door__resume');
    if (!door || !form || !input) return;

    var attempts = 0;
    var busy = false;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (unlocked && resume) resume.hidden = false;

    toggle.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.setAttribute('aria-pressed', String(show));
      toggle.setAttribute('aria-label', show ? 'Hide the word' : 'Show the word');
      input.focus();
    });

    input.addEventListener('input', function () {
      door.classList.remove('is-error');
      msg.textContent = '';
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      var value = input.value.trim().toLowerCase();

      if (value === CONFIG.password.toLowerCase()) {
        busy = true;
        store.set();
        door.classList.remove('is-error');
        msg.textContent = 'Opening your little world…';
        door.classList.add('is-unlocking');
        page.classList.add('is-unlocking');
        if (window.Proma && window.Proma.fx && window.Proma.fx.Confetti) {
          window.Proma.fx.Confetti.burst(window.innerWidth / 2, window.innerHeight * 0.4, 70);
        }
        window.setTimeout(function () { window.location.href = CONFIG.nextPage; }, reduce ? 250 : CONFIG.unlockDelay);
        return;
      }

      attempts += 1;
      door.classList.remove('is-error');
      void door.offsetWidth; /* restart the shake animation */
      door.classList.add('is-error');
      msg.textContent = value
        ? 'Hmm, that isn’t quite the secret word. Try once more?'
        : 'The door is waiting for your secret word.';
      if (attempts >= CONFIG.hintAfterAttempts) hint.hidden = false;
      input.focus();
      input.select();
    });
  });
})();
