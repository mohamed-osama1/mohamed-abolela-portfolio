// CRM screenshot slider + full-size viewer.
// Progressive: without this file the four screenshots stack and each opens on its own.
(function () {
  'use strict';

  var root = document.querySelector('[data-crm-gallery]');
  if (!root) return;

  var track = root.querySelector('[data-crm-track]');
  var frame = root.querySelector('[data-crm-frame]');
  var slides = Array.prototype.slice.call(root.querySelectorAll('.crm-slide'));
  if (!track || !frame || !slides.length) return;

  var openers = slides.map(function (s) { return s.querySelector('.crm-open'); });
  var images = slides.map(function (s) { return s.querySelector('img'); });
  var captions = slides.map(function (s) {
    var c = s.querySelector('figcaption');
    return c ? c.textContent.replace(/\s+/g, ' ').trim() : '';
  });

  var prevBtn = root.querySelector('[data-crm-prev]');
  var nextBtn = root.querySelector('[data-crm-next]');
  var captionEl = root.querySelector('[data-crm-caption]');
  var countEl = root.querySelector('[data-crm-count]');
  var dots = Array.prototype.slice.call(root.querySelectorAll('.crm-dot'));
  var total = slides.length;
  var index = 0;
  var SWIPE_MIN = 45;
  var lastSwipe = 0;

  var CHEV_LEFT = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
  var CHEV_RIGHT = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>';
  var CLOSE_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function clamp(i) { return Math.max(0, Math.min(total - 1, i)); }

  function render() {
    track.style.transform = 'translateX(' + (-100 * index) + '%)';
    if (captionEl) captionEl.textContent = captions[index];
    if (countEl) countEl.textContent = String(index + 1);
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === total - 1;
    dots.forEach(function (dot, i) {
      dot.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
    slides.forEach(function (slide, i) {
      var current = i === index;
      slide.setAttribute('aria-hidden', current ? 'false' : 'true');
      if (openers[i]) openers[i].tabIndex = current ? 0 : -1;
    });
  }

  function go(i) { index = clamp(i); render(); }

  prevBtn.addEventListener('click', function () { go(index - 1); });
  nextBtn.addEventListener('click', function () { go(index + 1); });

  dots.forEach(function (dot, i) {
    dot.addEventListener('click', function () { go(i); });
  });

  openers.forEach(function (btn, i) {
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (Date.now() - lastSwipe < 450) return;
      openViewer(i);
    });
  });

  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
  });

  function swipe(el, onLeft, onRight) {
    var x0 = 0, y0 = 0, tracking = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      tracking = true;
      x0 = e.clientX;
      y0 = e.clientY;
    }, { passive: true });
    el.addEventListener('pointerup', function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.clientX - x0;
      var dy = e.clientY - y0;
      if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * 1.1) return;
      lastSwipe = Date.now();
      if (dx < 0) onLeft(); else onRight();
    }, { passive: true });
    el.addEventListener('pointercancel', function () { tracking = false; }, { passive: true });
  }

  swipe(frame, function () { go(index + 1); }, function () { go(index - 1); });

  // ---- full-size viewer ----

  var viewer = null;
  var vImg = null;
  var vCaption = null;
  var vCount = null;
  var vPrev = null;
  var vNext = null;
  var vClose = null;
  var vIndex = 0;
  var isOpen = false;
  var lastFocus = null;
  var hideTimer = null;

  function buildViewer() {
    viewer = document.createElement('div');
    viewer.className = 'crm-viewer';
    viewer.hidden = true;
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-modal', 'true');
    viewer.setAttribute('aria-label', 'Entech CRM screenshots, full size');
    viewer.innerHTML =
      '<div class="crm-viewer__stage" data-viewer-stage>' +
        '<figure class="crm-viewer__figure">' +
          '<img class="crm-viewer__img" alt="" decoding="async">' +
          '<figcaption class="crm-viewer__caption">' +
            '<span data-viewer-caption></span>' +
            '<span class="crm-viewer__count" aria-hidden="true"><span data-viewer-count>1</span> / ' + total + '</span>' +
          '</figcaption>' +
        '</figure>' +
      '</div>' +
      '<button type="button" class="crm-viewer__close" data-viewer-close aria-label="Close full-size view">' + CLOSE_ICON + '</button>' +
      '<button type="button" class="crm-viewer__nav crm-viewer__nav--prev" data-viewer-prev aria-label="Previous screenshot">' + CHEV_LEFT + '</button>' +
      '<button type="button" class="crm-viewer__nav crm-viewer__nav--next" data-viewer-next aria-label="Next screenshot">' + CHEV_RIGHT + '</button>';
    document.body.appendChild(viewer);

    vImg = viewer.querySelector('.crm-viewer__img');
    vCaption = viewer.querySelector('[data-viewer-caption]');
    vCount = viewer.querySelector('[data-viewer-count]');
    vPrev = viewer.querySelector('[data-viewer-prev]');
    vNext = viewer.querySelector('[data-viewer-next]');
    vClose = viewer.querySelector('[data-viewer-close]');
    var stage = viewer.querySelector('[data-viewer-stage]');

    vPrev.addEventListener('click', function () { show(vIndex - 1); });
    vNext.addEventListener('click', function () { show(vIndex + 1); });
    vClose.addEventListener('click', function () { close(); });

    viewer.addEventListener('click', function (e) {
      if (e.target.closest('.crm-viewer__figure, button')) return;
      close();
    });

    swipe(stage, function () { show(vIndex + 1); }, function () { show(vIndex - 1); });
  }

  function show(i) {
    vIndex = clamp(i);
    var img = images[vIndex];
    if (img) {
      vImg.src = img.currentSrc || img.getAttribute('src');
      vImg.alt = img.getAttribute('alt') || '';
      if (img.getAttribute('width')) vImg.setAttribute('width', img.getAttribute('width'));
      if (img.getAttribute('height')) vImg.setAttribute('height', img.getAttribute('height'));
    }
    vCaption.textContent = captions[vIndex];
    vCount.textContent = String(vIndex + 1);
    vPrev.disabled = vIndex === 0;
    vNext.disabled = vIndex === total - 1;
  }

  function lockScroll(on) {
    if (on) {
      var gap = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty('--crm-sbw', (gap > 0 ? gap : 0) + 'px');
      document.documentElement.classList.add('crm-viewer-open');
    } else {
      document.documentElement.classList.remove('crm-viewer-open');
      document.documentElement.style.removeProperty('--crm-sbw');
    }
  }

  function openViewer(i) {
    if (!viewer) buildViewer();
    lastFocus = document.activeElement;
    show(i);
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    viewer.hidden = false;
    void viewer.offsetWidth;
    viewer.classList.add('is-open');
    isOpen = true;
    lockScroll(true);
    document.addEventListener('keydown', onKey, true);
    vClose.focus({ preventScroll: true });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    viewer.classList.remove('is-open');
    document.removeEventListener('keydown', onKey, true);
    lockScroll(false);
    hideTimer = setTimeout(function () {
      if (!isOpen) viewer.hidden = true;
      hideTimer = null;
    }, 260);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }

  function trapTab(e) {
    var focusables = [vClose, vPrev, vNext].filter(function (el) { return el && !el.disabled; });
    var pos = focusables.indexOf(document.activeElement);
    if (pos === -1) { e.preventDefault(); focusables[0].focus(); return; }
    if (e.shiftKey && pos === 0) { e.preventDefault(); focusables[focusables.length - 1].focus(); }
    else if (!e.shiftKey && pos === focusables.length - 1) { e.preventDefault(); focusables[0].focus(); }
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(vIndex - 1); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(vIndex + 1); return; }
    if (e.key === 'Tab') trapTab(e);
  }

  render();
})();
