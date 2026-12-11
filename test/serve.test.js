import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';

import { createDemoServer, parseRange } from '../scripts/serve.js';

test('valid byte ranges cover bounded, open and suffix requests', () => {
  assert.equal(parseRange(undefined, 100), null);
  assert.deepEqual(parseRange('bytes=10-30', 100), { start: 10, end: 30 });
  assert.deepEqual(parseRange('bytes=95-', 100), { start: 95, end: 99 });
  assert.deepEqual(parseRange('bytes=-5', 100), { start: 95, end: 99 });
  assert.equal(parseRange('bytes=100-', 100), false);
  assert.equal(parseRange('bytes=-0', 100), false);
  assert.equal(parseRange('bytes=0-1,3-4', 100), false);
});

test('loopback demo returns partial content and serves the main route', async (t) => {
  const server = createDemoServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const url = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(url);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /url=\.\/demos\/core\/index\.html/);
  const core = await fetch(`${url}/demos/core/index.html`);
  assert.equal(core.status, 200);
  assert.match(await core.text(), /RB Core — Inside the mini PC/);
  const part = await fetch(`${url}/demos/core/media/rb-core.mp4`, { headers: { Range: 'bytes=0-9' } });
  assert.equal(part.status, 206);
  assert.match(part.headers.get('content-range'), /^bytes 0-9\/\d+$/);
  assert.equal((await part.arrayBuffer()).byteLength, 10);
  const miss = await fetch(`${url}/package.json`, { headers: { Range: 'bytes=999999-' } });
  assert.equal(miss.status, 416);
});
