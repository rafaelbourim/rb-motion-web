import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const out = new URL('dist/', root);
const read = (relative) => readFile(new URL(relative, root), 'utf8');
const unwrap = (code) => code.replace(/^export\s+/gm, '');
const driver = unwrap(await read('src/scroll-scenes.js'));

const demos = [
  { name: 'core', entry: 'core.js', extra: 'timeline.js', file: 'RB-Motion-RB-Core.html' },
];

const mime = {
  svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm',
  webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png',
};

await mkdir(out, { recursive: true });
for (const { name, entry, extra, file } of demos) {
  const dir = new URL(`demos/${name}/`, root);
  const readDemo = relative => readFile(new URL(relative, dir), 'utf8');
  const [template, code, dependencies] = await Promise.all([
    readDemo('index.html'),
    readDemo(entry),
    extra ? readDemo(extra).then(unwrap) : '',
  ]);

  let html = template;
  const sheets = [...template.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>/g)];
  if (!sheets.length) throw new Error(`Missing style sheet for ${name}`);
  for (const [link, stylesheet] of sheets) {
    const css = await readDemo(stylesheet);
    html = html.replace(link, () => `<style>\n${css}\n</style>`);
  }

  const withoutImports = code.replace(/^import\s+\{[^}]*\}\s+from\s+['"][^'"]+['"];?\s*$/gm, '');
  const combined = `${driver}\n{\n${dependencies}\n${withoutImports}\n}\n`.replace(/<\/script/gi, '<\\/script');
  const entryTag = [entry, `./${entry}`].map(src => `<script type="module" src="${src}"></script>`)
    .find(tag => html.includes(tag));
  if (!entryTag) throw new Error(`Missing module entry point for ${name}`);
  html = html.replace(entryTag, () => `<script type="module">\n${combined}</script>`);

  const references = [...new Set([...html.matchAll(/["'](media\/[-\w.]+)["']/g)].map(m => m[1]))];
  for (const relative of references) {
    const type = mime[relative.split('.').pop()];
    if (!type) throw new Error(`Unknown media type: ${relative}`);
    const data = await readFile(new URL(relative, dir));
    html = html.replaceAll(relative, `data:${type};base64,${data.toString('base64')}`);
  }

  await writeFile(new URL(file, out), html);
}
