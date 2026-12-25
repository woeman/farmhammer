import { facesIn, isNight } from '../battle/night.js';
import { Box3, Group, GLTFLoader, MeshoptDecoder, TextureLoader, cloneSkinned } from '../../vendor/three.js';
import { FIGURE } from './actors.js';
import { thin } from './levels.js';

const NAMES = ['boxer', 'engine', 'shed', 'skull', 'props', 'chapel', 'cast/tallow', 'cast/nettle', 'cast/quill', 'cast/hand', 'cast/gateman', 'cast/foreman'];
/** Models that only some missions use. All of them use the relics and the herd as well. They are fetched when one of those begins. */
const EXTRA = {
  'long-barn': ['livestock', 'cast/gilt', 'cast/straw', 'cast/tallstraw'],
  'falling-iron': ['cast/gilt', 'cast/fowler'],
  'tool-yard': ['cast/gilt', 'cast/fowler'],
  'market-wagon': ['cast/gilt', 'cast/fowler', 'cast/pockets', 'livestock'],
  gatehouse: ['cast/gilt', 'cast/fowler', 'cast/pockets', 'cast/clarion'],
  'threshing-floor': ['cast/gilt', 'cast/fowler', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'engine'],
  'the-bell': ['cast/gilt', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'cast/fowler', 'engine'],
  'stakes-in-the-hill': ['cast/gilt', 'cast/navvy', 'cast/chainman', 'cast/surveyor', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  'chalk-quarry': ['cast/gilt', 'cast/navvy', 'cast/surveyor', 'cast/blaster', 'cast/clerk', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  'timber-road': ['cast/gilt', 'cast/navvy', 'cast/chainman', 'cast/surveyor', 'cast/tractor', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'livestock'],
  'the-cap': ['cast/gilt', 'cast/hasp', 'cast/navvy', 'cast/chainman', 'cast/surveyor', 'cast/blaster', 'cast/tractor', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  'black-smoke': ['cast/navvy', 'cast/chainman', 'cast/clerk', 'cast/tractor', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'cast/gilt', 'mill', 'engine'],
  'company-camp': ['cast/navvy', 'cast/surveyor', 'cast/chainman', 'cast/clerk', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'cast/gilt', 'cast/hasp'],
  'ring-it-yourself': ['cast/hasp', 'cast/navvy', 'cast/surveyor', 'cast/chainman', 'cast/blaster', 'cast/clerk', 'cast/tractor', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'cast/gilt', 'mill', 'engine'],
  'the-bill': ['cast/navvy', 'cast/chainman', 'cast/clerk', 'cast/tractor', 'cast/slate', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'cast/gilt', 'cast/hasp', 'mill', 'house'],
  'the-lamp-round': ['cast/ram', 'cast/crier', 'cast/hasp', 'cast/gilt', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  'the-treadwheel': ['cast/ram', 'cast/trustee', 'cast/hasp', 'cast/gilt', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  'the-count': ['cast/ox', 'cast/crier', 'cast/trustee', 'cast/hasp', 'cast/gilt', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  'the-low-road': ['cast/navvy', 'cast/chainman', 'cast/surveyor', 'cast/clerk', 'cast/tractor', 'cast/hasp', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'engine'],
  'the-amber-wood': ['cast/ram', 'cast/ox', 'cast/crier', 'cast/trustee', 'cast/hasp', 'cast/damson', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  'the-open-gate': ['cast/ram', 'cast/ox', 'cast/crier', 'cast/trustee', 'cast/hasp', 'cast/gilt', 'cast/calf', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  'the-last-furrow': ['cast/ram', 'cast/ox', 'cast/trustee', 'cast/hasp', 'cast/navvy', 'cast/chainman', 'cast/tractor', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'mill', 'engine'],
  'the-farmhouse': ['cast/trustee', 'cast/hasp', 'cast/navvy', 'cast/clerk', 'cast/gilt', 'cast/slate', 'cast/pockets', 'cast/clarion', 'cast/marrow'],
  // The Door comes after the last battle, and only its winners need it.
  'the-door': ['cast/ram', 'cast/crier', 'cast/hasp', 'cast/damson', 'cast/calf', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'crowd'],
  'the-deed': ['cast/gilt', 'cast/fowler', 'cast/pockets', 'cast/clarion', 'cast/marrow', 'cast/thrale', 'house'],
};

/** Every picture a model is painted with. */
function imagesOf(scene) {
  const images = new Set();
  scene.traverse(({ material }) => { for (const value of Object.values(material ?? {})) if (value?.isTexture && value.image) images.add(value.image); });
  return [...images];
}

/** Loads every model once. `onProgress` gets a number from 0 to 1. */
export async function loadModels(onProgress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); // See tools/squeeze-models.mjs.
  // Load textures as plain images. The default fetches them again, which strict pages block.
  loader.register((parser) => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return { name: 'plain-images' };
  });
  let done = 0;
  const scenes = {};
  const fetchModel = async (file) => {
    if (scenes[file]) return;
    const { scene } = await loader.loadAsync(`assets/models/${file}.glb`);
    await Promise.all(imagesOf(scene).map((image) => image.decode?.().catch(() => {}))); // So the first frame has no pictures left to unpack.
    scenes[file] = scene;
  };
  await Promise.all(NAMES.map(async (file) => {
    await fetchModel(file);
    onProgress(++done / NAMES.length);
  }));
  const wear = (node, dress) => {
    if (!node.isMesh) return;
    node.frustumCulled = false;
    node.castShadow = node.receiveShadow = true;
    node.material = dress(node.material);
    thin(node);
  };
  /**
   * Someone from the cast: { holder, bones, tool }. The bones all rest unturned. The tool is what they
   * let go of when they run, and may be missing. tools/build-cast.mjs makes the files.
   */
  const getFigure = (name, dress) => {
    const holder = cloneSkinned(scenes[`cast/${name}`]);
    holder.traverse((node) => wear(node, dress));
    const bones = Object.fromEntries(['hips', 'body', 'head', 'legL', 'legR', 'arm'].map((bone) => [bone, holder.getObjectByName(bone)]));
    return { holder, bones, tool: holder.getObjectByName('tool') };
  };
  /** One piece from a file that holds several, such as a cart from the props. */
  const getPiece = (file, name, dress) => {
    const piece = scenes[file].getObjectByName(name).clone();
    piece.traverse((node) => wear(node, dress));
    return piece;
  };
  /** A fresh copy of a model. Shapes and textures are shared between copies. */
  const getModel = (file, dress) => {
    const holder = new Group();
    const copy = cloneSkinned(scenes[file]);
    holder.add(copy);
    holder.updateMatrixWorld(true);
    holder.userData.bounds = new Box3().setFromObject(holder, true);
    copy.traverse((node) => wear(node, dress));
    return holder;
  };
  /** Fetches the models a mission needs beyond the usual ones. */
  const loadFor = (mission) => Promise.all(['relics', 'herd', ...(isNight(mission) ? facesIn(mission).filter((kind) => kind !== 'boxer').map((kind) => `cast/${FIGURE[kind] ?? kind}`) : EXTRA[mission] ?? [])].map(fetchModel));
  /** Whether a file has been fetched yet. */
  const has = (file) => Boolean(scenes[file]);
  return { getModel, getFigure, getPiece, has, loadFor };
}
