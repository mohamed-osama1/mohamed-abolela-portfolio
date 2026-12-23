// Small progressive enhancements. The page works without this file.
(function () {
  'use strict';

  // current year in footer
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // header shadow once scrolled
  var header = document.getElementById('siteHeader');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // reveal sections on scroll
  var revealables = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    revealables.forEach(function (el, i) {
      // slight stagger inside a group
      el.style.transitionDelay = Math.min(i % 4, 3) * 60 + 'ms';
      revealObserver.observe(el);
    });
  }

  // mobile section menu
  var menuToggle = document.querySelector('.menu-toggle');
  var sectionNav = document.querySelector('.nav');
  var menuScrollY = 0;
  var menuScrollHeight = 0;

  var menuCloseTimer = null;
  var menuCloseTargetHref = null;

  function finishMenuClose() {
    if (!header || !menuToggle) return;
    var targetHref = menuCloseTargetHref;
    menuCloseTargetHref = null;
    document.body.classList.remove('menu-open');
    document.body.style.top = '';
    header.classList.remove('is-menu-open', 'is-menu-closing');
    window.scrollTo({ left: 0, top: menuScrollY, behavior: 'instant' });
    if (targetHref) {
      var previousHash = window.location.hash;
      window.location.hash = targetHref;
      if (previousHash === targetHref) {
        var target = document.querySelector(targetHref);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function setMenuOpen(open, targetHref) {
    if (!header || !menuToggle) return;
    var isOpen = header.classList.contains('is-menu-open');
    var isClosing = header.classList.contains('is-menu-closing');

    if (open) {
      if (menuCloseTimer) window.clearTimeout(menuCloseTimer);
      menuCloseTimer = null;
      menuCloseTargetHref = null;
      if (!isOpen) {
        menuScrollY = window.scrollY;
        menuScrollHeight = document.documentElement.scrollHeight;
        // The header leaves the flow once it goes fixed; reserve its height so
        // the page behind the menu does not shift up when the menu opens.
        document.body.style.setProperty('--menu-header-h', header.offsetHeight + 'px');
        document.body.style.top = '-' + menuScrollY + 'px';
        document.body.classList.add('menu-open');
      }
      header.classList.add('is-menu-open');
      header.classList.remove('is-menu-closing');
      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', 'Close menu');
      return;
    }

    if (!isOpen) return;
    if (isClosing) {
      if (targetHref) menuCloseTargetHref = targetHref;
      return;
    }
    menuCloseTargetHref = targetHref || null;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open menu');

    if (reduceMotion) {
      finishMenuClose();
      return;
    }

    header.classList.add('is-menu-closing');
    menuCloseTimer = window.setTimeout(function () {
      menuCloseTimer = null;
      finishMenuClose();
    }, 240);
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      var currentlyExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!currentlyExpanded);
    });
  }

  // The initials remain a home link. If the menu is visible, close it before
  // following that link so the overlay cannot stay open over a new URL state.
  var brandLink = document.querySelector('.brand');
  if (brandLink) {
    brandLink.addEventListener('click', function (event) {
      var menuVisible = header && (
        header.classList.contains('is-menu-open') ||
        header.classList.contains('is-menu-closing')
      );
      if (!menuVisible) return;
      event.preventDefault();
      setMenuOpen(false, brandLink.getAttribute('href'));
    });
  }

  if (sectionNav) {
    sectionNav.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (link) {
        event.preventDefault();
        setMenuOpen(false, link.getAttribute('href'));
      } else if (event.target === sectionNav) {
        setMenuOpen(false);
      }
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && header && header.classList.contains('is-menu-open')) {
      setMenuOpen(false);
    }
  });

  // highlight the nav link for the section in view
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var sections = navLinks
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);
  var contactSection = document.getElementById('contact');

  function setActiveNav(id) {
    navLinks.forEach(function (a) {
      a.classList.toggle('is-active', id !== null && a.getAttribute('href') === '#' + id);
    });
  }

  function contactIsVisible() {
    if (!contactSection) return false;
    var rect = contactSection.getBoundingClientRect();
    var headerBottom = header ? header.getBoundingClientRect().bottom : 0;
    return rect.bottom > headerBottom && rect.top < window.innerHeight;
  }

  function pageIsAtBottom() {
    var locked = document.body.classList.contains('menu-open');
    var scrollTop = locked ? menuScrollY : window.scrollY;
    var pageHeight = locked ? menuScrollHeight : document.documentElement.scrollHeight;
    return scrollTop + window.innerHeight >= pageHeight - 2;
  }

  if ('IntersectionObserver' in window && sections.length) {
    var visible = new Map();

    function updateActiveNav() {
      if (contactSection && (contactIsVisible() || pageIsAtBottom())) {
        setActiveNav('contact');
        return;
      }

      var bestId = null;
      var bestRatio = 0;
      visible.forEach(function (ratio, id) {
        if (ratio > bestRatio) { bestRatio = ratio; bestId = id; }
      });
      setActiveNav(bestId);
    }

    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      });
      updateActiveNav();
    }, { rootMargin: '-72px 0px -55% 0px', threshold: [0, 0.15, 0.4, 0.75] });

    sections.forEach(function (s) { navObserver.observe(s); });
    navLinks.forEach(function (a) {
      if (a.getAttribute('href') === '#contact') {
        a.addEventListener('click', function () { setActiveNav('contact'); });
      }
    });
    window.addEventListener('scroll', updateActiveNav, { passive: true });
    window.addEventListener('resize', updateActiveNav);
    updateActiveNav();
  }
})();


// iOS Safari can ignore the viewport zoom restriction. Cancel its native pinch gesture on touch devices.
if (window.matchMedia('(pointer: coarse)').matches) {
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (type) {
    document.addEventListener(type, function (event) {
      event.preventDefault();
    }, { capture: true, passive: false });
  });
}
