import { BackSide, BoxGeometry, Color, FogExp2, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, SphereGeometry } from '../../vendor/three.js';
import { Bloom, FILMIC, Pass, SRGB, makeTarget } from './passes.js';
import { buildLitScene } from './lit.js';

/** Realistic 3D: wet iron, moonlight and furnace glow. */
export function createIron({ renderer, getModel, getFigure, getPiece, textures }) {
  const built = buildLitScene({ getModel, getFigure, getPiece, textures, settings: { glow: 4.5, moonGlow: 1.3 } });
  const { scene } = built;
  scene.fog = new FogExp2('#1b1d2c', 0.017);
  scene.environment = reflections(renderer);
  scene.environmentIntensity = 0.75;

  const picture = makeTarget({ samples: 4 });
  const bloom = new Bloom(1);
  const finish = new Pass({ map: null, glow: null, time: 0 }, `
    uniform sampler2D map, glow; uniform float time; ${SRGB} ${FILMIC}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main() {
      vec3 c = texture2D(map, vUv).rgb + texture2D(glow, vUv).rgb * 0.55;
      c *= 1.0 - 0.55 * pow(length((vUv - 0.5) * vec2(1.05, 0.95)) * 1.35, 3.0);
      c = toSrgb(filmic(c * 1.25));
      gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - 0.5) * 0.025, 1.0);
    }`);
  return {
    ...built,
    resize(w, h) { picture.setSize(w, h); bloom.resize(w, h); },
    render(camera, time) {
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      const glow = bloom.draw(renderer, picture);
      finish.draw(renderer, null, { map: picture.texture, glow, time: time % 10 });
    },
  };
}

/** A small night sky for the metal to reflect: cold overhead, amber along the horizon. */
function reflections(renderer) {
  const room = new Scene();
  room.add(new Mesh(new SphereGeometry(20, 16, 12), new MeshBasicMaterial({ color: '#10141f', side: BackSide })));
  const panel = (color, strength, size, at) => {
    const mesh = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength) }));
    mesh.position.set(...at);
    room.add(mesh);
  };
  panel('#9db4ff', 5, [9, 0.3, 6], [3, 10, 4]);
  panel('#ff9a45', 7, [8, 4, 0.3], [-4, 3, -12]);
  panel('#ffb066', 3, [0.3, 2, 7], [-12, 1, 2]);
  panel('#7f95d8', 2.5, [0.3, 6, 5], [12, 4, 3]);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  return texture;
}
