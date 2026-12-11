// 零依赖单文件打包器 v0.2：内联全部模块、CSS 以及 assets/images/*.jpg（base64），真正做到单文件双击即玩
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const moduleOrder = [
  'src/data/catalog.js',
  'src/data/worldContent.js',
  'src/data/dungeons_s1.js',
  'src/data/dungeons_s2.js',
  'src/data/dungeons_s3.js',
  'src/data/dungeons_s4.js',
  'src/data/dungeons_s5.js',
  'src/data/dungeons_s6.js',
  'src/data/dungeons55.js',
  'src/data/stories100.js',
  'src/data/events.js',
  'src/data/storyArcs.js',
  'src/platform/platformBridge.js',
  'src/engine/worldSocialEngine.js',
  'src/engine/gameEngine.js',
  'src/ui/icons.js',
  'src/ui/sfx.js',
  'src/ui/vehicleCanvas.js',
  'src/main.js',
];

function stripModuleSyntax(code) {
  let out = code.replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
  out = out.replace(/^\s*export\s+(?=(const|let|var|function|class)\b)/gm, '');
  return out;
}

function inlineImagePaths(str) {
  return str.replace(/\.\/assets\/images\/([a-zA-Z0-9_\-]+\.(?:jpg|jpeg|png|webp))/g, (match, fname) => {
    const abs = path.join(root, 'assets/images', fname);
    if (!fs.existsSync(abs)) return match;
    const ext = path.extname(fname).slice(1).toLowerCase();
    const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const b64 = fs.readFileSync(abs).toString('base64');
    return `data:${mime};base64,${b64}`;
  });
}

const css = inlineImagePaths(fs.readFileSync(path.join(root, 'styles/cockpit.css'), 'utf8'));
const html = inlineImagePaths(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));

const bundledJs = inlineImagePaths([
  '(function () {',
  '"use strict";',
  ...moduleOrder.map((rel) => {
    const raw = fs.readFileSync(path.join(root, rel), 'utf8');
    return `\n/* === ${rel} === */\n` + stripModuleSyntax(raw);
  }),
  '})();',
].join('\n'));

let singleHtml = html.replace(
  /<link\s+rel="stylesheet"\s+href="\.\/styles\/cockpit\.css(?:\?[^"]*)?"\s*\/?>/,
  `<style>\n${css}\n</style>`
);

singleHtml = singleHtml.replace(
  /<script\s+type="module"\s+src="\.\/src\/main\.js(?:\?[^"]*)?"><\/script>/,
  `<script>\n${bundledJs}\n</script>`
);

const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });
const outPath = path.join(distDir, '这车我改定了_MVP试玩版.html');
fs.writeFileSync(outPath, singleHtml, 'utf8');

console.log(`Built single-file demo with inline art: ${outPath} (${(singleHtml.length / 1024 / 1024).toFixed(2)} MB)`);
