// Shared pieces for drawing a scene off-screen and then treating the picture.
import {
  DepthTexture, HalfFloatType, LinearFilter, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderTarget,
} from '../../vendor/three.js';

const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new Mesh(new PlaneGeometry(2, 2));
quad.frustumCulled = false;

export class Pass {
  constructor(uniforms, fragmentShader) {
    this.uniforms = Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }]));
    this.material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv;\n${fragmentShader}`,
      depthTest: false,
      depthWrite: false,
    });
  }

  /** Draws to `target`, or to the current part of the page when there is none. */
  draw(renderer, target, values = {}) {
    for (const [k, value] of Object.entries(values)) this.uniforms[k].value = value;
    quad.material = this.material;
    renderer.setRenderTarget(target);
    renderer.render(quad, flat);
  }
}

export function makeTarget({ hdr = true, samples = 0, depth = false, nearest = false } = {}) {
  const filter = nearest ? NearestFilter : LinearFilter;
  const target = new WebGLRenderTarget(4, 4, { samples, minFilter: filter, magFilter: filter, depthBuffer: true, ...(hdr && { type: HalfFloatType }) });
  if (depth) target.depthTexture = new DepthTexture(4, 4, UnsignedIntType);
  return target;
}

/** Soft light spill around bright areas, built at half size and smaller. */
export class Bloom {
  constructor(threshold) {
    this.levels = [1, 2, 3, 4].map(() => makeTarget());
    this.bright = new Pass({ map: null, texel: new Vector2(), threshold }, `
      uniform sampler2D map; uniform vec2 texel; uniform float threshold;
      void main() {
        vec3 c = vec3(0.0);
        for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) c += min(texture2D(map, vUv + (vec2(x, y) * 2.0 - 1.0) * texel).rgb, vec3(12.0));
        c *= 0.25;
        float peak = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c * max(0.0, peak - threshold) / max(peak, 1e-4), 1.0);
      }`);
    this.blur = new Pass({ map: null, texel: new Vector2() }, `
      uniform sampler2D map; uniform vec2 texel;
      void main() {
        vec3 c = texture2D(map, vUv).rgb * 4.0;
        for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; c += texture2D(map, vUv + vec2(cos(a), sin(a)) * texel * 1.7).rgb; }
        gl_FragColor = vec4(c / 12.0, 1.0);
      }`);
    this.join = new Pass({ a: null, b: null, c: null, d: null }, `
      uniform sampler2D a, b, c, d;
      void main() { gl_FragColor = vec4(texture2D(a, vUv).rgb * 0.35 + texture2D(b, vUv).rgb * 0.5 + texture2D(c, vUv).rgb * 0.7 + texture2D(d, vUv).rgb * 0.8, 1.0); }`);
    this.output = makeTarget();
  }

  resize(w, h) {
    this.levels.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    this.output.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
  }

  draw(renderer, source) {
    const texel = (t) => new Vector2(1 / t.width, 1 / t.height);
    this.bright.draw(renderer, this.levels[0], { map: source.texture, texel: texel(source) });
    for (let i = 1; i < 4; i++) this.blur.draw(renderer, this.levels[i], { map: this.levels[i - 1].texture, texel: texel(this.levels[i - 1]) });
    const [a, b, c, d] = this.levels.map((t) => t.texture);
    this.join.draw(renderer, this.output, { a, b, c, d });
    return this.output.texture;
  }
}

export const SRGB = 'vec3 toSrgb(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }';

export const FILMIC = `vec3 filmic(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }`;
