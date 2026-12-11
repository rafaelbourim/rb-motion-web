import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

export function parseRange(header, length) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || !length || (!match[1] && !match[2])) return false;
  const startValue = match[1] ? Number(match[1]) : null;
  const endValue = match[2] ? Number(match[2]) : null;
  if ([startValue, endValue].some(n => n !== null && !Number.isSafeInteger(n))) return false;
  if (startValue === null) {
    if (!endValue) return false;
    return { start: Math.max(0, length - endValue), end: length - 1 };
  }
  const end = endValue === null ? length - 1 : Math.min(endValue, length - 1);
  return startValue < length && end >= startValue ? { start: startValue, end } : false;
}

export function createDemoServer() {
  return createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      const pathname = decodeURIComponent(url.pathname);
      let path = await realpath(resolve(root, '.' + pathname));
      const withinRoot = relative(root, path);
      if (withinRoot === '..' || withinRoot.startsWith('../')) {
        res.writeHead(404).end();
        return;
      }
      let meta = await stat(path);
      if (meta.isDirectory()) {
        if (!pathname.endsWith('/')) {
          res.writeHead(308, { Location: `${url.pathname}/${url.search}` }).end();
          return;
        }
        path = await realpath(join(path, 'index.html'));
        if (relative(root, path).startsWith('../')) {
          res.writeHead(404).end();
          return;
        }
        meta = await stat(path);
      }
      if (!meta.isFile()) {
        res.writeHead(404).end();
        return;
      }
      const headers = {
        'Content-Type': types[extname(path).toLowerCase()] ?? 'application/octet-stream',
        'Accept-Ranges': 'bytes',
        'X-Content-Type-Options': 'nosniff',
      };
      const requested = parseRange(req.headers.range, meta.size);
      if (requested === false) {
        res.writeHead(416, { ...headers, 'Content-Range': `bytes */${meta.size}` }).end();
        return;
      }
      if (requested) {
        const { start, end } = requested;
        headers['Content-Range'] = `bytes ${start}-${end}/${meta.size}`;
        headers['Content-Length'] = end - start + 1;
      } else {
        headers['Content-Length'] = meta.size;
      }
      res.writeHead(requested ? 206 : 200, headers);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      const stream = createReadStream(path, requested ?? {});
      res.on('close', () => stream.destroy());
      stream.on('error', () => res.destroy());
      stream.pipe(res);
    } catch (error) {
      if (!res.headersSent) res.writeHead(error instanceof URIError ? 400 : 404);
      res.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.argv[2] ?? 8080);
  createDemoServer().listen(port, '127.0.0.1', () => {
    console.log(`RB Motion: http://127.0.0.1:${port}`);
  });
}
