/**
 * GalleryScene — DOM builders for each Memory Lane scene type.
 */

import { createGalleryCaption } from './GalleryCaption.js';
import { GALLERY_CONFIG } from './galleryData.js';

export function createGalleryImage(photo, className = '') {
  const wrap = document.createElement('div');
  wrap.className = `gallery-photo-wrap ${className}`.trim();

  const img = document.createElement('img');
  img.className = 'gallery-photo';
  img.src = photo.src;
  img.alt = photo.alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.width = 800;
  img.height = 600;

  wrap.appendChild(img);
  return { wrap, img };
}

export function createIntroScene() {
  const scene = document.createElement('div');
  scene.className = 'gallery-scene scene-intro';
  scene.dataset.scene = 'intro';

  const inner = document.createElement('div');
  inner.className = 'scene-intro-inner';

  const title = document.createElement('h2');
  title.className = 'scene-intro-title';
  title.textContent = GALLERY_CONFIG.captions.intro;

  inner.appendChild(title);
  scene.appendChild(inner);
  return scene;
}

export function createSinglePhotoScene(id, photo, captionText, variant = 'zoom') {
  const scene = document.createElement('div');
  scene.className = `gallery-scene scene-single scene-${variant}`;
  scene.dataset.scene = id;

  const { wrap } = createGalleryImage(photo, 'single-photo-frame');
  const caption = createGalleryCaption(captionText);

  scene.appendChild(wrap);
  scene.appendChild(caption);
  return scene;
}

export function createStackScene(stackPhotos) {
  const scene = document.createElement('div');
  scene.className = 'gallery-scene scene-stack';
  scene.dataset.scene = 'stack';

  const stackEl = document.createElement('div');
  stackEl.className = 'stack-container';

  stackPhotos.forEach((photo, i) => {
    const card = document.createElement('div');
    card.className = 'stack-card';
    card.dataset.stackIndex = String(i);
    const { wrap } = createGalleryImage(photo, 'stack-photo-frame');
    card.appendChild(wrap);
    stackEl.appendChild(card);
  });

  scene.appendChild(stackEl);
  return scene;
}

export function createCarouselScene(carouselPhotos) {
  const scene = document.createElement('div');
  scene.className = 'gallery-scene scene-carousel';
  scene.dataset.scene = 'carousel';

  const track = document.createElement('div');
  track.className = 'carousel-track';

  carouselPhotos.forEach((photo, i) => {
    const slide = document.createElement('div');
    slide.className = 'carousel-slide';
    slide.dataset.carouselIndex = String(i);
    const { wrap } = createGalleryImage(photo, 'carousel-photo-frame');
    slide.appendChild(wrap);
    track.appendChild(slide);
  });

  scene.appendChild(track);
  return scene;
}

export function createFinaleScene(allPhotos) {
  const scene = document.createElement('div');
  scene.className = 'gallery-scene scene-finale';
  scene.dataset.scene = 'finale';

  const collage = document.createElement('div');
  collage.className = 'finale-collage';

  allPhotos.forEach((photo, i) => {
    const tile = document.createElement('div');
    tile.className = 'collage-tile';
    tile.style.setProperty('--tile-i', String(i));
    const { wrap } = createGalleryImage(photo, 'collage-photo-frame');
    tile.appendChild(wrap);
    collage.appendChild(tile);
  });

  const textBlock = document.createElement('div');
  textBlock.className = 'finale-text-block';

  const line1 = document.createElement('p');
  line1.className = 'finale-line finale-line-1';
  line1.textContent = GALLERY_CONFIG.captions.finaleLine1;

  const line2 = document.createElement('h2');
  line2.className = 'finale-line finale-line-2';
  line2.textContent = GALLERY_CONFIG.captions.finaleLine2;

  textBlock.appendChild(line1);
  textBlock.appendChild(line2);

  const confetti = document.createElement('div');
  confetti.className = 'finale-confetti';
  confetti.setAttribute('aria-hidden', 'true');

  scene.appendChild(collage);
  scene.appendChild(textBlock);
  scene.appendChild(confetti);
  return scene;
}

export function buildGalleryDOM(plan) {
  const viewport = document.createElement('div');
  viewport.className = 'memory-lane-viewport';

  const scenes = [];

  scenes.push(createIntroScene());

  if (plan.photo1) {
    scenes.push(
      createSinglePhotoScene('photo1', plan.photo1, GALLERY_CONFIG.captions.photo1, 'zoom')
    );
  }

  if (plan.photo2) {
    scenes.push(
      createSinglePhotoScene('photo2', plan.photo2, GALLERY_CONFIG.captions.photo2, 'slide')
    );
  }

  if (plan.stack.length) {
    scenes.push(createStackScene(plan.stack));
  }

  if (plan.carousel.length) {
    scenes.push(createCarouselScene(plan.carousel));
  }

  if (plan.finale.length) {
    scenes.push(createFinaleScene(plan.finale));
  }

  scenes.forEach((s) => viewport.appendChild(s));
  return { viewport, scenes };
}
