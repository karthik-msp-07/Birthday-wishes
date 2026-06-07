/**
 * GalleryCaption — elegant scroll-driven caption overlay.
 */

export function createGalleryCaption(text, className = '') {
  const el = document.createElement('p');
  el.className = `gallery-caption ${className}`.trim();
  el.textContent = text;
  el.setAttribute('aria-live', 'polite');
  return el;
}

export function updateCaptionOpacity(el, progress, { fadeInEnd = 0.25, fadeOutStart = 0.78 } = {}) {
  if (!el) return;
  let opacity = 1;
  if (progress < fadeInEnd) {
    opacity = progress / fadeInEnd;
  } else if (progress > fadeOutStart) {
    opacity = 1 - (progress - fadeOutStart) / (1 - fadeOutStart);
  }
  el.style.opacity = String(Math.max(0, Math.min(1, opacity)));
}
