const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

export function sceneProgress(top, distance, anchor = 0) {
  if (![top, distance, anchor].every(Number.isFinite)) return 0;
  return clamp((anchor - top) / Math.max(1, distance));
}

export function frameIndex(progress, count) {
  if (!Number.isInteger(count) || count < 1) return -1;
  return Math.round(clamp(Number.isFinite(progress) ? progress : 0) * (count - 1));
}

export function mountScrollScene({ section, stage, renderer, onProgress, onError }) {
  if (!section?.getBoundingClientRect || !stage?.getBoundingClientRect || !renderer?.render) {
    throw new TypeError('A section, stage and renderer are required.');
  }
  const doc = section.ownerDocument;
  const win = doc.defaultView;
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let active = true;
  let frame = null;
  let progress = -1;
  let destroyed = false;
  let previousMode;
  let observer;
  let resize;
  const originalMode = section.getAttribute('data-rb-motion');
  const oldProgress = section.style.getPropertyValue('--rb-progress');
  const oldPriority = section.style.getPropertyPriority('--rb-progress');

  function render() {
    frame = null;
    if (!active || destroyed || doc.hidden) return;
    const sectionRect = section.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const inset = Number.parseFloat(win.getComputedStyle(stage).top);
    const anchor = Number.isFinite(inset) ? inset : 0;
    const next = sceneProgress(sectionRect.top, sectionRect.height - stageRect.height, anchor);
    if (next === progress) return;
    progress = next;
    section.style.setProperty('--rb-progress', String(next));
    try { renderer.render(next); } catch (error) { onError?.(error); }
    onProgress?.(next);
  }

  function refresh() {
    if (frame === null && active && !destroyed && !doc.hidden) frame = win.requestAnimationFrame(render);
  }

  function setMotion() {
    const allowed = !reduced.matches;
    if (allowed === previousMode) return;
    previousMode = allowed;
    progress = -1;
    section.dataset.rbMotion = allowed ? 'enabled' : 'reduced';
    if (allowed) refresh();
    else {
      if (frame !== null) win.cancelAnimationFrame(frame);
      frame = null;
      renderer.reset?.();
      section.style.setProperty('--rb-progress', '0');
      onProgress?.(0);
    }
  }

  if (win.IntersectionObserver) {
    observer = new win.IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      if (active && previousMode) refresh();
    }, { rootMargin: '100px 0px' });
    observer.observe(section);
  }
  if (win.ResizeObserver) {
    resize = new win.ResizeObserver(() => { if (previousMode) refresh(); });
    resize.observe(section);
    resize.observe(stage);
  }
  const onUpdate = () => { if (previousMode) refresh(); };
  win.addEventListener('scroll', onUpdate, { passive: true });
  win.addEventListener('resize', onUpdate, { passive: true });
  win.addEventListener('pageshow', onUpdate);
  doc.addEventListener('visibilitychange', onUpdate);
  reduced.addEventListener('change', setMotion);
  try { setMotion(); } catch (error) { onError?.(error); }

  return {
    get progress() { return Math.max(0, progress); },
    refresh: onUpdate,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (frame !== null) win.cancelAnimationFrame(frame);
      observer?.disconnect();
      resize?.disconnect();
      win.removeEventListener('scroll', onUpdate);
      win.removeEventListener('resize', onUpdate);
      win.removeEventListener('pageshow', onUpdate);
      doc.removeEventListener('visibilitychange', onUpdate);
      reduced.removeEventListener('change', setMotion);
      renderer.destroy?.();
      if (originalMode === null) section.removeAttribute('data-rb-motion');
      else section.setAttribute('data-rb-motion', originalMode);
      if (oldProgress) section.style.setProperty('--rb-progress', oldProgress, oldPriority);
      else section.style.removeProperty('--rb-progress');
    },
  };
}

export function createFrameSequence({ image, frames, neighbors = 2, concurrency = 3, cacheSize = 12, onError }) {
  if (!image?.ownerDocument || !Array.isArray(frames) || !frames.length) {
    throw new TypeError('A target image and at least one frame are required.');
  }
  const limit = (value, fallback, max) => Number.isFinite(value)
    ? Math.round(clamp(value, 1, max)) : fallback;
  const radius = Number.isFinite(neighbors) ? Math.round(clamp(neighbors, 0, 6)) : 2;
  const maxInFlight = limit(concurrency, 3, 6);
  const maxCached = Math.max(radius * 2 + 1, limit(cacheSize, 12, 48));
  const ViewImage = image.ownerDocument.defaultView.Image;
  const poster = image.getAttribute('src');
  const states = new Map();
  const failed = new Set();
  let target = -1;
  let running = 0;
  let direction = 1;
  let destroyed = false;

  function restore() {
    if (poster === null) image.removeAttribute('src');
    else image.setAttribute('src', poster);
  }

  function trim() {
    const ready = [...states.entries()].filter(([, state]) => state.complete);
    ready.sort(([a], [b]) => Math.abs(b - target) - Math.abs(a - target));
    for (let i = 0; i < ready.length - maxCached; i += 1) states.delete(ready[i][0]);
  }

  function showTarget() {
    const ready = states.get(target);
    if (ready?.complete && image.src !== ready.image.src) image.src = ready.image.src;
  }

  function queue() {
    if (destroyed || target < 0) return;
    const order = [target];
    for (let i = 1; i <= radius; i += 1) order.push(target + i * direction, target - i * direction);
    for (const index of order) {
      if (running >= maxInFlight) break;
      if (index < 0 || index >= frames.length || states.has(index) || failed.has(index)) continue;
      const preloaded = new ViewImage();
      const state = { image: preloaded, complete: false };
      states.set(index, state);
      running += 1;
      preloaded.onload = () => {
        if (destroyed) return;
        state.complete = true;
        running -= 1;
        showTarget();
        trim();
        queue();
      };
      preloaded.onerror = () => {
        if (destroyed) return;
        states.delete(index);
        failed.add(index);
        running -= 1;
        onError?.(frames[index], index);
        queue();
      };
      preloaded.src = frames[index];
    }
  }

  function reset() {
    target = -1;
    restore();
  }

  return {
    render(progress) {
      if (destroyed) return;
      const index = frameIndex(progress, frames.length);
      if (index === target) return;
      if (target >= 0) direction = Math.sign(index - target);
      target = index;
      showTarget();
      queue();
    },
    reset,
    destroy() {
      destroyed = true;
      for (const state of states.values()) {
        state.image.onload = null;
        state.image.onerror = null;
      }
      states.clear();
      reset();
    },
  };
}

export function createVideoScrubber({ video, epsilon = 1 / 60, onError }) {
  if (!video?.addEventListener) throw new TypeError('A video element is required.');
  let progress = null;
  let destroyed = false;
  const tolerance = Number.isFinite(epsilon) ? Math.max(0.001, epsilon) : 1 / 60;

  function seek() {
    if (destroyed || progress === null || video.seeking || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const candidate = clamp(progress) * Math.max(0, video.duration - tolerance);
    if (Math.abs(video.currentTime - candidate) <= tolerance) return;
    try { video.currentTime = candidate; } catch (error) { onError?.(error); }
  }

  const fail = () => onError?.(video.error);
  video.pause();
  video.addEventListener('loadedmetadata', seek);
  video.addEventListener('seeked', seek);
  video.addEventListener('error', fail);

  return {
    render(value) {
      progress = Number.isFinite(value) ? value : 0;
      seek();
    },
    reset() {
      progress = 0;
      seek();
    },
    destroy() {
      destroyed = true;
      video.removeEventListener('loadedmetadata', seek);
      video.removeEventListener('seeked', seek);
      video.removeEventListener('error', fail);
    },
  };
}
