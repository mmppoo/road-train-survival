// 零依赖单文件打包器 v0.3
//
// 做法：不再把模块拼成一个大函数（拼接会撞上顶层重名、import.meta、模块之间互相引用等问题），
// 而是把每个模块的源码原样装进页面，打开时在浏览器里给每个模块生成一个 blob 地址，
// 再用 importmap 把「@m/模块路径」这种名字指到对应的 blob 上，最后按原样以 ES 模块方式启动 main.js。
// 这样静态 import、动态 import()（包括 stalls/ 下按名字拼路径加载的摊位模块）、模块互相引用都照常工作。
//
// 内联的内容：
//   · 从 src/main.js 出发能走到的全部 JS 模块（含 three.js 及其附加模块、动态加载的模块）；
//   · styles/cockpit.css 与 styles/forge.css；
//   · 代码和样式里写成 ./assets/images/xxx.jpg 的图片（转 base64）。
//   · 车内视角的墙面、地面贴图 assets/textures/interior/*.jpg（约 4.5MB；车内场景缺了它们会打不开）。
// 不内联的内容（体积太大，约 90MB）：assets/models 下的 GLB 精模、assets/textures/props 下的家具贴图。
//   这些都是通过 new URL(相对路径, import.meta.url) 取的；打包时把 import.meta.url 换成「仓库根目录下的原路径」，
//   单文件放在 dist/ 里用本地服务打开时照常加载精模；单独拷走或双击打开时加载失败，
//   加载代码会退回简模：人物、怪物用程序化模型，座驾用原来的简模，车内少了家具（墙、地、灯照常）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const ENTRY = 'src/main.js';
const PREFIX = '@m/';

const toPosix = (p) => p.split(path.sep).join('/');
const stripQuery = (spec) => spec.replace(/[?#].*$/, '');

// 把相对路径说明符解析成仓库内的路径（如 src/ui/icons.js）
function resolveRel(fromRel, spec) {
  const abs = path.resolve(root, path.dirname(fromRel), stripQuery(spec));
  return toPosix(path.relative(root, abs));
}

// 找出一个模块里所有相对路径的依赖，并把说明符改写成 importmap 里的名字
function rewriteModule(rel, code, onDep) {
  let out = code;

  // 1) 静态 import / export ... from '...'，以及 import '...'（只认 ./ 或 ../ 开头的相对路径）
  out = out.replace(/(\bfrom\s*|\bimport\s*)(['"])(\.{1,2}\/[^'"\n]+)\2/g, (m, head, q, spec) => {
    const dep = resolveRel(rel, spec);
    onDep(dep);
    return `${head}${q}${PREFIX}${dep}${q}`;
  });

  // 2) 动态 import('...')
  out = out.replace(/(\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"\n]+)\2/g, (m, head, q, spec) => {
    const dep = resolveRel(rel, spec);
    onDep(dep);
    return `${head}${q}${PREFIX}${dep}${q}`;
  });

  // 3) 动态 import(`./stalls/${kind}.js?v=133`)：按模板的固定前后缀把整个目录下匹配的模块都打进来
  out = out.replace(/(\bimport\s*\(\s*)`(\.{1,2}\/[^`]*)`/g, (m, head, tpl) => {
    const clean = stripQuery(tpl);
    const firstVar = clean.indexOf('${');
    if (firstVar < 0) {
      const dep = resolveRel(rel, clean);
      onDep(dep);
      return `${head}\`${PREFIX}${dep}\``;
    }
    const staticPart = clean.slice(0, firstVar);
    const dirPart = staticPart.slice(0, staticPart.lastIndexOf('/') + 1);
    const namePrefix = staticPart.slice(dirPart.length);
    const suffix = clean.slice(clean.lastIndexOf('}') + 1);
    const dirRel = resolveRel(rel, dirPart + 'x').replace(/x$/, '');
    const dirAbs = path.join(root, dirRel);
    if (fs.existsSync(dirAbs)) {
      for (const f of fs.readdirSync(dirAbs)) {
        if (f.startsWith(namePrefix) && f.endsWith(suffix) && f.endsWith('.js')) onDep(dirRel + f);
      }
    }
    return `${head}\`${PREFIX}${dirRel}${clean.slice(dirPart.length)}\``;
  });

  // 4) 车内墙地贴图：优先取打进单文件的 data 地址，取不到再按原路径加载
  out = out.replace(/`(\.\.\/\.\.\/assets\/textures\/interior\/)\$\{(\w+)\}\.jpg(\?v=\d+)?`/g, (m, dir, v) => {
    interiorTexHooked = true;
    return `((window.__ZC_TEX__ || {})[${v}] || ${m})`;
  });

  // 5) import.meta.url：blob 地址不能当相对路径的基准，换成该模块在仓库里的原位置
  out = out.replace(/\bimport\.meta\.url\b/g, `new URL(${JSON.stringify(rel)}, window.__ZC_ROOT__).href`);
  return out;
}

let interiorTexHooked = false;
const imageCache = new Map();
function inlineImagePaths(str) {
  return str.replace(/\.\/assets\/images\/([a-zA-Z0-9_\-]+\.(?:jpg|jpeg|png|webp))(\?v=\d+)?/g, (match, fname) => {
    if (imageCache.has(fname)) return imageCache.get(fname);
    const abs = path.join(root, 'assets/images', fname);
    if (!fs.existsSync(abs)) return match;
    const ext = path.extname(fname).slice(1).toLowerCase();
    const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const uri = `data:${mime};base64,${fs.readFileSync(abs).toString('base64')}`;
    imageCache.set(fname, uri);
    return uri;
  });
}

// ---------- 从入口出发收集模块 ----------
const modules = new Map(); // 路径 → 改写后的源码
const missing = [];
const queue = [ENTRY];
while (queue.length) {
  const rel = queue.shift();
  if (modules.has(rel)) continue;
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) { missing.push(rel); modules.set(rel, null); continue; }
  const src = fs.readFileSync(abs, 'utf8');
  const deps = [];
  const rewritten = rewriteModule(rel, src, (d) => deps.push(d));
  modules.set(rel, inlineImagePaths(rewritten));
  for (const d of deps) if (!modules.has(d)) queue.push(d);
}
if (missing.length) {
  console.error('以下模块找不到，打包中止：\n  ' + missing.join('\n  '));
  process.exit(1);
}

// ---------- 样式与页面 ----------
const cssFiles = ['styles/cockpit.css', 'styles/forge.css'];
let html = inlineImagePaths(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
for (const f of cssFiles) {
  const css = inlineImagePaths(fs.readFileSync(path.join(root, f), 'utf8'));
  const re = new RegExp(`<link\\s+rel="stylesheet"\\s+href="\\./${f.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?:\\?[^"]*)?"\\s*/?>`);
  if (!re.test(html)) { console.error(`index.html 里没找到 ${f} 的引用，打包中止`); process.exit(1); }
  html = html.replace(re, () => `<style>\n${css}\n</style>`);
}

// 车内墙地贴图
const texDir = path.join(root, 'assets/textures/interior');
const interiorTex = {};
for (const f of fs.readdirSync(texDir)) {
  if (!f.endsWith('.jpg')) continue;
  interiorTex[f.replace(/\.jpg$/, '')] = `data:image/jpeg;base64,${fs.readFileSync(path.join(texDir, f)).toString('base64')}`;
}
if (!interiorTexHooked) console.warn('提醒：没在 interiorScene3d.js 里找到车内贴图路径的写法，车内贴图仍按原路径加载（单文件单独打开时车内视角可能打不开）');

// 模块源码用 JSON 装进普通脚本；把 </ 转义，避免源码里的 </script> 提前结束标签
const payload = JSON.stringify(Object.fromEntries(modules)).replace(/<\//g, '<\\/').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const boot = `<script>
(function () {
  "use strict";
  // 仓库根目录：单文件放在 dist/ 下，根目录就是上一级（精模、贴图从这里按原路径找）
  window.__ZC_ROOT__ = new URL('../', document.baseURI).href;
  window.__ZC_TEX__ = ${JSON.stringify(interiorTex)};
  var SRC = ${payload};
  var map = {};
  Object.keys(SRC).forEach(function (k) {
    map[${JSON.stringify(PREFIX)} + k] = URL.createObjectURL(new Blob([SRC[k]], { type: 'text/javascript' }));
  });
  var im = document.createElement('script');
  im.type = 'importmap';
  im.textContent = JSON.stringify({ imports: map });
  document.head.appendChild(im);
  var entry = document.createElement('script');
  entry.type = 'module';
  entry.textContent = 'import ' + JSON.stringify(${JSON.stringify(PREFIX + ENTRY)}) + ';';
  document.body.appendChild(entry);
})();
</script>`;

const scriptRe = /<script\s+type="module"\s+src="\.\/src\/main\.js(?:\?[^"]*)?"><\/script>/;
if (!scriptRe.test(html)) { console.error('index.html 里没找到 main.js 的入口脚本，打包中止'); process.exit(1); }
const singleHtml = html.replace(scriptRe, () => boot);

const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });
const outPath = path.join(distDir, '这车我改定了_MVP试玩版.html');
fs.writeFileSync(outPath, singleHtml, 'utf8');

const kb = (n) => (n / 1024).toFixed(0);
console.log(`单文件已生成：${outPath}`);
console.log(`  体积 ${(singleHtml.length / 1024 / 1024).toFixed(2)} MB · 模块 ${modules.size} 个 · 内联图片 ${imageCache.size} 张 · 车内贴图 ${Object.keys(interiorTex).length} 张${interiorTexHooked ? '' : '（未接上）'}`);
for (const [rel, code] of modules) console.log(`  ${rel.padEnd(52)} ${kb(code.length).padStart(5)} KB`);
