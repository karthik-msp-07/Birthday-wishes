; (function () {
  'use strict';

  /* -------------------------------------------------------
     CONFIGURATION
     ------------------------------------------------------- */
  const BASE = import.meta.env.BASE_URL || '/';

  const CONFIG = {
    cakeFolders: ['1st', '2nd'],
    framesPerFolder: 192,
    framePrefix: 'ezgif-frame-',
    frameExt: '.webp',
    scrollFactorCake: 4,     // Snappy scrolling for cake section
  };

  const cakeFramesCount = CONFIG.cakeFolders.length * CONFIG.framesPerFolder; // 384
  const totalFrames = cakeFramesCount; // 384

  let isAutoScrolling = false;
  let autoScrollRaf = null;
  let lastUserScrollY = window.scrollY;

  // New Text Script configured with specific frame ranges and zones
  const textBlocksConfig = 
  [
    { text: "Some people make life beautiful...", start: 1, end: 30, zone: 'top-left' },
  
    { text: "And no one does it better than a loving mother.", start: 35, end: 65, zone: 'bottom-left' },
  
    { text: "For every sacrifice made,\nand every lesson taught...", start: 70, end: 105, zone: 'top-right' },
  
    { text: "For the endless love and strength\nyou've given our family.", start: 110, end: 145, zone: 'bottom-right' },
  
    { text: "Every day, your kindness lights our lives,\nand today we celebrate you.", start: 150, end: 185, zone: 'top-left' },
  
    { text: "Strong heart. Gentle soul. Amazing Mother.", start: 190, end: 225, zone: 'bottom-right' },
  
    { text: "Happy Birthday, Mom! ❤️🎉", start: 230, end: 265, zone: 'top-center', customClass: 'giant-text no-glass' },
  
    { text: "This cake was made with love,\njust for someone so special.", start: 270, end: 305, zone: 'bottom-left' },
  
    { text: "Because you deserve all the happiness\nyou bring to others.", start: 310, end: 345, zone: 'top-left' },
  
    { text: "Here's to another year of health,\njoy, laughter, and beautiful memories.", start: 350, end: 375, zone: 'bottom-right' },
  
    { text: "Make a wish, Mom,\nand may all your dreams come true.", start: 376, end: 384, zone: 'center', customClass: 'center-large' }
  ];

  const pad3 = (n) => String(n).padStart(3, '0');

  /* -------------------------------------------------------
     BUILD FRAME PATH LIST
     ------------------------------------------------------- */
  const framePaths = [];
  CONFIG.cakeFolders.forEach((folder) => {
    for (let i = 1; i <= CONFIG.framesPerFolder; i++) {
      framePaths.push(`${BASE}${folder}/${CONFIG.framePrefix}${pad3(i)}${CONFIG.frameExt}`);
    }
  });

  /* -------------------------------------------------------
     NON-LINEAR SCROLL MAPPING FUNCTIONS
     ------------------------------------------------------- */
  function getScrollForFrame(f) {
    const scrollFactorCake = CONFIG.scrollFactorCake;
    if (f < 383) {
      return f * scrollFactorCake;
    } else {
      return 383 * scrollFactorCake; // The start of the final pause
    }
  }

  function getFrameForScroll(y) {
    const scrollFactorCake = CONFIG.scrollFactorCake;
    const cakeMaxScroll = 383 * scrollFactorCake; // 1532
    if (y <= cakeMaxScroll) {
      return y / scrollFactorCake;
    } else {
      return 383; // Hold on final frame
    }
  }

  /* -------------------------------------------------------
     HIGH-PERFORMANCE PROGRESSIVE PRELOADER
     ------------------------------------------------------- */
  const loadedImages = new Array(totalFrames);
  const INITIAL_BLOCKING_FRAMES = 15; // Only block loading screen on first 15 frames!
  let initialLoadedCount = 0;
  let scrollEngineStarted = false;

  const loadingScreen = document.getElementById('loading-screen');
  const progressBar = document.getElementById('progress-bar');

  function markInitialFrameLoaded(index, img) {
    if (img) loadedImages[index] = img;
    initialLoadedCount++;
    if (progressBar) {
      progressBar.style.width = `${Math.min(100, (initialLoadedCount / INITIAL_BLOCKING_FRAMES) * 100)}%`;
    }
    if (initialLoadedCount >= INITIAL_BLOCKING_FRAMES) {
      startScrollEngine();
    }
  }

  function loadFrame(index, onDone) {
    const img = new Image();
    img.onload = () => onDone(index, img);
    img.onerror = () => {
      const fallback = new Image();
      fallback.onload = () => onDone(index, fallback);
      fallback.onerror = () => onDone(index, null);
      fallback.src = framePaths[index].replace('.webp', '.jpg');
    };
    img.src = framePaths[index];
  }

  function preloadAll() {
    // Stage 1: Fast-loading initial blocking frames for instant page load
    for (let i = 0; i < INITIAL_BLOCKING_FRAMES; i++) {
      loadFrame(i, markInitialFrameLoaded);
    }

    // Never leave the page stuck if some frames fail or hang
    setTimeout(startScrollEngine, 4000);
  }

  function startScrollEngine() {
    if (scrollEngineStarted) return;
    scrollEngineStarted = true;
    initScrollEngine();
    preloadRestOfFrames();
  }

  function preloadRestOfFrames() {
    // Preload remaining frames in background
    for (let i = INITIAL_BLOCKING_FRAMES; i < totalFrames; i++) {
      loadFrame(i, (index, img) => {
        if (img) loadedImages[index] = img;
      });
    }
  }

  /* -------------------------------------------------------
     CANVAS & SCROLL ENGINE
     ------------------------------------------------------- */
  const canvas = document.getElementById('frame-canvas');
  const ctx = canvas.getContext('2d', { alpha: false }); // Optimize performance
  const textContainer = document.getElementById('text-overlays-container');
  const nav = document.getElementById('glass-nav');
  const scrollProgress = document.getElementById('scroll-progress');

  function buildDOM() {
    // Generate text overlays
    textBlocksConfig.forEach((block, idx) => {
      const el = document.createElement('div');
      el.className = `text-overlay ${block.zone} ${block.customClass || ''}`;
      el.id = `text-block-${idx}`;
      textContainer.appendChild(el);
      block.el = el;
    });

    // Setup nav links smooth scrolling
    document.querySelectorAll('.nav-links a').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetFrame = parseInt(link.getAttribute('data-frame'));
        const targetScroll = getScrollForFrame(targetFrame);
        window.scrollTo({
          top: targetScroll,
          behavior: 'smooth'
        });
      });
    });
  }

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    // Ensure smooth pixel rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    render();
  }

  function drawImageProp(ctx, img, x, y, w, h, offsetX, offsetY) {
    if (arguments.length === 2) {
      x = y = 0;
      w = parseFloat(canvas.style.width);
      h = parseFloat(canvas.style.height);
    }
    offsetX = typeof offsetX === "number" ? offsetX : 0.5;
    offsetY = typeof offsetY === "number" ? offsetY : 0.5;
    if (offsetX < 0) offsetX = 0;
    if (offsetY < 0) offsetY = 0;
    if (offsetX > 1) offsetX = 1;
    if (offsetY > 1) offsetY = 1;

    var iw = img.width, ih = img.height, r = Math.min(w / iw, h / ih),
      nw = iw * r, nh = ih * r, cx, cy, cw, ch, ar = 1;

    if (nw < w) ar = w / nw;
    if (Math.abs(ar - 1) < 1e-14 && nh < h) ar = h / nh;
    nw *= ar; nh *= ar;
    cw = iw / (nw / w); ch = ih / (nh / h);
    cx = (iw - cw) * offsetX; cy = (ih - ch) * offsetY;

    if (cx < 0) cx = 0; if (cy < 0) cy = 0;
    if (cw > iw) cw = iw; if (ch > ih) ch = ih;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, cx, cy, cw, ch, x, y, w, h);
  }

  let currentFrameIndex = -1;
  let lastCanvasWidth = 0;
  let lastCanvasHeight = 0;

  function render() {
    const currentScrollY = window.scrollY;
    const exactFrame = getFrameForScroll(currentScrollY);
    let frameIndex = Math.floor(exactFrame);

    const isResize = lastCanvasWidth !== canvas.width || lastCanvasHeight !== canvas.height;

    if (frameIndex !== currentFrameIndex || isResize) {
      const frameToDraw = loadedImages[frameIndex] || loadedImages[currentFrameIndex] || loadedImages[0];
      if (frameToDraw) {
        drawImageProp(ctx, frameToDraw);
        if (loadedImages[frameIndex]) {
          currentFrameIndex = frameIndex;
        }
        lastCanvasWidth = canvas.width;
        lastCanvasHeight = canvas.height;
      }
    }

    // Typewriter & Fade Out Logic
    textBlocksConfig.forEach(block => {
      // Active window is from 'start' up to 'end' + 15 frames fade out
      if (exactFrame >= block.start && exactFrame <= block.end + 15) {
        if (exactFrame <= block.end) {
          // Typing phase
          block.el.style.opacity = 1;
          const progressWithinRange = (exactFrame - block.start) / (block.end - block.start);
          const charsToShow = Math.floor(progressWithinRange * block.text.length);
          let currentText = block.text.substring(0, charsToShow);
          block.el.innerHTML = currentText;
        } else {
          // Fade out phase
          const fadeProgress = (exactFrame - block.end) / 15; // 0 to 1
          block.el.style.opacity = 1 - fadeProgress;
        }
      } else {
        block.el.style.opacity = 0;
      }
    });

    // Scroll Progress Indicator
    const maxVisibleScroll = getScrollForFrame(totalFrames - 1);
    let scrollFractionVisible = maxVisibleScroll > 0 ? Math.min(1, currentScrollY / maxVisibleScroll) : 0;
    if (scrollProgress) {
      scrollProgress.style.height = `${scrollFractionVisible * 100}%`;
    }

    // Nav bar entry check (show nav bar after initial scroll)
    if (nav) {
      if (currentScrollY > 50) {
        nav.classList.remove('hidden');
      } else {
        nav.classList.add('hidden');
      }
    }
  }

  function onScroll() {
    render();
    lastUserScrollY = window.scrollY;
  }

  function initScrollEngine() {
    buildDOM();

    // Set page body scroll height
    const pauseCake = 500; // 500px hold on the final frame
    const requiredHeight = getScrollForFrame(totalFrames - 1) + pauseCake + window.innerHeight;
    document.body.style.height = `${requiredHeight}px`;

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (loadingScreen) {
      loadingScreen.classList.add('hidden');
    }
    render();
  }

  // Start preloading immediately
  preloadAll();

  /* -------------------------------------------------------
     MUSIC PLAYER TOGGLE ENGINE
     ------------------------------------------------------- */
  const musicBtn = document.getElementById('music-toggle');
  const audio = document.getElementById('bg-music');
  let isPlaying = false;

  if (musicBtn && audio) {
    musicBtn.addEventListener('click', () => {
      if (isPlaying) {
        audio.pause();
        musicBtn.classList.remove('playing');
      } else {
        audio.play().catch(() => { });
        musicBtn.classList.add('playing');
      }
      isPlaying = !isPlaying;
    });
  }

})();
