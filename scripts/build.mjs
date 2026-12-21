import { readFile, writeFile, mkdir, rm, copyFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join, parse } from 'node:path';
import { transform } from 'esbuild';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
await rm('dist', { recursive: true, force: true });
await mkdir('dist/assets', { recursive: true });
await mkdir('.build-cache', { recursive: true });
execFileSync(process.execPath, [require.resolve('tailwindcss/lib/cli.js'),
  '-i', 'css/tailwind.css', '-o', 'css/tailwind-compiled.css', '--minify'], { stdio: 'inherit' });
await copyFile(require.resolve('canvas-confetti/dist/confetti.browser.js'), 'js/confetti.js');

const publish = async (name, contents, extension) => {
  const buffer = Buffer.from(contents);
  const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 12);
  const target = `assets/${name}.${hash}.${extension}`;
  await writeFile(join('dist', target), buffer);
  return target;
};

let html = await readFile('index.html', 'utf8');
const css = (await readFile('css/tailwind-compiled.css', 'utf8')) + '\n' + (await readFile('css/style.css', 'utf8'));
const compiledCss = await transform(css, { loader: 'css', minify: true, target: 'safari15' });
const cssPath = await publish('site', compiledCss.code, 'css');
html = html.replace('css/tailwind-compiled.css', cssPath).replace(/\s*<link rel="stylesheet" href="css\/style.css">/, '');

// Reuse a compact, fast-start AAC file; keep the original MP3 as a fallback.
let aac = 'music.m4a';
try {
  const target = '.build-cache/music-optimized.m4a';
  const source = await stat(aac);
  const cached = await stat(target).catch(() => null);
  if (!cached || cached.mtimeMs < source.mtimeMs) execFileSync('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error', '-threads', '1', '-filter_threads', '1',
    '-i', aac, '-vn', '-c:a', 'aac', '-b:a', '80k', '-threads', '1', '-movflags', '+faststart', target,
  ], { stdio: 'pipe' });
  aac = target;
} catch { console.log('ffmpeg unavailable; using the original AAC file.'); }
const musicPaths = {
  'music.m4a': await publish('music', await readFile(aac), 'm4a'),
  'music.mp3': await publish('music', await readFile('music.mp3'), 'mp3'),
};
for (const name of ['petals', 'music', 'app', 'confetti']) {
  let source = await readFile(`js/${name}.js`, 'utf8');
  if (name === 'music') for (const [before, after] of Object.entries(musicPaths)) source = source.replaceAll(`'${before}'`, `'${after}'`);
  const { code } = await transform(source, { minify: true, target: 'safari15', legalComments: 'eof' });
  const target = await publish(name, code, 'js');
  html = html.replace(`js/${name}.js`, target);
}
const imageReferences = html.matchAll(/\b(?:src|href|content)="(assets\/[\w-]+\.(?:png|jpe?g|webp|svg))"/g);
const imagePaths = new Set(Array.from(imageReferences, match => match[1]));
for (const source of imagePaths) {
  const { name, ext } = parse(source);
  const target = await publish(name, await readFile(source), ext.slice(1));
  html = html.replaceAll(source, target);
}

await writeFile('dist/index.html', html);
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\nDisallow: /api/\n');
console.log(`Build ready: CSS ${Buffer.byteLength(compiledCss.code)} bytes, AAC ${(await stat(aac)).size} bytes.`);
