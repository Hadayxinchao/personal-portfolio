/**
 * main.js - Interactive portfolio features
 * Bui Hoang Ha Portfolio
 *
 * Follows Chrome's Modern Web Guidance: native platform features first
 * (scroll-target-group, closedby, scroll-state queries, popover), with small
 * fallbacks for browsers that do not support them yet.
 */

(function () {
  'use strict';

  // --- Theme (two-state toggle: system default <-> explicit override) ---
  // CSS follows <meta name="color-scheme">: "light dark" means follow the system,
  // "light" or "dark" pins a scheme. The inline <head> script restores a saved
  // override before first paint; this only edits the <meta>. An override is
  // stored only when it differs from the system preference, so toggling back
  // returns the site to following the system.
  const THEME_KEY = 'theme-override';
  const LEGACY_THEME_KEY = 'portfolio_theme';
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');

  const systemTheme = () => (systemDark.matches ? 'dark' : 'light');

  function readOverride() {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch (e) {
      return null;
    }
  }

  function renderedTheme() {
    const pinned = schemeMeta && schemeMeta.content;
    return pinned === 'light' || pinned === 'dark' ? pinned : systemTheme();
  }

  function applyTheme(content) {
    if (schemeMeta) schemeMeta.content = content;
  }

  function toggleTheme() {
    const target = renderedTheme() === 'dark' ? 'light' : 'dark';
    const followSystem = target === systemTheme();
    try {
      if (followSystem) {
        localStorage.removeItem(THEME_KEY);
      } else {
        localStorage.setItem(THEME_KEY, target);
      }
    } catch (e) {
      // Storage blocked: still switch for this page view.
    }
    applyTheme(followSystem ? 'light dark' : target);
  }

  // The old key was written on every visit, so it does not reflect a real choice.
  try {
    localStorage.removeItem(LEGACY_THEME_KEY);
  } catch (e) {}

  // Keep other open tabs in sync with a change made here.
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_KEY || event.key === null) applyTheme(readOverride() || 'light dark');
  });

  // --- Announcements for assistive technology ---
  let liveRegion = null;
  function announce(message) {
    if (typeof document.ariaNotify === 'function') {
      document.ariaNotify(message);
      return;
    }
    if (!liveRegion) return;
    liveRegion.textContent = '';
    requestAnimationFrame(() => {
      liveRegion.textContent = message;
    });
  }

  // --- Toast (popover="manual" so it stays put while the page is used) ---
  let toastTimer;
  function showToast(message) {
    let toast = document.querySelector('.toast-notification');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast-notification';
      toast.setAttribute('popover', 'manual');
      document.body.append(toast);
    }
    toast.textContent = message;
    const supportsPopover = typeof toast.showPopover === 'function';
    if (supportsPopover) {
      if (!toast.matches(':popover-open')) toast.showPopover();
    } else {
      toast.classList.add('show');
    }
    announce(message);

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (supportsPopover) {
        if (toast.matches(':popover-open')) toast.hidePopover();
      } else {
        toast.classList.remove('show');
      }
    }, 2800);
  }

  document.addEventListener('DOMContentLoaded', () => {
    liveRegion = document.createElement('div');
    liveRegion.className = 'visually-hidden';
    liveRegion.setAttribute('role', 'status');
    document.body.append(liveRegion);

    document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', toggleTheme);
    });

    // --- Mobile Menu Toggle ---
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');

    if (mobileMenuBtn && navLinks) {
      const setMenuOpen = (isOpen) => {
        navLinks.classList.toggle('nav-open', isOpen);
        mobileMenuBtn.classList.toggle('is-active', isOpen);
        mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
      };

      mobileMenuBtn.addEventListener('click', () => {
        setMenuOpen(!navLinks.classList.contains('nav-open'));
      });

      navLinks.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setMenuOpen(false));
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && navLinks.classList.contains('nav-open')) {
          setMenuOpen(false);
          mobileMenuBtn.focus();
        }
      });
    }

    // --- Email dialog (closedby="any" gives light dismiss natively) ---
    const emailDialog = document.getElementById('email-dialog');
    document.querySelectorAll('[data-open-email-dialog]').forEach((button) => {
      button.addEventListener('click', () => {
        if (emailDialog && typeof emailDialog.showModal === 'function') {
          emailDialog.showModal();
        } else {
          window.location.href = 'mailto:smithmerch2301@gmail.com';
        }
      });
    });

    if (emailDialog && !('closedBy' in HTMLDialogElement.prototype)) {
      // Fallback light dismiss: close when the click lands on the backdrop.
      emailDialog.addEventListener('click', (event) => {
        if (event.target !== emailDialog) return;
        const rect = emailDialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY && event.clientY <= rect.bottom &&
          rect.left <= event.clientX && event.clientX <= rect.right;
        if (!inside) emailDialog.close();
      });
    }

    // --- Copy Email to Clipboard ---
    document.querySelectorAll('.btn-copy-email').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const email = btn.getAttribute('data-email') || 'smithmerch2301@gmail.com';
        try {
          await navigator.clipboard.writeText(email);
          showToast('Email copied to clipboard!');
          const originalText = btn.innerHTML;
          btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg> Copied!`;
          btn.classList.add('copied');
          setTimeout(() => {
            btn.innerHTML = originalText;
            btn.classList.remove('copied');
          }, 2000);
        } catch (err) {
          showToast('Failed to copy. ' + email);
        }
      });
    });

    // --- Back to top ---
    // Visibility comes from a CSS scroll-state container query where supported.
    const scrollTopBtn = document.querySelector('.scroll-top-btn');
    if (scrollTopBtn) {
      scrollTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        // Move keyboard focus to the top so it is not lost when the button hides.
        const top = document.querySelector('main section[tabindex="-1"], #article-content');
        if (top) top.focus({ preventScroll: true });
      });

      if (!CSS.supports('container-type', 'scroll-state')) {
        const sentinel = document.createElement('div');
        sentinel.className = 'scroll-sentinel';
        sentinel.setAttribute('aria-hidden', 'true');
        document.body.prepend(sentinel);
        new IntersectionObserver(([entry]) => {
          scrollTopBtn.classList.toggle('visible', !entry.isIntersecting);
        }).observe(sentinel);
      }
    }

    // --- Scrollspy: highlight the nav link for the section in view ---
    const spyLinks = document.querySelectorAll('.nav-links a[href^="#"]');
    if (spyLinks.length) {
      const setCurrent = (activeLink) => {
        spyLinks.forEach((link) => {
          if (link === activeLink) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      };

      if (CSS.supports('scroll-target-group: auto')) {
        // CSS (:target-current) handles the visuals; mirror it for screen readers.
        const sync = () => setCurrent(document.querySelector('.nav-links a:target-current'));
        sync();
        document.addEventListener('scrollend', sync);
      } else {
        const sections = [...spyLinks]
          .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
          .filter(Boolean);
        const observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const id = entry.target.id;
              spyLinks.forEach((link) => {
                link.classList.toggle('target-current', link.getAttribute('href') === `#${id}`);
              });
              setCurrent([...spyLinks].find((link) => link.getAttribute('href') === `#${id}`));
            });
          },
          { rootMargin: '-50% 0px -50% 0px', threshold: 0 }
        );
        sections.forEach((section) => observer.observe(section));
      }
    }
  });
})();
