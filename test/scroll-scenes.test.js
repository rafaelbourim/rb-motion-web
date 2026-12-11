import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFrameSequence, createVideoScrubber, frameIndex, mountScrollScene, sceneProgress } from '../src/scroll-scenes.js';

test('progress is clamped and reverses from measured geometry', () => {
  assert.deepEqual([50, 0, -200, -800, -200, 20].map(top => sceneProgress(top, 800)), [0, 0, .25, 1, .25, 0]);
  assert.equal(sceneProgress(16, 320, 80), .2);
  assert.equal(sceneProgress(NaN, 40), 0);
  assert.equal(sceneProgress(2, 0), 0);
});

test('frame lookup handles endpoints, bad input and backwards movement', () => {
  assert.deepEqual([0, .25, 1, .5, 0].map(v => frameIndex(v, 9)), [0, 2, 8, 4, 0]);
  assert.equal(frameIndex(3, 3), 2);
  assert.equal(frameIndex(NaN, 4), 0);
  assert.equal(frameIndex(.5, 0), -1);
});

function sceneFixture() {
  const doc = new EventTarget();
  const win = new EventTarget();
  const m = new EventTarget();
  m.matches = false;
  doc.defaultView = win;
  const frames = new Map();
  let frameNo = 0;
  let top = 0;
  let inset = 0;
  const props = new Map();
  const attrs = new Map();
  win.matchMedia = () => m;
  win.getComputedStyle = () => ({ top: `${inset}px` });
  win.requestAnimationFrame = cb => { frames.set(++frameNo, cb); return frameNo; };
  win.cancelAnimationFrame = id => frames.delete(id);
  const stage = { getBoundingClientRect: () => ({ height: 400 }) };
  const section = {
    ownerDocument: doc,
    dataset: new Proxy({}, { set(_, key, value) { attrs.set('data-rb-motion', value); return true; } }),
    getBoundingClientRect: () => ({ top, height: 800 }),
    getAttribute: key => attrs.get(key) ?? null,
    setAttribute: (key, value) => attrs.set(key, value),
    removeAttribute: key => attrs.delete(key),
    style: {
      getPropertyValue: key => props.get(key) ?? '',
      getPropertyPriority: () => '',
      setProperty: (key, value) => props.set(key, value),
      removeProperty: key => props.delete(key),
    },
  };
  return {
    section, stage, frames, attrs, win, doc,
    tick() {
      const copy = [...frames.values()];
      frames.clear();
      for (const f of copy) f();
    },
    scroll(value) { top = value; win.dispatchEvent(new Event('scroll')); },
    motion(value) { m.matches = value; m.dispatchEvent(new Event('change')); },
    set inset(value) { inset = value; },
  };
}

test('mount coalesces fast changes, starts from restored scroll, and cleans up', () => {
  const f = sceneFixture();
  f.inset = 40;
  f.scroll(-160);
  const draws = [];
  let destroyed = 0;
  const scene = mountScrollScene({ ...f, renderer: { render: p => draws.push(p), destroy: () => destroyed++ } });
  assert.equal(f.attrs.get('data-rb-motion'), 'enabled');
  f.tick();
  assert.deepEqual(draws, [.5]);
  f.scroll(-20);
  f.scroll(-400);
  f.scroll(-80);
  assert.equal(f.frames.size, 1);
  f.tick();
  assert.deepEqual(draws, [.5, .3]);
  assert.equal(scene.progress, .3);
  scene.destroy();
  scene.destroy();
  f.scroll(-400);
  f.tick();
  assert.equal(destroyed, 1);
  assert.equal(draws.length, 2);
  assert.equal(f.attrs.get('data-rb-motion'), undefined);
});

test('reduced motion resets to the poster and follows settings changes', () => {
  const f = sceneFixture();
  f.motion(true);
  const seen = [];
  const renderer = { reset: () => seen.push('poster'), render: p => seen.push(p) };
  const scene = mountScrollScene({ ...f, renderer });
  f.scroll(-100);
  f.tick();
  assert.deepEqual(seen, ['poster']);
  assert.equal(f.attrs.get('data-rb-motion'), 'reduced');
  f.motion(false);
  f.tick();
  assert.deepEqual(seen, ['poster', .25]);
  f.motion(true);
  assert.deepEqual(seen, ['poster', .25, 'poster']);
  scene.destroy();
});

test('sequence honors the latest target after out-of-order requests', () => {
  const loads = new Map();
  class FakeImage {
    set src(v) { this.url = v; loads.set(v, this); }
    get src() { return this.url; }
  }
  const image = {
    ownerDocument: { defaultView: { Image: FakeImage } },
    src: 'cover.webp',
    getAttribute() { return this.src; },
    setAttribute(_, v) { this.src = v; },
    removeAttribute() { this.src = ''; },
  };
  const frames = ['0.webp', '1.webp', '2.webp', '3.webp', '4.webp'];
  const r = createFrameSequence({ image, frames, neighbors: 1, concurrency: 2 });
  r.render(0);
  r.render(1);
  assert.deepEqual([...loads.keys()], ['0.webp', '1.webp']);
  loads.get('0.webp').onload();
  assert.equal(image.src, 'cover.webp');
  assert.ok(loads.has('4.webp'));
  loads.get('4.webp').onload();
  assert.equal(image.src, '4.webp');
  r.render(0);
  assert.equal(image.src, '0.webp');
  r.reset();
  assert.equal(image.src, 'cover.webp');
  r.destroy();
});

test('video coalesces pending seeks, accepts metadata late, and detaches', () => {
  class Video extends EventTarget {
    duration = NaN;
    current = 0;
    seeking = false;
    seeks = [];
    set currentTime(t) { this.current = t; this.seeks.push(t); this.seeking = true; }
    get currentTime() { return this.current; }
    finish() { this.seeking = false; this.dispatchEvent(new Event('seeked')); }
    pause() { this.paused = true; }
  }
  const video = new Video();
  const r = createVideoScrubber({ video });
  r.render(.1);
  assert.equal(video.seeks.length, 0);
  video.duration = 6;
  video.dispatchEvent(new Event('loadedmetadata'));
  r.render(.7);
  r.render(.4);
  assert.equal(video.seeks.length, 1);
  video.finish();
  assert.equal(video.seeks.length, 2);
  assert.ok(Math.abs(video.currentTime - 2.4) < .02);
  video.finish();
  r.render(1);
  assert.ok(video.currentTime < 6);
  r.destroy();
  video.finish();
  r.render(0);
  assert.equal(video.seeks.length, 3);
});
