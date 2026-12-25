import { Color, MeshNormalMaterial, Vector2 } from '../../vendor/three.js';
import { FILMIC, Pass, SRGB, makeTarget } from '../render/passes.js';
import { buildLitScene } from './lit.js';

// Our own 24 colours: night, iron, mud, hide, bone and harvestlight.
const PALETTE = [
  '#0b0a14', '#15162a', '#232842', '#37405f', '#566284', '#8592ad', '#b9c3cc',
  '#1d1412', '#33211b', '#4f3425', '#714c30', '#97683d', '#bd8c55', '#dcb988', '#f3e6c4',
  '#5a1a12', '#a02c17', '#e0561b', '#f98d24', '#ffc04a', '#fff0a0',
  '#23301f', '#4b5a38', '#5d5a58',
];

/** Highly pixelated: big square pixels, 24 colours, 8 frames a second. */
export function createPixel({ renderer, getModel, textures }) {
  const built = buildLitScene({
    getModel, textures,
    settings: {
      glow: 2.2, moonGlow: 1.15, markGlow: 0.9, puffs: false, emberSize: 0.22, sky: ['#141a34', '#2a3052', '#4d2838'],
      lights: { moon: 4, moonColor: '#cfd9ff', rim: 2.6, sky: 1.6, warm: 26, ambient: 0.45 },
      adjust: (m, kind) => { m.metalness *= 0.35; m.roughness = Math.max(0.6, m.roughness); if (kind === 'mud') m.color.set('#3c4764'); if (kind === 'stone') m.color.set('#8b9cc9'); return m; },
    },
  });
  const { scene } = built;
  const picture = makeTarget({ nearest: true, depth: true });
  const shape = makeTarget({ hdr: false, nearest: true });
  const normals = new MeshNormalMaterial();
  const hidden = [];
  scene.traverse((o) => { if (o.isPoints || o.userData.sky) hidden.push(o); });

  const finish = new Pass({ map: null, depth: null, shape: null, size: new Vector2(), near: 1, far: 100, palette: PALETTE.map((c) => new Color(c).convertLinearToSRGB()) }, `
    uniform sampler2D map, depth, shape; uniform vec2 size; uniform float near, far; uniform vec3 palette[${PALETTE.length}]; ${SRGB} ${FILMIC}
    float bayer(vec2 p) {
      vec2 a = mod(p, 2.0), b = mod(floor(p / 2.0), 2.0);
      float fine = mod(a.x * 2.0 + a.y * 3.0, 4.0), wide = mod(b.x * 2.0 + b.y * 3.0, 4.0);
      return (fine * 4.0 + wide) / 16.0 - 0.47;
    }
    float away(vec2 uv) { return near * far / (far - texture2D(depth, uv).r * (far - near)); }
    void main() {
      vec2 cell = floor(vUv * size), uv = (cell + 0.5) / size, one = 1.0 / size;
      vec3 c = toSrgb(filmic(texture2D(map, uv).rgb * 1.25));
      float here = away(uv);
      // Behind an edge, a pixel sits further back than the ones around it suggest.
      float back = max(2.0 * here - away(uv + vec2(one.x, 0)) - away(uv - vec2(one.x, 0)), 2.0 * here - away(uv + vec2(0, one.y)) - away(uv - vec2(0, one.y)));
      vec3 n = texture2D(shape, uv).rgb; float crease = 0.0;
      for (int i = 0; i < 4; i++) {
        vec2 o = i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1);
        crease = max(crease, i == 2 || i == 0 ? distance(n, texture2D(shape, uv + o * one).rgb) : 0.0);
      }
      float outline = step(0.45, back) * step(here, 60.0);
      if (crease > 0.42 && here < 60.0) c *= 1.22;
      c += bayer(cell) * 0.075;
      vec3 best = palette[0]; float gap = 99.0;
      for (int i = 0; i < ${PALETTE.length}; i++) {
        vec3 d = (c - palette[i]) * vec3(0.95, 1.25, 0.8);
        float g = dot(d, d) + 0.35 * pow(dot(c - palette[i], vec3(0.3, 0.59, 0.11)), 2.0);
        if (g < gap) { gap = g; best = palette[i]; }
      }
      gl_FragColor = vec4(outline > 0.5 ? palette[0] : best, 1.0);
    }`);

  let rows = 190, cols = 100;
  return {
    ...built,
    update(time) { built.update(Math.floor(time * 8) / 8); },
    resize(w, h) {
      const block = Math.max(2, Math.round(h / 200));
      rows = Math.ceil(h / block); cols = Math.ceil(w / block);
      picture.setSize(cols, rows); shape.setSize(cols, rows);
    },
    render(camera) {
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      hidden.forEach((o) => { o.visible = false; });
      scene.overrideMaterial = normals;
      renderer.setRenderTarget(shape);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      hidden.forEach((o) => { o.visible = true; });
      return (target) => finish.draw(renderer, target, { map: picture.texture, depth: picture.depthTexture, shape: shape.texture, size: new Vector2(cols, rows), near: camera.near, far: camera.far });
    },
  };
}
