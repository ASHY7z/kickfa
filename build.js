// Builds a self-contained index.html from template.html.
// Reuses the logo, favicon, links (CFG) and texts (T) from the original "index (9).html",
// inlines the fonts in assets/fonts (base64 woff2). The promo figure is a live HTML demo, no image.  Run:  node build.js
const fs = require('fs'), path = require('path');
const dir = __dirname;
const src = fs.readFileSync(path.join(dir, '..', 'index (9).html'), 'utf8');

const fav = src.match(/<link rel="icon" href="([^"]+)"/)[1];
const mark = src.match(/--mark:\s*(url\([^)]*\))/)[1];
const js = src.slice(src.lastIndexOf('<script>') + 8);
const CFG = Function('return ' + js.match(/const CFG\s*=\s*(\{[\s\S]*?\n\});?/)[1])();
const T = Function('return ' + js.match(/const T\s*=\s*(\{[\s\S]*?\n\});?/)[1])();
const ADD = require('./strings.js');
for (const l of ['en', 'fa']) T[l] = { ...T[l], ...ADD[l] };

// ---- fonts ----
const fdir = path.join(dir, 'assets', 'fonts');
const faces = JSON.parse(fs.readFileSync(path.join(fdir, 'faces.json'), 'utf8'));
const fontCss = faces.map(f => {
  const buf = fs.readFileSync(path.join(fdir, f.fn));
  if (buf.slice(0, 4).toString() !== 'wOF2') throw new Error('bad font ' + f.fn);
  return `@font-face{font-family:'${f.fam}';font-style:normal;font-weight:${f.wt};font-display:swap;` +
    `src:url(data:font/woff2;base64,${buf.toString('base64')}) format('woff2');unicode-range:${f.ur}}`;
}).join('\n');


// ---- version (read as JSON from the extension manifest, never executed) ----
let ver = '1.3.11';
try {
  const v = JSON.parse(fs.readFileSync(path.join(dir, '..', 'KickFa-7tv-fix2', 'manifest.json'), 'utf8')).version;
  if (/^\d+(\.\d+){1,3}$/.test(v)) ver = v;
} catch (e) { /* keep fallback */ }

let out = fs.readFileSync(path.join(dir, 'template.html'), 'utf8')
  .replace('/*__FONTS__*/', () => fontCss)
  .replace(/__VER__/g, () => ver)
  .replace('__FAV__', () => fav)
  .replace('__MARK__', () => mark)
  .replace('__CFG__', () => JSON.stringify(CFG, null, 2))
  .replace('__T__', () => JSON.stringify(T, null, 1));

// ---- guards: no runtime network references ----
const bad = out.match(/<link[^>]+href="https?:|src="https?:|url\(\s*['"]?https?:|@import/g);
if (bad) throw new Error('external resource found: ' + bad.slice(0, 3).join(' | '));
const left = out.match(/__[A-Z]+__/g);
if (left) throw new Error('unreplaced placeholder: ' + left.join(','));

fs.writeFileSync(path.join(dir, 'index.html'), out);
console.log('index.html written:', Math.round(out.length / 1024), 'KB; fonts', faces.length,
  '; keys en=', Object.keys(T.en).length, 'fa=', Object.keys(T.fa).length);
