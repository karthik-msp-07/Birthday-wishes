/**
 * MemoryGallery — Scroll Experience 3 (standalone, additive).
 * Does not modify the cake scroll engine in script.js.
 */

import {
  discoverGalleryImages,
  buildScenePlan,
  calculateGalleryScrollHeight,
  buildScrollSegments,
  getGalleryStartScroll,
  getCakeBodyHeight,
  getSegmentProgress,
  easeOutCubic,
  easeInOutCubic,
  clamp,
} from './galleryData.js';
import { buildGalleryDOM } from './GalleryScene.js';
import { updateCaptionOpacity } from './GalleryCaption.js';

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const IS_MOBILE = window.matchMedia('(max-width: 768px)').matches;

let galleryStart = 0;
let galleryHeight = 0;
let segments = [];
let scenePlan = null;
let rafPending = false;
let confettiSpawned = false;
let currentLocalY = 0;

export async function initMemoryGallery() {
  const photos = await discoverGalleryImages();
  if (!photos.length) return;

  scenePlan = buildScenePlan(photos);
  galleryHeight = calculateGalleryScrollHeight(scenePlan);
  segments = buildScrollSegments(scenePlan, galleryHeight);

  const section = document.createElement('section');
  section.id = 'memory-lane';
  section.setAttribute('aria-label', 'Memory Lane');
  section.setAttribute('aria-hidden', 'true');

  const { viewport } = buildGalleryDOM(scenePlan);
  section.appendChild(viewport);

  const spacer = document.createElement('div');
  spacer.id = 'memory-lane-scroll-spacer';
  spacer.setAttribute('aria-hidden', 'true');

  document.body.appendChild(section);
  document.body.appendChild(spacer);

  await waitForCakeReady();
  extendBodyScroll();
  watchCakeBodyHeight();
  setupNavLink();
  bindEvents();
  onScrollUpdate();
}

function watchCakeBodyHeight() {
  const observer = new MutationObserver(() => {
    const cakeOnly = parseInt(document.body.style.height, 10);
    const spacer = document.getElementById('memory-lane-scroll-spacer');
    if (!cakeOnly || !spacer || !galleryHeight) return;
    const expected = cakeOnly + galleryHeight;
    const current = parseInt(document.body.style.height, 10);
    if (current < expected - 2) {
      document.body.style.height = `${expected}px`;
    }
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
}

function waitForCakeReady() {
  return new Promise((resolve) => {
    const fallback = () => resolve(getCakeBodyHeight());
    const check = () => {
      const h = parseInt(document.body.style.height, 10);
      if (h > window.innerHeight * 2) {
        resolve(h);
      } else {
        requestAnimationFrame(check);
      }
    };
    check();
    setTimeout(fallback, 6000);
  });
}

function extendBodyScroll() {
  galleryStart = getGalleryStartScroll();
  const cakeBodyHeight = parseInt(document.body.style.height, 10) || getCakeBodyHeight();
  const spacer = document.getElementById('memory-lane-scroll-spacer');
  if (spacer) spacer.style.height = `${galleryHeight}px`;
  document.body.style.height = `${cakeBodyHeight + galleryHeight}px`;
}

function setupNavLink() {
  const navLinks = document.querySelector('.nav-links');
  if (!navLinks || navLinks.querySelector('[data-gallery="memory-lane"]')) return;

  const link = document.createElement('a');
  link.href = '#memory-lane';
  link.setAttribute('data-gallery', 'memory-lane');
  link.textContent = 'Memory Lane';
  link.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: galleryStart + 40, behavior: 'smooth' });
  });
  navLinks.appendChild(link);
}

function bindEvents() {
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
}

function onResize() {
  if (!scenePlan) return;
  galleryHeight = calculateGalleryScrollHeight(scenePlan);
  segments = buildScrollSegments(scenePlan, galleryHeight);
  extendBodyScroll();
  scheduleUpdate();
}

function scheduleUpdate() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => {
    rafPending = false;
    onScrollUpdate();
  });
}

function onScrollUpdate() {
  const scrollY = window.scrollY;
  const fadeLead = window.innerHeight * 0.45;
  const fadeStart = galleryStart - fadeLead;

  const cakeContainer = document.getElementById('scroll-container');
  if (cakeContainer) {
    if (scrollY >= fadeStart) {
      const t = clamp((scrollY - fadeStart) / fadeLead);
      cakeContainer.style.opacity = String(1 - easeInOutCubic(t));
    } else {
      cakeContainer.style.opacity = '1';
    }
  }

  const section = document.getElementById('memory-lane');
  if (!section) return;

  currentLocalY = scrollY - galleryStart;
  const inGallery = currentLocalY > -window.innerHeight * 0.1 && scrollY >= fadeStart;

  section.setAttribute('aria-hidden', inGallery && currentLocalY > 0 ? 'false' : 'true');
  section.classList.toggle('is-active', inGallery && currentLocalY > 0);

  if (currentLocalY <= 0) {
    resetScenes(section);
    return;
  }

  updateScenes(section, currentLocalY);
}

function resetScenes(section) {
  section.querySelectorAll('.gallery-scene').forEach((s) => {
    s.style.opacity = '0';
    s.style.pointerEvents = 'none';
  });
}

function updateScenes(section, localY) {
  const intensity = IS_MOBILE ? 0.65 : 1;
  const sceneStates = new Map();

  segments.forEach((seg) => {
    const progress = getSegmentProgress(localY, seg);
    const sceneEl = findSceneForSegment(section, seg);
    if (!sceneEl) return;

    const key = sceneEl.dataset.scene;
    const edgeIn = clamp(progress * 5);
    const edgeOut = clamp((1 - progress) * 5);
    const sceneOpacity = Math.min(edgeIn, edgeOut);
    const isActive = progress > 0 && progress < 1;

    const prev = sceneStates.get(key);
    if (!prev || sceneOpacity > prev.opacity) {
      sceneStates.set(key, { el: sceneEl, opacity: sceneOpacity, isActive, seg, progress });
    }
  });

  sceneStates.forEach(({ el, opacity, isActive }) => {
    el.style.opacity = isActive ? String(Math.max(opacity, 0.001)) : '0';
    el.style.pointerEvents = isActive ? 'auto' : 'none';
  });

  // Animate only the currently active segment per scene
  segments.forEach((seg) => {
    const progress = getSegmentProgress(localY, seg);
    if (progress <= 0 || progress >= 1) return;

    const sceneEl = findSceneForSegment(section, seg);
    if (!sceneEl) return;

    const state = sceneStates.get(sceneEl.dataset.scene);
    if (state && state.seg.id === seg.id) {
      applySceneAnimation(sceneEl, seg, progress, localY, intensity);
    }
  });
}

function findSceneForSegment(section, seg) {
  if (seg.id === 'intro') return section.querySelector('[data-scene="intro"]');
  if (seg.id === 'photo1') return section.querySelector('[data-scene="photo1"]');
  if (seg.id === 'photo2') return section.querySelector('[data-scene="photo2"]');
  if (seg.id.startsWith('stack-')) return section.querySelector('[data-scene="stack"]');
  if (seg.id.startsWith('carousel-')) return section.querySelector('[data-scene="carousel"]');
  if (seg.id === 'finale') return section.querySelector('[data-scene="finale"]');
  return null;
}

function applySceneAnimation(sceneEl, seg, progress, localY, intensity) {
  const p = easeOutCubic(clamp(progress));

  if (seg.id === 'intro') {
    const inner = sceneEl.querySelector('.scene-intro-inner');
    const y = REDUCED_MOTION ? 0 : (1 - p) * 40 * intensity;
    const scale = REDUCED_MOTION ? 1 : 0.94 + p * 0.06;
    if (inner) {
      inner.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
      inner.style.opacity = String(p);
    }
    return;
  }

  if (seg.id === 'photo1') {
    const frame = sceneEl.querySelector('.single-photo-frame');
    const caption = sceneEl.querySelector('.gallery-caption');
    const scale = REDUCED_MOTION ? 1 : 1.08 - p * 0.08 * intensity;
    if (frame) frame.style.transform = `scale(${scale})`;
    updateCaptionOpacity(caption, p);
    return;
  }

  if (seg.id === 'photo2') {
    const frame = sceneEl.querySelector('.single-photo-frame');
    const caption = sceneEl.querySelector('.gallery-caption');
    const slideX = REDUCED_MOTION ? 0 : (1 - p) * 16 * intensity;
    if (frame) {
      frame.style.transform = `translate3d(${slideX}vw, 0, 0) scale(${0.9 + p * 0.1})`;
    }
    updateCaptionOpacity(caption, p);
    return;
  }

  if (seg.id.startsWith('stack-')) {
    updateStackCards(sceneEl, seg.id, localY, intensity);
    return;
  }

  if (seg.id.startsWith('carousel-')) {
    updateCarouselSlide(sceneEl, seg.id, p, intensity);
    return;
  }

  if (seg.id === 'finale') {
    updateFinale(sceneEl, p, intensity);
  }
}

function updateStackCards(sceneEl, activeSegId, localY, intensity) {
  const idx = parseInt(activeSegId.split('-')[1], 10);
  const cards = sceneEl.querySelectorAll('.stack-card');
  const seg = segments.find((s) => s.id === activeSegId);
  if (!seg) return;
  const progress = getSegmentProgress(localY, seg);
  const p = easeOutCubic(clamp(progress));

  cards.forEach((card, i) => {
    const offset = (i - idx) * (IS_MOBILE ? 10 : 18) * intensity;
    const y = i * 8 + (1 - p) * 20 * (i === idx ? 1 : 0);

    let opacity = 0.2;
    if (i < idx) opacity = 0.3;
    else if (i === idx) opacity = 0.35 + p * 0.65;
    else if (i === idx + 1) opacity = p * 0.45;

    card.style.transform = `translate3d(${offset}px, ${y}px, 0) scale(${0.86 + (i === idx ? p * 0.14 : 0.08)})`;
    card.style.opacity = String(opacity);
    card.style.zIndex = String(10 + i);
  });
}

function updateCarouselSlide(sceneEl, segId, progress, intensity) {
  const idx = parseInt(segId.split('-')[1], 10);
  const slides = sceneEl.querySelectorAll('.carousel-slide');

  slides.forEach((slide, i) => {
    const depth = i - idx;
    const isActive = i === idx;
    const localP = isActive ? progress : 0;
    const scale = REDUCED_MOTION ? 1 : 0.8 + localP * 0.2;
    const z = REDUCED_MOTION ? 0 : depth * -60 * intensity;
    const x = REDUCED_MOTION ? 0 : depth * 10 * intensity;

    slide.style.transform = `translate3d(${x}%, 0, ${z}px) scale(${scale})`;
    slide.style.opacity = isActive ? String(localP) : String(Math.max(0, 0.2 - Math.abs(depth) * 0.12));
    slide.style.zIndex = String(30 - Math.abs(depth));
  });
}

function updateFinale(sceneEl, progress, intensity) {
  const collage = sceneEl.querySelector('.finale-collage');
  const line1 = sceneEl.querySelector('.finale-line-1');
  const line2 = sceneEl.querySelector('.finale-line-2');
  const tiles = sceneEl.querySelectorAll('.collage-tile');

  tiles.forEach((tile, i) => {
    const delay = i * 0.035;
    const tileP = easeOutCubic(clamp((progress - delay) / (1 - delay * 2)));
    tile.style.opacity = String(tileP);
    tile.style.transform = `scale(${0.85 + tileP * 0.15}) rotate(${(1 - tileP) * (i % 2 ? 3 : -3) * intensity}deg)`;
  });

  if (collage) {
    collage.style.opacity = String(easeOutCubic(clamp(progress / 0.55)));
  }

  if (line1) {
    const p1 = easeOutCubic(clamp((progress - 0.35) / 0.35));
    line1.style.opacity = String(p1);
    line1.style.transform = `translate3d(0, ${(1 - p1) * 20}px, 0)`;
  }

  if (line2) {
    const p2 = easeOutCubic(clamp((progress - 0.55) / 0.35));
    line2.style.opacity = String(p2);
    line2.style.transform = `translate3d(0, ${(1 - p2) * 24}px, 0) scale(${0.96 + p2 * 0.04})`;
  }

  if (progress > 0.72 && !confettiSpawned && !REDUCED_MOTION) {
    confettiSpawned = true;
    spawnConfetti(sceneEl.querySelector('.finale-confetti'));
  }
}

function spawnConfetti(container) {
  if (!container) return;
  const colors = ['#FFD700', '#F5C518', '#FFD060', '#ffffff', '#ff9ecd'];
  const count = IS_MOBILE ? 24 : 40;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.8}s`;
    piece.style.animationDuration = `${2.2 + Math.random() * 1.5}s`;
    container.appendChild(piece);
  }
}

initMemoryGallery().catch((err) => {
  console.error('[Memory Lane] Failed to initialize:', err);
});
