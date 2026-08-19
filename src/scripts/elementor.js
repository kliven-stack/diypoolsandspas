/**
 * Runtime for the cloned Elementor markup.
 *
 * The pages ship Elementor's compiled CSS verbatim, so the job here is to
 * reproduce the *DOM contract* the WordPress JS created — the classes, inline
 * styles and injected nodes the stylesheets and the layout depend on — not to
 * re-invent the behaviour (playbook §3.12, §7.3). Every contract below was read
 * off the live site's post-init DOM with scripts/inspect-live.mjs.
 *
 * Replaces: elementor-frontend, elementor-pro-frontend, smartmenus, e-sticky,
 * swiper, e-gallery, imagesLoaded and jQuery.
 */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const onReady = (fn) =>
  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', fn, { once: true })
    : fn();

const settingsOf = (el) => {
  try { return JSON.parse(el.getAttribute('data-settings') || '{}'); } catch { return {}; }
};

/* ------------------------------------------------------------------ *
 * Environment classes
 *
 * Elementor stamps the browser/OS onto <body>; e-apple-webkit.css keys 61 rules
 * off `.e--ua-appleWebkit`, so Safari renders differently without them.
 * ------------------------------------------------------------------ */
function initEnvironment() {
  const ua = navigator.userAgent;
  const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
  const flags = {
    webkit: /AppleWebKit/i.test(ua),
    blink: /Chrome/i.test(ua) && !/Edge/i.test(ua),
    chrome: /Chrome/i.test(ua) && !/Edg/i.test(ua),
    safari: isSafari,
    appleWebkit: isSafari,
    firefox: /Firefox/i.test(ua),
    gecko: /Gecko\//i.test(ua) && /Firefox/i.test(ua),
    edge: /Edg\//i.test(ua),
    mac: /Mac/i.test(navigator.platform || ua),
    windows: /Win/i.test(navigator.platform || ua),
    linux: /Linux/i.test(navigator.platform || ua) && !/Android/i.test(ua),
  };
  for (const [key, on] of Object.entries(flags)) {
    if (on) document.body.classList.add(`e--ua-${key}`);
  }
}

/* ------------------------------------------------------------------ *
 * Background lazy-load
 *
 * Elementor prints a stylesheet that blanks background images on the 4th and
 * later top-level containers until JS marks them `.e-lazyloaded`. Without this
 * the guard never lifts and those sections lose their backgrounds entirely.
 * ------------------------------------------------------------------ */
function initLazyBackgrounds() {
  const targets = document.querySelectorAll('.e-con.e-parent:not(.e-no-lazyload)');
  if (!targets.length) return;
  const reveal = (el) => el.classList.add('e-lazyloaded');
  if (!('IntersectionObserver' in window)) {
    targets.forEach(reveal);
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal(entry.target);
      io.unobserve(entry.target);
    }
  }, { rootMargin: '400px 0px' });
  targets.forEach((el) => io.observe(el));
}

/* ------------------------------------------------------------------ *
 * Sticky containers (e-sticky)
 *
 * Contract: the container gains `elementor-sticky elementor-sticky--active
 * elementor-section--handles-inside`, is pinned with inline position/width/top,
 * and a visibility-hidden clone (`elementor-sticky__spacer`) is inserted after
 * it to hold the space. Past `sticky_effects_offset` it also gains
 * `elementor-sticky--effects`, which the compiled CSS animates.
 * ------------------------------------------------------------------ */
function initSticky() {
  const els = [...document.querySelectorAll('[data-settings]')].filter((el) => {
    const s = settingsOf(el);
    return s.sticky === 'top' || s.sticky === 'bottom';
  });

  for (const el of els) {
    const s = settingsOf(el);
    const effectsOffset = Number(s.sticky_effects_offset) || 0;
    const offset = Number(s.sticky_offset) || 0;

    const spacer = el.cloneNode(true);
    spacer.classList.add('elementor-sticky__spacer');
    spacer.classList.remove('elementor-sticky--active', 'elementor-sticky--effects');
    spacer.removeAttribute('data-settings');
    spacer.setAttribute('style', 'visibility: hidden; transition: none; animation: auto ease 0s 1 normal none running none;');
    spacer.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    el.after(spacer);

    el.classList.add('elementor-sticky', 'elementor-sticky--active', 'elementor-section--handles-inside');

    const pin = () => {
      const width = spacer.getBoundingClientRect().width;
      el.style.cssText = `position: fixed; width: ${width}px; margin-top: 0px; margin-bottom: 0px; ${s.sticky === 'bottom' ? 'bottom' : 'top'}: ${offset}px;`;
    };
    const sync = () => {
      el.classList.toggle('elementor-sticky--effects', window.scrollY > effectsOffset);
    };

    pin();
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', () => { pin(); sync(); });
  }
}

/* ------------------------------------------------------------------ *
 * Nav menu (SmartMenus replacement)
 *
 * Desktop: submenus open on hover after 250 ms and close 500 ms after the
 * pointer leaves — the delay is what lets the pointer cross the gap between the
 * parent item and the submenu (playbook §3.11). Clicking a `href="#"` parent
 * toggles it, and a click anywhere else closes.
 *
 * Mobile: the burger toggles `.elementor-active` on the toggle and drives the
 * dropdown's `--menu-height`; the dropdown itself is stretched to the viewport
 * width by Elementor's "stretch" option, which is inline `width`/`left`/`top`.
 * ------------------------------------------------------------------ */
const SHOW_TIMEOUT = 250;
const HIDE_TIMEOUT = 500;
const OPEN_SUBMENU_STYLE =
  'z-index: 3; width: auto; min-width: 10em; display: block; max-width: 1000px; top: auto; left: 0px; margin-left: 0px; margin-top: 0px;';
const CLOSED_SUBMENU_STYLE =
  'width: auto; min-width: 10em; display: none; max-width: 1000px; top: auto; left: 0px; margin-left: 0px; margin-top: 0px;';

let menuUid = 0;

function initNavMenu(widget) {
  const mainNav = widget.querySelector('nav.elementor-nav-menu--main');
  const dropdownNav = widget.querySelector('nav.elementor-nav-menu--dropdown');
  const toggle = widget.querySelector('.elementor-menu-toggle');
  const stretch = settingsOf(widget).full_width === 'stretch';

  if (mainNav) initDesktopMenu(mainNav);
  if (dropdownNav) initCollapsibleMenu(dropdownNav);
  if (toggle && dropdownNav) initToggle(toggle, dropdownNav, widget, stretch);
}

/** Annotates parent items the way SmartMenus does, then wires hover/click. */
function initDesktopMenu(nav) {
  const root = nav.querySelector('ul.elementor-nav-menu');
  if (!root) return;
  const uid = `sm-${++menuUid}`;
  root.setAttribute('data-smartmenus-id', uid);

  const parents = [...nav.querySelectorAll('li.menu-item-has-children')];
  let openItem = null;
  let showTimer = null;
  let hideTimer = null;

  parents.forEach((li, i) => {
    const link = li.querySelector(':scope > a');
    const sub = li.querySelector(':scope > ul.sub-menu');
    if (!link || !sub) return;
    const linkId = `${uid}-${i * 2 + 1}`;
    const subId = `${uid}-${i * 2 + 2}`;
    link.classList.add('has-submenu');
    link.id = linkId;
    link.setAttribute('aria-haspopup', 'true');
    link.setAttribute('aria-controls', subId);
    link.setAttribute('aria-expanded', 'false');
    sub.id = subId;
    sub.setAttribute('role', 'group');
    sub.setAttribute('aria-hidden', 'true');
    sub.setAttribute('aria-labelledby', linkId);
    sub.setAttribute('aria-expanded', 'false');
    sub.classList.add('sm-nowrap');
  });

  const close = (li) => {
    if (!li) return;
    const link = li.querySelector(':scope > a');
    const sub = li.querySelector(':scope > ul.sub-menu');
    if (!link || !sub) return;
    link.setAttribute('aria-expanded', 'false');
    sub.setAttribute('aria-hidden', 'true');
    sub.setAttribute('aria-expanded', 'false');
    sub.setAttribute('style', CLOSED_SUBMENU_STYLE);
    if (openItem === li) openItem = null;
  };

  const open = (li) => {
    const link = li.querySelector(':scope > a');
    const sub = li.querySelector(':scope > ul.sub-menu');
    if (!link || !sub) return;
    if (openItem && openItem !== li) close(openItem);
    link.setAttribute('aria-expanded', 'true');
    sub.setAttribute('aria-hidden', 'false');
    sub.setAttribute('aria-expanded', 'true');
    sub.setAttribute('style', OPEN_SUBMENU_STYLE);
    openItem = li;
  };

  const cancelTimers = () => {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
  };

  for (const li of parents) {
    if (!li.querySelector(':scope > a') || !li.querySelector(':scope > ul.sub-menu')) continue;
    li.addEventListener('mouseenter', () => {
      cancelTimers();
      showTimer = setTimeout(() => open(li), SHOW_TIMEOUT);
    });
    li.addEventListener('mouseleave', () => {
      cancelTimers();
      hideTimer = setTimeout(() => close(li), HIDE_TIMEOUT);
    });
    const link = li.querySelector(':scope > a');
    link.addEventListener('click', (e) => {
      // Parent items are `href="#"` placeholders; clicking them toggles.
      if (link.getAttribute('href') === '#') e.preventDefault();
      cancelTimers();
      if (openItem === li) close(li); else open(li);
    });
    li.addEventListener('focusout', (e) => {
      if (li.contains(e.relatedTarget)) return;
      cancelTimers();
      hideTimer = setTimeout(() => close(li), HIDE_TIMEOUT);
    });
    li.addEventListener('focusin', () => { cancelTimers(); open(li); });
  }

  document.addEventListener('click', (e) => {
    if (openItem && !openItem.contains(e.target)) close(openItem);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openItem) close(openItem);
  });
}

/** The burger panel: submenus expand in flow, one click at a time. */
function initCollapsibleMenu(nav) {
  for (const li of nav.querySelectorAll('li.menu-item-has-children')) {
    const link = li.querySelector(':scope > a');
    const sub = li.querySelector(':scope > ul.sub-menu');
    if (!link || !sub) continue;
    link.classList.add('has-submenu');
    link.setAttribute('aria-haspopup', 'true');
    link.setAttribute('aria-expanded', 'false');
    sub.setAttribute('aria-hidden', 'true');
    link.addEventListener('click', (e) => {
      if (link.getAttribute('href') === '#') e.preventDefault();
      const isOpen = sub.style.display === 'block';
      sub.setAttribute('style', isOpen ? 'width: auto; display: none;' : 'width: auto; display: block;');
      link.setAttribute('aria-expanded', String(!isOpen));
      sub.setAttribute('aria-hidden', String(isOpen));
    });
  }
}

function initToggle(toggle, dropdownNav, widget, stretch) {
  const list = dropdownNav.querySelector('ul.elementor-nav-menu');

  /** Elementor's "stretch" option pins the panel to the viewport width. */
  const place = () => {
    const rect = dropdownNav.getBoundingClientRect();
    const parentRect = widget.getBoundingClientRect();
    const style = {
      top: `${Math.round(parentRect.height)}px`,
    };
    if (stretch) {
      const viewport = document.documentElement.clientWidth;
      const left = rect.left - parseFloat(dropdownNav.style.left || '0');
      style.width = `${viewport}px`;
      style.left = `${-left}px`;
    }
    Object.assign(dropdownNav.style, style);
  };

  const setOpen = (open) => {
    toggle.classList.toggle('elementor-active', open);
    toggle.setAttribute('aria-expanded', String(open));
    dropdownNav.style.setProperty('--menu-height', open ? `${list.scrollHeight}px` : '0');
    dropdownNav.setAttribute('aria-hidden', String(!open));
  };

  place();
  setOpen(false);
  window.addEventListener('resize', () => {
    place();
    if (toggle.classList.contains('elementor-active')) setOpen(true);
  });

  const flip = () => setOpen(!toggle.classList.contains('elementor-active'));
  toggle.addEventListener('click', flip);
  toggle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
  });
  // Reopening after a submenu expands has to re-measure the panel.
  dropdownNav.addEventListener('click', () => {
    if (toggle.classList.contains('elementor-active')) {
      requestAnimationFrame(() => setOpen(true));
    }
  });
}

/* ------------------------------------------------------------------ *
 * Nested accordion — native <details>, with Elementor's "one open at a time".
 * ------------------------------------------------------------------ */
function initAccordion(widget) {
  const settings = settingsOf(widget);
  const single = settings.max_items_expended === 'one';
  const items = [...widget.querySelectorAll('details.e-n-accordion-item')];

  for (const item of items) {
    const summary = item.querySelector('summary');
    summary?.setAttribute('aria-expanded', String(item.open));
    item.addEventListener('toggle', () => {
      summary?.setAttribute('aria-expanded', String(item.open));
      if (single && item.open) {
        for (const other of items) if (other !== item) other.open = false;
      }
    });
  }
}

/* ------------------------------------------------------------------ *
 * Nested carousel — a small Swiper stand-in that keeps Swiper's class contract
 * so the compiled swiper.css keeps styling it.
 * ------------------------------------------------------------------ */
function initCarousel(widget) {
  const settings = settingsOf(widget);
  const root = widget.querySelector('.swiper');
  const wrapper = root?.querySelector('.swiper-wrapper');
  if (!root || !wrapper) return;

  const originals = [...wrapper.children];
  const total = originals.length;
  if (!total) return;

  const perView = () => {
    const w = document.documentElement.clientWidth;
    if (w <= 767) return Number(settings.slides_to_show_mobile) || 1;
    if (w <= 1024) return Number(settings.slides_to_show_tablet) || 2;
    return Number(settings.slides_to_show) || 3;
  };
  const loop = settings.infinite === 'yes';
  const speed = Number(settings.speed) || 500;
  const autoplayMs = settings.autoplay === 'yes' ? Number(settings.autoplay_speed) || 5000 : 0;

  root.classList.add('swiper-initialized', 'swiper-horizontal', 'swiper-pointer-events', 'swiper-backface-hidden');

  originals.forEach((slide, i) => {
    slide.setAttribute('data-swiper-slide-index', String(i));
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    slide.setAttribute('aria-label', `${i + 1} / ${total}`);
  });

  // Loop by cloning a screenful at each end, then jumping without transition
  // once a clone becomes the active slide.
  let clonesPerSide = 0;
  const rebuildClones = () => {
    wrapper.querySelectorAll('.swiper-slide-duplicate').forEach((n) => n.remove());
    clonesPerSide = loop ? Math.min(total, Math.max(perView(), 1)) : 0;
    if (!clonesPerSide) return;
    for (let i = 0; i < clonesPerSide; i++) {
      const head = originals[i].cloneNode(true);
      head.classList.add('swiper-slide-duplicate');
      wrapper.append(head);
      const tail = originals[total - 1 - i].cloneNode(true);
      tail.classList.add('swiper-slide-duplicate');
      wrapper.prepend(tail);
    }
  };

  let index = 0; // logical index into `originals`
  let slideWidth = 0;

  const slides = () => [...wrapper.children];

  const layout = () => {
    const n = perView();
    slideWidth = root.clientWidth / n;
    for (const slide of slides()) slide.style.width = `${slideWidth}px`;
  };

  const translate = (animate) => {
    const pos = -(index + clonesPerSide) * slideWidth;
    wrapper.style.transitionDuration = animate && !reduceMotion ? `${speed}ms` : '0ms';
    wrapper.style.transform = `translate3d(${pos}px, 0px, 0px)`;
    markActive();
  };

  const markActive = () => {
    const all = slides();
    all.forEach((s) => s.classList.remove('swiper-slide-active', 'swiper-slide-next', 'swiper-slide-prev'));
    const active = all[index + clonesPerSide];
    active?.classList.add('swiper-slide-active');
    all[index + clonesPerSide + 1]?.classList.add('swiper-slide-next');
    all[index + clonesPerSide - 1]?.classList.add('swiper-slide-prev');
    bullets.forEach((b, i) => {
      const on = ((index % total) + total) % total === i;
      b.classList.toggle('swiper-pagination-bullet-active', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  };

  const normalise = () => {
    if (!loop) return;
    if (index >= total) index -= total;
    else if (index < 0) index += total;
    translate(false);
  };

  const goTo = (next) => {
    if (!loop) {
      index = Math.max(0, Math.min(next, total - perView()));
      translate(true);
      return;
    }
    index = next;
    translate(true);
    setTimeout(normalise, (reduceMotion ? 0 : speed) + 20);
  };

  // Pagination
  const pagination = widget.querySelector('.swiper-pagination');
  let bullets = [];
  if (pagination && settings.pagination === 'bullets') {
    pagination.classList.add('swiper-pagination-clickable', 'swiper-pagination-bullets', 'swiper-pagination-horizontal');
    pagination.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const b = document.createElement('span');
      b.className = 'swiper-pagination-bullet';
      b.setAttribute('role', 'button');
      b.setAttribute('data-bullet-index', String(i));
      b.setAttribute('aria-label', `Go to slide ${i + 1}`);
      b.addEventListener('click', () => { stop(); goTo(i); start(); });
      pagination.append(b);
      bullets.push(b);
    }
  }

  // Autoplay
  let timer = null;
  let paused = false;
  const start = () => { if (autoplayMs && !timer && !paused) timer = setInterval(() => goTo(index + 1), autoplayMs); };
  const stop = () => { clearInterval(timer); timer = null; };
  root.addEventListener('pointerenter', stop);
  root.addEventListener('pointerleave', start);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  // Pointer drag
  let dragX = null;
  root.addEventListener('pointerdown', (e) => { dragX = e.clientX; stop(); });
  root.addEventListener('pointerup', (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    dragX = null;
    if (Math.abs(dx) > 40) goTo(index + (dx < 0 ? 1 : -1));
    start();
  });

  const rebuild = () => { rebuildClones(); layout(); translate(false); };
  rebuild();
  start();
  window.addEventListener('resize', rebuild);

  // Small handle so the fidelity harness can pin the carousel to slide 0 before
  // measuring; autoplay otherwise makes the geometry diff non-deterministic.
  root.eCarousel = { stop, start, reset: () => { paused = true; stop(); index = 0; translate(false); } };
}

/* ------------------------------------------------------------------ *
 * Gallery — Elementor's e-gallery lays out with CSS grid driven by custom
 * properties, and paints each tile's thumbnail as a background image.
 * ------------------------------------------------------------------ */
function initGallery(widget) {
  const settings = settingsOf(widget);
  const container = widget.querySelector('.elementor-gallery__container');
  if (!container) return;
  const items = [...container.querySelectorAll('.e-gallery-item')];

  container.classList.add('e-gallery-container', 'e-gallery-grid', 'e-gallery--ltr');
  if (settings.lazyload === 'yes') container.classList.add('e-gallery--lazyload');

  const px = (v, fallback) => (v && v.size !== '' ? Number(v.size) : fallback);
  const ratio = String(settings.aspect_ratio || '3:2').split(':').map(Number);
  const aspect = (ratio[1] / ratio[0]) * 100;

  const apply = () => {
    const w = document.documentElement.clientWidth;
    const columns = w <= 767 ? Number(settings.columns_mobile) || 1
      : w <= 1024 ? Number(settings.columns_tablet) || 2
      : Number(settings.columns) || 3;
    const gap = w <= 767 ? px(settings.gap_mobile, px(settings.gap, 30))
      : w <= 1024 ? px(settings.gap_tablet, px(settings.gap, 30))
      : px(settings.gap, 30);
    const rows = Math.ceil(items.length / columns);

    container.style.setProperty('--hgap', `${gap}px`);
    container.style.setProperty('--vgap', `${gap}px`);
    container.style.setProperty('--animation-duration', '350ms');
    container.style.setProperty('--columns', String(columns));
    container.style.setProperty('--rows', String(rows));
    container.style.setProperty('--aspect-ratio', `${aspect}%`);

    items.forEach((item, i) => {
      item.style.setProperty('--column', String(i % columns));
      item.style.setProperty('--row', String(Math.floor(i / columns)));
    });
  };

  for (const item of items) {
    const image = item.querySelector('.e-gallery-image');
    const src = image?.getAttribute('data-thumbnail');
    if (!image || !src) continue;
    image.style.backgroundImage = `url("${src}")`;
    image.classList.add('e-gallery-image-loaded');
  }

  apply();
  window.addEventListener('resize', apply);
}

/* ------------------------------------------------------------------ *
 * Search widget
 *
 * The markup ships with `.e-search.hidden` (display:none) and Elementor reveals
 * it on init, after measuring the icons into the two custom properties the
 * compiled CSS uses for the input's inline padding.
 * ------------------------------------------------------------------ */
function initSearch(widget) {
  const search = widget.querySelector('search.e-search');
  const input = widget.querySelector('.e-search-input');
  if (!search) return;

  const labelIcon = widget.querySelector('.e-search-label svg, .e-search-label i');
  const clearIcon = widget.querySelector('.e-search-input-wrapper > svg, .e-search-input-wrapper > i');
  // `.hidden` only zeroes opacity/visibility here, so the icons still measure.
  widget.style.setProperty('--e-search-icon-label-absolute-width', `${labelIcon ? labelIcon.getBoundingClientRect().width : 0}px`);
  widget.style.setProperty('--e-search-icon-clear-absolute-width', `${clearIcon ? clearIcon.getBoundingClientRect().width : 0}px`);

  if (!labelIcon) input?.classList.add('no-icon-label');
  search.classList.remove('hidden');

  if (input && clearIcon) {
    const sync = () => clearIcon.classList.toggle('hidden', input.value === '');
    input.addEventListener('input', sync);
    clearIcon.addEventListener('click', () => { input.value = ''; sync(); input.focus(); });
    sync();
  }
}

/* ------------------------------------------------------------------ *
 * Hosted video widget: the poster overlay hands off to the <video>.
 * ------------------------------------------------------------------ */
function initVideoWidget(widget) {
  const overlay = widget.querySelector('.elementor-custom-embed-image-overlay');
  const video = widget.querySelector('video.elementor-video');
  if (!overlay || !video) return;
  const play = () => {
    overlay.remove();
    video.play().catch(() => { /* autoplay policy — controls are visible anyway */ });
  };
  overlay.addEventListener('click', play);
  overlay.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); }
  });
}

/* ------------------------------------------------------------------ *
 * Container background video
 *
 * WordPress already renders the container and an empty <video> into
 * `.e-con-inner`; Elementor's JS only fills in the `src`. Setting the source on
 * the existing element is the whole contract — creating a second player would
 * leave the server-rendered one silently blank.
 * ------------------------------------------------------------------ */
function initBackgroundVideo() {
  for (const el of document.querySelectorAll('[data-settings]')) {
    const s = settingsOf(el);
    if (s.background_background !== 'video' || !s.background_video_link) continue;

    let video = el.querySelector(':scope > .e-con-inner > .elementor-background-video-container > video, :scope > .elementor-background-video-container > video');

    if (!video) {
      const host = el.querySelector(':scope > .e-con-inner') || el;
      const container = document.createElement('div');
      container.className = 'elementor-background-video-container';
      video = document.createElement('video');
      video.className = 'elementor-background-video-hosted';
      video.setAttribute('role', 'presentation');
      container.append(video);
      host.prepend(container);
    }

    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.loop = true;
    if (!video.getAttribute('src')) video.src = s.background_video_link;

    // Elementor sizes the player from the *container*, not from the video's own
    // dimensions: whichever axis is short gets 100% and the other overflows, so the
    // frame always covers. Without this the video falls back to its intrinsic
    // aspect ratio and letterboxes — badly on mobile, where the section is tall.
    const ratio = aspectRatio(s.background_video_ratio);
    const fit = () => {
      // Size against the video container, which is pinned to the whole section —
      // not against `.e-con-inner`, which is the boxed content column and is
      // narrower on every boxed layout.
      const host = video.parentElement ?? el;
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      const widthIsFixed = width / height > ratio;
      video.style.width = widthIsFixed ? '100%' : `${height * ratio}px`;
      video.style.height = widthIsFixed ? `${width / ratio}px` : '100%';
    };
    fit();
    window.addEventListener('resize', fit);
    video.addEventListener('loadedmetadata', fit);

    // Autoplay only starts once a source exists, and only for a muted element.
    video.play?.().catch(() => { /* blocked by policy — the poster still shows */ });
  }
}

/** Elementor's background-video ratio setting, defaulting to 16:9. */
function aspectRatio(setting) {
  const [w, h] = String(setting || '16:9').split(':').map(Number);
  return w > 0 && h > 0 ? w / h : 16 / 9;
}

/* ------------------------------------------------------------------ *
 * Countdown — `data-date` is a unix timestamp; an elapsed one shows zeroes,
 * exactly as the original does.
 * ------------------------------------------------------------------ */
function initCountdown(widget) {
  const wrapper = widget.querySelector('.elementor-countdown-wrapper');
  if (!wrapper) return;
  const target = Number(wrapper.getAttribute('data-date')) * 1000;
  const parts = {
    days: wrapper.querySelector('.elementor-countdown-days'),
    hours: wrapper.querySelector('.elementor-countdown-hours'),
    minutes: wrapper.querySelector('.elementor-countdown-minutes'),
    seconds: wrapper.querySelector('.elementor-countdown-seconds'),
  };
  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');
  const tick = () => {
    let left = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const d = Math.floor(left / 86400); left -= d * 86400;
    const h = Math.floor(left / 3600); left -= h * 3600;
    const m = Math.floor(left / 60);
    const s = left - m * 60;
    if (parts.days) parts.days.textContent = pad(d);
    if (parts.hours) parts.hours.textContent = pad(h);
    if (parts.minutes) parts.minutes.textContent = pad(m);
    if (parts.seconds) parts.seconds.textContent = pad(s);
  };
  tick();
  setInterval(tick, 1000);
}

/* ------------------------------------------------------------------ *
 * Elementor actions in links: `#elementor-action:action=popup:open&settings=…`
 * and `…action=lightbox…`. Both open the same dialog chrome.
 * ------------------------------------------------------------------ */
function parseAction(href) {
  const hash = href.slice(href.indexOf('#') + 1);
  const decoded = decodeURIComponent(hash);
  if (!decoded.startsWith('elementor-action:')) return null;
  const params = new URLSearchParams(decoded.replace('elementor-action:', ''));
  const action = params.get('action');
  let settings = {};
  try { settings = JSON.parse(atob(params.get('settings') || '')); } catch { /* no payload */ }
  return { action, settings };
}

function dialog(id, extraClass) {
  const root = document.createElement('div');
  root.className = `dialog-widget dialog-lightbox-widget dialog-type-buttons dialog-type-lightbox ${extraClass}`;
  root.id = id;
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('role', 'document');
  root.tabIndex = 0;
  root.innerHTML = `
    <div class="dialog-widget-content dialog-lightbox-widget-content">
      <a role="button" tabindex="0" aria-label="Close (Esc)" href="#" class="dialog-close-button dialog-lightbox-close-button">
        <svg class="e-font-icon-svg e-eicon-close dialog-close-button-icon" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M742 167L500 408 258 167C246 154 233 150 217 150 196 150 179 158 167 167 154 179 150 196 150 212 150 229 154 242 171 254L408 500 167 742C138 771 138 800 167 829 196 858 225 858 254 829L496 587 738 829C750 842 767 846 783 846 800 846 817 842 829 829 842 817 846 804 846 783 846 767 842 750 829 737L588 500 833 258C863 229 863 200 833 171 804 137 775 137 742 167Z"/></svg>
      </a>
      <div class="dialog-header dialog-lightbox-header"></div>
      <div class="dialog-message dialog-lightbox-message"></div>
    </div>`;
  const close = () => { root.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  root.querySelector('.dialog-close-button').addEventListener('click', (e) => { e.preventDefault(); close(); });
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  document.addEventListener('keydown', onKey);
  return { root, message: root.querySelector('.dialog-message'), close };
}

function initPopups() {
  // Elementor lifts popup templates out of the document and re-inserts them on
  // open, so park the markup and remove it from the flow first.
  const templates = new Map();
  for (const el of document.querySelectorAll('.elementor-location-popup')) {
    templates.set(el.getAttribute('data-elementor-id'), el);
    el.remove();
  }
  if (!templates.size) return;

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="elementor-action"]');
    if (!link) return;
    const parsed = parseAction(link.getAttribute('href'));
    if (!parsed || parsed.action !== 'popup:open') return;
    const template = templates.get(String(parsed.settings.id));
    if (!template) return;
    e.preventDefault();

    const { root, message } = dialog(`elementor-popup-modal-${parsed.settings.id}`, 'elementor-popup-modal');
    root.querySelector('.dialog-widget-content').classList.add('animated');
    const content = template.cloneNode(true);
    content.style.display = 'block';
    content.tabIndex = 0;
    message.append(content);
    document.body.append(root);
  });
}

function initLightbox() {
  const groups = new Map();
  for (const link of document.querySelectorAll('a[data-elementor-open-lightbox="yes"]')) {
    const group = link.getAttribute('data-elementor-lightbox-slideshow') || 'single';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(link);
  }
  if (!groups.size) return;

  for (const links of groups.values()) {
    links.forEach((link, i) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        openLightbox(links, i);
      });
    });
  }
}

/**
 * Image viewer.
 *
 * Built on <dialog> rather than Elementor's dialog markup: `showModal()` gives the
 * focus trap, the backdrop and Escape-to-close for free, and the `gm-` class names
 * keep the controls clear of the builder's own `button` styling — a bare <button>
 * inherits the theme's accent background on hover.
 */
function openLightbox(links, startIndex) {
  const existing = document.querySelector('dialog.gm-lightbox');
  if (existing) existing.remove();

  const dialog = document.createElement('dialog');
  dialog.className = 'gm-lightbox';
  dialog.setAttribute('aria-label', 'Photo viewer');
  dialog.innerHTML = `
    <button class="gm-lightbox__control gm-lightbox__close" type="button" aria-label="Close">&times;</button>
    <button class="gm-lightbox__control gm-lightbox__nav gm-lightbox__prev" type="button" aria-label="Previous photo">&#8249;</button>
    <img class="gm-lightbox__image" alt="">
    <button class="gm-lightbox__control gm-lightbox__nav gm-lightbox__next" type="button" aria-label="Next photo">&#8250;</button>
    <p class="gm-lightbox__count" aria-live="polite"></p>`;

  const image = dialog.querySelector('.gm-lightbox__image');
  const count = dialog.querySelector('.gm-lightbox__count');
  let index = startIndex;

  const show = (next) => {
    // Wrap, so the last photo's "next" returns to the first.
    index = (next + links.length) % links.length;
    const link = links[index];
    image.src = link.getAttribute('href');
    image.alt = link.querySelector('img')?.alt ?? '';
    count.textContent = `${index + 1} / ${links.length}`;
  };
  const step = (by) => show(index + by);

  const single = links.length < 2;
  if (single) {
    for (const el of dialog.querySelectorAll('.gm-lightbox__nav, .gm-lightbox__count')) el.remove();
  } else {
    dialog.querySelector('.gm-lightbox__next').addEventListener('click', () => step(1));
    dialog.querySelector('.gm-lightbox__prev').addEventListener('click', () => step(-1));
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    });
  }

  dialog.querySelector('.gm-lightbox__close').addEventListener('click', () => dialog.close());
  // The dialog fills the viewport, so a click landing on it is a click off the photo.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  // Release the source so a large photo is not held in memory once closed.
  dialog.addEventListener('close', () => dialog.remove());

  show(index);
  document.body.append(dialog);
  dialog.showModal();
}

/* ------------------------------------------------------------------ */
onReady(() => {
  initEnvironment();
  initLazyBackgrounds();
  initSticky();
  initBackgroundVideo();
  initPopups();
  initLightbox();

  for (const widget of document.querySelectorAll('[data-widget_type]')) {
    // The sticky spacer is a visibility-hidden clone; wiring its widgets up would
    // duplicate every document-level listener for no visible effect.
    if (widget.closest('.elementor-sticky__spacer')) continue;
    const type = widget.getAttribute('data-widget_type');
    if (type === 'nav-menu.default') initNavMenu(widget);
    else if (type === 'nested-accordion.default') initAccordion(widget);
    else if (type === 'nested-carousel.default') initCarousel(widget);
    else if (type === 'gallery.default') initGallery(widget);
    else if (type === 'video.default') initVideoWidget(widget);
    else if (type === 'countdown.default') initCountdown(widget);
    else if (type === 'search.default') initSearch(widget);
  }
});
