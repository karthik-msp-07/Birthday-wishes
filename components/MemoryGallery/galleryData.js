/**
 * Memory Lane — gallery configuration & image discovery.
 * Drop photos into /public/gallery/ as 1.jpg, 2.jpg, … up to 10.jpg
 */

const galleryBase = `${import.meta.env.BASE_URL}gallery`.replace(/\/?$/, '');

export const GALLERY_CONFIG = {
  minPhotos: 5,
  maxPhotos: 10,
  basePath: galleryBase,
  extensions: ['.jpg', '.jpeg', '.webp', '.png'],

  // Must mirror script.js cake scroll math — do not change cake script.
  cakeScrollFactor: 4,
  cakeTotalFrames: 384,
  cakePausePx: 500,

  sceneHeightsVh: {
    intro: 120,
    singlePhoto: 100,
    stackPerPhoto: 72,
    carouselPerPhoto: 88,
    finale: 140,
  },

  captions: {
    intro: 'A Journey Through Beautiful Memories ❤️',
    photo1: 'Every picture tells a story...',
    photo2: "Moments we'll always cherish.",
    finaleLine1: 'Thank you for every beautiful memory ❤️',
    finaleLine2: 'Happy Birthday Mom 🎂',
  },
};

export function getCakeBodyHeight() {
  const { cakeScrollFactor, cakeTotalFrames, cakePausePx } = GALLERY_CONFIG;
  const cakeMaxScroll = (cakeTotalFrames - 1) * cakeScrollFactor;
  return cakeMaxScroll + cakePausePx + window.innerHeight;
}

export function getGalleryStartScroll() {
  const { cakeScrollFactor, cakeTotalFrames, cakePausePx } = GALLERY_CONFIG;
  return (cakeTotalFrames - 1) * cakeScrollFactor + cakePausePx;
}

/**
 * Probe /gallery/1.jpg … /gallery/10.jpg (with extension fallbacks).
 */
export async function discoverGalleryImages() {
  const { minPhotos, maxPhotos, basePath, extensions } = GALLERY_CONFIG;
  const found = [];

  for (let i = 1; i <= maxPhotos; i++) {
    let loaded = null;
    for (const ext of extensions) {
      const src = `${basePath}/${i}${ext}`;
      // eslint-disable-next-line no-await-in-loop
      const ok = await probeImage(src, 2500);
      if (ok) {
        loaded = { id: i, src, alt: `Memory ${i}` };
        break;
      }
    }
    if (!loaded) break; // stop at first missing index (1.jpg, 2.jpg, …)
    found.push(loaded);
  }

  if (found.length < minPhotos) {
    console.warn(
      `[Memory Lane] Found ${found.length} photo(s). Add at least ${minPhotos} images to public/gallery/ (1.jpg – ${maxPhotos}.jpg).`
    );
  }

  return found;
}

function probeImage(src, timeoutMs = 2500) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const timer = setTimeout(() => finish(false), timeoutMs);
    const img = new Image();
    img.onload = () => {
      clearTimeout(timer);
      finish(true);
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(false);
    };
    img.src = src;
  });
}

/**
 * Split photos into scene groups based on count (5–10).
 */
export function buildScenePlan(photos) {
  if (!photos.length) {
    return { intro: true, photo1: null, photo2: null, stack: [], carousel: [], finale: [] };
  }

  const photo1 = photos[0] || null;
  const photo2 = photos[1] || null;

  // Scene 4: up to 4 stacked photos (indices 2–5 → photos 3–6)
  const stackEnd = Math.min(6, photos.length);
  const stack = photos.slice(2, stackEnd);

  // Scene 5: any photos after the stack
  const carousel = photos.slice(stackEnd);

  return {
    intro: true,
    photo1,
    photo2,
    stack,
    carousel,
    finale: photos,
  };
}

export function calculateGalleryScrollHeight(plan) {
  const h = GALLERY_CONFIG.sceneHeightsVh;
  let totalVh = h.intro;

  if (plan.photo1) totalVh += h.singlePhoto;
  if (plan.photo2) totalVh += h.singlePhoto;
  totalVh += plan.stack.length * h.stackPerPhoto;
  totalVh += plan.carousel.length * h.carouselPerPhoto;
  if (plan.finale.length) totalVh += h.finale;

  return (totalVh / 100) * window.innerHeight;
}

/**
 * Build scroll segments [{ id, start, end }] in gallery-local coordinates (0 … galleryHeight).
 */
export function buildScrollSegments(plan, galleryHeight) {
  const h = GALLERY_CONFIG.sceneHeightsVh;
  const vhToPx = (vh) => (vh / 100) * window.innerHeight;

  const segments = [];
  let offset = 0;

  const add = (id, vh) => {
    const len = vhToPx(vh);
    segments.push({ id, start: offset, end: offset + len });
    offset += len;
  };

  add('intro', h.intro);
  if (plan.photo1) add('photo1', h.singlePhoto);
  if (plan.photo2) add('photo2', h.singlePhoto);
  plan.stack.forEach((_, i) => add(`stack-${i}`, h.stackPerPhoto));
  plan.carousel.forEach((_, i) => add(`carousel-${i}`, h.carouselPerPhoto));
  if (plan.finale.length) add('finale', h.finale);

  // Normalize if rounding drift
  const scale = galleryHeight / offset;
  if (Math.abs(scale - 1) > 0.001) {
    return segments.map((s) => ({
      ...s,
      start: s.start * scale,
      end: s.end * scale,
    }));
  }

  return segments;
}

export function getSegmentProgress(galleryScrollY, segment) {
  if (galleryScrollY <= segment.start) return 0;
  if (galleryScrollY >= segment.end) return 1;
  return (galleryScrollY - segment.start) / (segment.end - segment.start);
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function clamp(v, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}
