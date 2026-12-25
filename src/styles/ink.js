import { Matrix4, MeshNormalMaterial, Vector2, Vector3 } from '../../vendor/three.js';
import { Pass, SRGB, makeTarget } from '../render/passes.js';
import { buildLitScene } from './lit.js';

/** A three-ink woodcut: black, bone and red. The cut lines follow the shapes, so they hold still as the camera turns. */
export function createInk({ renderer, getModel, textures }) {
  const built = buildLitScene({
    getModel, textures,
    settings: {
      glow: 1, moonGlow: 1, markGlow: 1, smoke: false, flatSky: true,
      lights: { moon: 5.2, moonColor: '#ffffff', rim: 3.4, sky: 0.7, warm: 9 },
      // Red carries what glows. Green carries the light. Blue marks the far hills.
      adjust: (m, kind) => {
        m.metalness *= 0.3; m.roughness = 0.9; m.bumpScale = 0; m.normalScale?.setScalar(0.7);
        m.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
            float lit = dot(max(outgoingLight - totalEmissiveRadiance, 0.0), vec3(0.3, 0.59, 0.11));
            outgoingLight = vec3(dot(totalEmissiveRadiance, vec3(0.5, 0.4, 0.1)), ${kind === 'far' ? '0.0, 1.0' : kind === 'mud' ? 'lit * 0.12, 0.0' : 'lit, 0.0'});
            #include <opaque_fragment>`);
        };
        m.customProgramCacheKey = () => `ink-${['far', 'mud'].includes(kind) ? kind : 'plain'}`;
        return m;
      },
    },
  });
  const { scene } = built;
  const picture = makeTarget({ depth: true, samples: 0 });
  const shape = makeTarget({ hdr: false });
  const normals = new MeshNormalMaterial();
  let sky;
  scene.traverse((o) => { if (o.userData.sky) sky = o; });

  const finish = new Pass({
    map: null, depth: null, shape: null, texel: new Vector2(), unproject: new Matrix4(), toWorld: new Matrix4(), eye: new Vector3(), pixelAngle: 0, line: 6,
  }, `
    uniform sampler2D map, depth, shape; uniform vec2 texel; uniform mat4 unproject, toWorld; uniform vec3 eye; uniform float pixelAngle, line; ${SRGB}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
    vec3 place(vec2 uv) { vec4 p = unproject * vec4(vec3(uv, texture2D(depth, uv).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    float gouge(float at, float tone) { float wave = abs(fract(at) - 0.5) * 2.0, soft = fwidth(at) * 1.4; return smoothstep(tone - soft, tone + soft, wave); }
    void main() {
      vec4 c = texture2D(map, vUv);
      vec3 p = place(vUv), n = normalize(mat3(toWorld) * (texture2D(shape, vUv).rgb * 2.0 - 1.0));
      float away = distance(p, eye), pixel = away * pixelAngle;
      bool open = texture2D(depth, vUv).r > 0.99999;

      // Outlines, from jumps in distance and turns in the surface.
      float turn = 0.0; vec3 n0 = texture2D(shape, vUv).rgb;
      vec2 side = vec2(texel.x * line * 0.2, 0.0), up = vec2(0.0, texel.y * line * 0.2);
      float jump = max(2.0 * away - distance(place(vUv + side), eye) - distance(place(vUv - side), eye), 2.0 * away - distance(place(vUv + up), eye) - distance(place(vUv - up), eye));
      for (int i = 0; i < 4; i++) {
        vec2 o = (i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1)) * texel * line * 0.2;
        turn = max(turn, distance(texture2D(shape, vUv + o).rgb, n0));
      }
      float rim = smoothstep(0.35, 0.7, jump), crease = smoothstep(0.28, 0.5, turn);

      // Cut lines: rings round upright shapes, slants across flat ones, always about the same width on screen.
      float along = abs(n.y) > 0.72 ? p.x * 0.5 + p.z * 0.86 : p.y + (p.x + p.z) * 0.22;
      along += (noise(vec2(p.x + p.z, p.y * 2.0) * 2.2) - 0.5) * 0.12;
      float size = log2(pixel * line), level = floor(size), mixer = smoothstep(0.35, 0.65, size - level);
      float tone = clamp(pow(c.g * 1.7, 0.6), 0.0, 1.0);
      tone = smoothstep(0.2, 0.84, tone + (noise(gl_FragCoord.xy * 0.35) - 0.5) * 0.14);
      float wood = mix(gouge(along / exp2(level), 1.0 - tone), gouge(along / exp2(level + 1.0), 1.0 - tone), mixer);
      float light = tone < 0.07 ? 0.0 : tone > 0.93 ? 1.0 : wood;
      light = mix(light, light > 0.5 && tone > 0.35 ? 0.0 : light, crease * 0.85);
      light = mix(light, tone > 0.45 ? 0.0 : 1.0, rim);

      const vec3 black = vec3(0.012, 0.010, 0.011), bone = vec3(0.86, 0.77, 0.59), red = vec3(0.66, 0.035, 0.016);
      vec3 ink = mix(black, bone, light);
      float hot = c.r;
      if (hot > 0.16) ink = red;
      if (c.b > 0.5) ink = mix(black, bone, rim);
      if (open) {
        float ray = gouge((vUv.y + noise(vUv * vec2(4.0, 9.0)) * 0.03) / texel.y / (line * 2.2), 0.9);
        ink = mix(black, bone, ray * step(0.4, noise(vUv * vec2(6.0, 40.0))));
      }
      // Ink never lands evenly, and a little bare wood shows.
      float bare = step(0.9, noise(gl_FragCoord.xy * 0.6) * 0.6 + noise(gl_FragCoord.xy * 0.05) * 0.4);
      ink = mix(ink, bone * 0.75, bare * 0.5 * step(ink.g, 0.05));
      gl_FragColor = vec4(toSrgb(ink), 1.0);
    }`);

  let height = 1;
  return {
    ...built,
    resize(w, h, ratio) { picture.setSize(w, h); shape.setSize(w, h); height = h; finish.uniforms.line.value = 4.4 * ratio; },
    render(camera) {
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      sky.visible = false;
      scene.overrideMaterial = normals;
      renderer.setRenderTarget(shape);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      sky.visible = true;
      const unproject = new Matrix4().multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      return (target) => finish.draw(renderer, target, {
        map: picture.texture, depth: picture.depthTexture, shape: shape.texture, texel: new Vector2(1 / picture.width, 1 / picture.height),
        unproject, toWorld: camera.matrixWorld.clone(), eye: camera.position, pixelAngle: (2 * Math.tan((camera.fov * Math.PI) / 360)) / height,
      });
    },
  };
}
