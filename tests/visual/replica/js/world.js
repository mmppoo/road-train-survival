// 复刻第一段原片（红披风骑车奔向白城）的场景布局。
// 坐标：骑手沿 -z 方向前进；右手边（+x）是一道顺坡而上的城墙，城墙后面是几百米高的靛蓝崖壁；
// 正前方很远处是白城，贴着崖脚铺开。太阳在右后方偏高，所以城墙朝路的一面、崖壁都在阴影里，影子拖向左边。

export const WALL_X = 46;          // 城墙中线
export const WALL_H = 13;          // 城墙高（垛口另算）
export const CLIFF_X = 92;         // 崖脚
export const CASTLE_Z = -500;     // 白城主堡
export const CASTLE_X = -150;
export const SUN_DIR = [0.62, 0.68, -0.4];   // 右前方：城墙、塔、骑手的影子都朝镜头左下方拖（照原片的影子方向定）   // 指向太阳

// ---------- 噪声（JS 与 GLSL 完全一致，地面、草、城墙底座共用） ----------
export function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, o = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < o; i++) { s += a * vnoise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.3; a *= 0.5; }
  return s / n;
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 地面高度：左边是缓缓起伏的草甸，往右越来越陡地抬向城墙；城墙后面继续往崖脚爬
export function heightAt(x, z) {
  const meadow = (vnoise(x * 0.012, z * 0.012) * 0.62 + vnoise(x * 0.0244 + 17, z * 0.0244 + 17) * 0.38 - 0.5) * 5.0 + (vnoise(x * 0.06, z * 0.06) - 0.5) * 0.8;
  const rise = Math.pow(smooth(8, WALL_X - 2, x), 1.6) * 7.0;
  const behind = Math.max(0, x - WALL_X) * 0.55 + Math.pow(smooth(WALL_X, CLIFF_X, x), 2.0) * 18.0;
  // 远处（城下）地势慢慢抬起成白城的台地
  const mound = 0;
  return meadow * (1 - 0.6 * smooth(10, WALL_X, x)) + rise + behind + Math.min(mound, 40);
}

export const GLSL_NOISE = /* glsl */`
float hash2(vec2 p) { return fract(sin(p.x * 127.1 + p.y * 311.7) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash2(i), b = hash2(i + vec2(1, 0)), c = hash2(i + vec2(0, 1)), d = hash2(i + vec2(1, 1));
  return a + (b - a) * f.x + (c - a) * f.y + (a - b - c + d) * f.x * f.y;
}
float fbm4(vec2 p) {
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); n += a; p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; }
  return s / n;
}
float fbm6(vec2 p) {
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 6; i++) { s += a * vnoise(p); n += a; p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; }
  return s / n;
}
float smoothR(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float heightAt(vec2 p) {
  float x = p.x, z = p.y;
  float meadow = (vnoise(vec2(x, z) * 0.012) * 0.62 + vnoise(vec2(x, z) * 0.0244 + 17.0) * 0.38 - 0.5) * 5.0 + (vnoise(vec2(x, z) * 0.06) - 0.5) * 0.8;
  float rise = pow(smoothR(8.0, ${(WALL_X - 2).toFixed(1)}, x), 1.6) * 7.0;
  float behind = max(0.0, x - ${WALL_X.toFixed(1)}) * 0.55 + pow(smoothR(${WALL_X.toFixed(1)}, ${CLIFF_X.toFixed(1)}, x), 2.0) * 18.0;
  float mound = 0.0;
  return meadow * (1.0 - 0.6 * smoothR(10.0, ${WALL_X.toFixed(1)}, x)) + rise + behind + min(mound, 40.0);
}
// 草叶用的便宜版本（每根草的每个顶点都要算，省掉多层噪声）
float heightAtFast(vec2 p) {
  float x = p.x, z = p.y;
  float meadow = (vnoise(vec2(x, z) * 0.012) * 0.62 + vnoise(vec2(x, z) * 0.0244 + 17.0) * 0.38 - 0.5) * 5.0 + (vnoise(vec2(x, z) * 0.06) - 0.5) * 0.8;
  float rise = pow(smoothR(8.0, ${(WALL_X - 2).toFixed(1)}, x), 1.6) * 7.0;
  return meadow * (1.0 - 0.6 * smoothR(10.0, ${WALL_X.toFixed(1)}, x)) + rise;
}
vec3 meadowColorFast(vec2 p) {
  float big = vnoise(p * 0.018) * 0.65 + vnoise(p * 0.037 + 5.0) * 0.35;
  float mid = vnoise(p * 0.07 + 13.0);
  vec3 c = mix(vec3(0.22, 0.50, 0.05), vec3(0.45, 0.72, 0.09), smoothstep(0.28, 0.62, big));
  c = mix(c, vec3(0.72, 0.86, 0.18), smoothstep(0.5, 0.78, mid) * 0.75);
  return c * (0.88 + 0.24 * vnoise(p * 0.45));
}
// 草地的颜色斑块：大片黄绿 / 翠绿交替，中间夹着成簇的亮色
vec3 meadowColor(vec2 p) {
  float big = fbm4(p * 0.018);
  float mid = fbm4(p * 0.07 + 13.0);
  float fine = vnoise(p * 0.45);
  vec3 deep = vec3(0.22, 0.50, 0.05);
  vec3 lush = vec3(0.45, 0.72, 0.09);
  vec3 lime = vec3(0.72, 0.86, 0.18);
  vec3 c = mix(deep, lush, smoothstep(0.28, 0.62, big));
  c = mix(c, lime, smoothstep(0.5, 0.78, mid) * 0.75);
  return c * (0.88 + 0.24 * fine);
}
`;
