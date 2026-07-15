document.addEventListener('DOMContentLoaded', () => {
  buildNav();
  renderIcons();
  initI18n();
  initHeaderScroll();
  initMobileMenu();
  initNavIndicator();
  initNavClicks();
  initScrollSpy();
  initParallax();
  initTrustedReveal();
  initAboutCarousel();
  initBenefitsReveal();
  initStepsReveal();
  initStepsActive();
  initPartnershipReveal();
  initSuccessReveal();
  initCountUp();
  initGuaranteeReveal();
  initFaqReveal();
  initFaqAccordion();
  initContactReveal();
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---- Build the header nav (desktop + mobile) from whichever sections actually
   exist on the page, instead of a hand-maintained link list. Any element
   carrying data-nav-i18n="<i18n key>" becomes one nav item, in document order —
   remove the attribute (or the section) and the link disappears with it, so the
   nav can never point at a section that isn't there. ---- */
function buildNav() {
  const desktopNav = document.getElementById('mainNav');
  const mobileNav = document.getElementById('mobileNavLinks');
  const indicator = desktopNav ? desktopNav.querySelector('.nav-indicator') : null;
  if (!desktopNav || !mobileNav) return;

  document.querySelectorAll('[data-nav-i18n]').forEach((section) => {
    const targetId = section.id;
    const i18nKey = section.getAttribute('data-nav-i18n');
    if (!targetId || !i18nKey) return;

    const desktopLink = document.createElement('a');
    desktopLink.href = `#${targetId}`;
    desktopLink.className = 'nav-link';
    desktopLink.setAttribute('data-nav-target', targetId);
    desktopLink.setAttribute('data-i18n', i18nKey);
    desktopNav.insertBefore(desktopLink, indicator);

    const mobileLink = document.createElement('a');
    mobileLink.href = `#${targetId}`;
    mobileLink.className = 'mobile-nav-link';
    mobileLink.setAttribute('data-nav-target', targetId);
    mobileLink.setAttribute('data-i18n', i18nKey);
    mobileNav.appendChild(mobileLink);
  });
}

/* ---- Sticky header glass state ---- */
function initHeaderScroll() {
  const header = document.getElementById('siteHeader');
  if (!header) return;
  const setState = () => {
    header.classList.toggle('scrolled', window.scrollY > 40);
  };
  setState();
  window.addEventListener('scroll', setState, { passive: true });
}

/* ---- Mobile menu ---- */
function initMobileMenu() {
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('mobileNav');
  if (!toggle || !nav) return;

  const close = () => {
    nav.classList.remove('is-open');
    nav.setAttribute('aria-hidden', 'true');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };
  const open = () => {
    nav.classList.add('is-open');
    nav.setAttribute('aria-hidden', 'false');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };

  toggle.addEventListener('click', () => {
    nav.classList.contains('is-open') ? close() : open();
  });
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) close();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024) close();
  });
}

/* ---- Sliding active/hover nav indicator ---- */
function initNavIndicator() {
  const nav = document.getElementById('mainNav');
  const indicator = nav ? nav.querySelector('.nav-indicator') : null;
  if (!nav || !indicator) return;
  const links = Array.from(nav.querySelectorAll('.nav-link'));

  const moveTo = (link) => {
    indicator.style.left = link.offsetLeft + 'px';
    indicator.style.width = link.offsetWidth + 'px';
    indicator.classList.add('is-visible');
  };
  const restingLink = () => nav.querySelector('.nav-link.active');

  links.forEach((link) => {
    link.addEventListener('mouseenter', () => moveTo(link));
  });
  nav.addEventListener('mouseleave', () => {
    const active = restingLink();
    if (active) moveTo(active);
    else indicator.classList.remove('is-visible');
  });

  document.addEventListener('nav:active-changed', () => {
    const active = restingLink();
    if (active) moveTo(active);
  });

  window.addEventListener('resize', () => {
    const active = restingLink();
    if (active) moveTo(active);
  });

  // Link widths/positions change on language switch (RTL mirroring + different
  // string lengths), so the indicator must be recalculated, not just re-shown.
  document.addEventListener('langchange', () => {
    const active = restingLink();
    if (active) moveTo(active);
    setTimeout(() => { if (active) moveTo(active); }, 150); // after any web-font swap reflow
  });
}

/* ---- Nav link clicks: smooth-scroll to existing sections, mark active ---- */
function initNavClicks() {
  const allLinks = document.querySelectorAll('.nav-link, .mobile-nav-link');

  allLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('data-nav-target');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      e.preventDefault();

      setActiveNav(targetId);

      if (targetEl) {
        targetEl.scrollIntoView({ behavior: prefersReducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });
}

function setActiveNav(targetId) {
  document.querySelectorAll('.nav-link, .mobile-nav-link').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('data-nav-target') === targetId);
  });
  document.dispatchEvent(new CustomEvent('nav:active-changed'));
}

/* ---- Scrollspy: highlight the nav item matching whichever real section is centered ----
   Section list mirrors buildNav()'s [data-nav-i18n] targets, so it can't drift out of sync
   with the actual nav links. The "home" target is observed via .hero instead of #home
   (which is <main>, wrapping the whole page) since IntersectionObserver needs a normally
   sized element to report a meaningful in-view/out-of-view signal. */
function initScrollSpy() {
  const sections = Array.from(document.querySelectorAll('[data-nav-i18n]'))
    .map((section) => ({
      el: section.id === 'home' ? document.querySelector('.hero') : section,
      target: section.id,
    }))
    .filter((s) => s.el && s.target);
  if (!sections.length) return;

  if (!('IntersectionObserver' in window)) {
    setActiveNav('home');
    return;
  }
  const targetBySection = new Map(sections.map((s) => [s.el, s.target]));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveNav(targetBySection.get(entry.target));
      });
    },
    { rootMargin: '-40% 0px -40% 0px' }
  );
  sections.forEach((s) => observer.observe(s.el));
  setActiveNav('home');
}

/* ---- Subtle mouse parallax on the hero visual group ---- */
function initParallax() {
  const hero = document.querySelector('.hero');
  const visual = document.getElementById('heroVisual');
  if (!hero || !visual || prefersReducedMotion.matches) return;

  let raf = null;
  hero.addEventListener('mousemove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      const rect = hero.getBoundingClientRect();
      const dx = (e.clientX - rect.left) / rect.width - 0.5;
      const dy = (e.clientY - rect.top) / rect.height - 0.5;
      visual.style.transform = `translate3d(${dx * 16}px, ${dy * 12}px, 0)`;
      raf = null;
    });
  });
  hero.addEventListener('mouseleave', () => {
    visual.style.transform = 'translate3d(0,0,0)';
  });
}

/* ---- Reveal each Trusted-By strip (and its logo sequence) once scrolled into view ---- */
function initTrustedReveal() {
  const panels = document.querySelectorAll('.trusted-inner');
  if (!panels.length) return;
  if (!('IntersectionObserver' in window)) {
    panels.forEach((panel) => panel.classList.add('in-view'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.2 }
  );
  panels.forEach((panel) => observer.observe(panel));
}

/* ---- About section: reveal-on-scroll + slide/fade carousel of people photos ---- */
function initAboutCarousel() {
  const carousel = document.getElementById('aboutCarousel');
  if (!carousel) return;
  const slides = Array.from(carousel.querySelectorAll('.about-carousel-slide'));
  if (!slides.length) return;

  let current = Math.max(0, slides.findIndex((s) => s.classList.contains('is-active')));
  let timer = null;

  const goTo = (index) => {
    slides[current].classList.remove('is-active');
    current = (index + slides.length) % slides.length;
    slides[current].classList.add('is-active');
  };

  const startRotation = () => {
    if (slides.length < 2 || prefersReducedMotion.matches || timer) return;
    timer = setInterval(() => goTo(current + 1), 5000);
  };

  const reveal = () => {
    carousel.classList.add('in-view');
    startRotation();
  };

  if (!('IntersectionObserver' in window)) {
    reveal();
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          reveal();
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.3 }
  );
  observer.observe(carousel);
}

/* ---- Benefits grid: fade+slide-up reveal, staggered per card, once scrolled into view ---- */
function initBenefitsReveal() {
  const grid = document.getElementById('benefitsGrid');
  if (!grid) return;
  if (!('IntersectionObserver' in window)) {
    grid.classList.add('in-view');
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          grid.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  observer.observe(grid);
}

/* ---- Steps list: fade+slide-up reveal, staggered per card, once scrolled into view ---- */
function initStepsReveal() {
  const list = document.getElementById('stepsList');
  if (!list) return;
  if (!('IntersectionObserver' in window)) {
    list.classList.add('in-view');
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          list.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  observer.observe(list);
}

/* ---- Steps list: continuously track whichever card sits nearest the viewport's ----
   vertical center and mark only that one active, moving the glow smoothly from step
   to step as the user scrolls, and animating the connecting line's fill to match. A
   thin-band IntersectionObserver can't reliably light up the last card when the
   section sits near the end of the page (there may not be enough room below it to
   ever scroll that card to exact center), so this picks the closest visible card
   instead of requiring an exact center crossing. */
function initStepsActive() {
  const list = document.getElementById('stepsList');
  if (!list) return;
  const cards = Array.from(list.querySelectorAll('.step-reveal'));
  const stepEls = Array.from(list.querySelectorAll('[data-step]'));
  const fill = document.getElementById('stepsLineFill');
  const total = cards.length;
  if (!total) return;

  let ticking = false;
  let lastActive = null;

  const update = () => {
    ticking = false;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    let closest = atBottom ? cards[cards.length - 1] : null;
    if (!closest) {
      const viewportCenter = window.innerHeight / 2;
      let closestDist = Infinity;
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        const dist = Math.abs(rect.top + rect.height / 2 - viewportCenter);
        if (dist < closestDist) { closestDist = dist; closest = card; }
      });
    }
    if (!closest || closest === lastActive) return;
    lastActive = closest;
    const step = closest.dataset.step;
    stepEls.forEach((el) => el.classList.toggle('is-active', el.dataset.step === step));
    const index = cards.indexOf(closest);
    if (fill) fill.style.height = (((index + 1) / total) * 100) + '%';
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

/* ---- Official Partnership panel: fade+slide the two columns and the stacked ----
   images in once scrolled into view, then let the images float continuously. */
function initPartnershipReveal() {
  const panel = document.getElementById('partnershipPanel');
  if (!panel) return;
  if (!('IntersectionObserver' in window)) {
    panel.classList.add('in-view');
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          panel.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  observer.observe(panel);
}

/* ---- Success Stories grid: fade+slide-up reveal, staggered per card, once scrolled into view ---- */
function initSuccessReveal() {
  const grid = document.getElementById('successGrid');
  if (!grid) return;
  if (!('IntersectionObserver' in window)) {
    grid.classList.add('in-view');
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          grid.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  observer.observe(grid);
}

/* ---- Animate any [data-count-to] number up from 0 once it scrolls into view ---- */
function initCountUp() {
  const els = document.querySelectorAll('[data-count-to]');
  if (!els.length) return;

  const animate = (el) => {
    const target = parseFloat(el.dataset.countTo);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    if (prefersReducedMotion.matches || Number.isNaN(target)) {
      el.textContent = target.toFixed(decimals);
      return;
    }
    const duration = 1400;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if (!('IntersectionObserver' in window)) {
    els.forEach(animate);
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(entry.target);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );
  els.forEach((el) => observer.observe(el));
}

/* ---- Gold Guarantee: fade+slide-up reveal for the content column and the seal, once scrolled into view ---- */
function initGuaranteeReveal() {
  const grid = document.getElementById('guaranteeGrid');
  if (!grid) return;
  if (!('IntersectionObserver' in window)) {
    grid.classList.add('in-view');
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          grid.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  observer.observe(grid);
}

/* ---- FAQ: fade+slide-up reveal for each accordion item, staggered, once scrolled into view ---- */
function initFaqReveal() {
  const accordion = document.getElementById('faqAccordion');
  if (!accordion) return;
  if (!('IntersectionObserver' in window)) {
    accordion.classList.add('in-view');
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          accordion.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  observer.observe(accordion);
}

/* ---- FAQ: click-to-expand accordion, one item open at a time ---- */
function initFaqAccordion() {
  const items = document.querySelectorAll('[data-faq-item]');
  if (!items.length) return;

  items.forEach((item) => {
    const trigger = item.querySelector('.faq-question');
    trigger.addEventListener('click', () => {
      const isActive = item.classList.contains('active');
      items.forEach((other) => {
        other.classList.remove('active');
        other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
      });
      if (!isActive) {
        item.classList.add('active');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/* ---- Contact: fade+slide-up reveal for the cards and social row, staggered, once scrolled into view ---- */
function initContactReveal() {
  const inner = document.getElementById('contactInner');
  if (!inner) return;
  if (!('IntersectionObserver' in window)) {
    inner.classList.add('in-view');
    return;
  }
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          inner.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  observer.observe(inner);
}
