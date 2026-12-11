import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { chapters, chapterAtProgress, CLIP_LENGTH } from '../demos/core/timeline.js';

test('RB Core switches chapters at the calibrated frame thresholds in either direction', () => {
  assert.equal(chapters.length, 4);
  assert.equal(chapterAtProgress(NaN), 0);
  assert.equal(chapterAtProgress(-0.1), 0);
  assert.equal(chapterAtProgress(1.2), 3);
  for (const [index, chapter] of chapters.entries()) {
    assert.equal(chapterAtProgress(chapter.at / CLIP_LENGTH), index);
    assert.equal(chapterAtProgress(chapter.focus / CLIP_LENGTH), index);
    if (index > 0) assert.equal(chapterAtProgress((chapter.at - 0.001) / CLIP_LENGTH), index - 1);
    assert.ok(chapter.title && chapter.enTitle && chapter.copy && chapter.enCopy);
  }
});

test('RB Core source and media are local and the no-script default is English', async () => {
  const root = new URL('../demos/core/', import.meta.url);
  const html = await readFile(new URL('index.html', root), 'utf8');
  assert.match(html, /<html lang="en">/);
  assert.match(html, /id="chapter">Enclosure</);
  assert.match(html, /type="module" src="core\.js"/);
  assert.doesNotMatch(html, /data:video/);
  for (const path of ['media/assembled.jpg', 'media/rear.jpg', 'media/cooling.jpg', 'media/board.jpg', 'media/rb-core.mp4', 'media/rb-core.webm']) {
    assert.ok((await readFile(new URL(path, root))).length > 1024, path);
  }
});
