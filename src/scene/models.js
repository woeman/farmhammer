import { Box3, Group, GLTFLoader, TextureLoader, cloneSkinned } from '../../vendor/three.js';

const NAMES = ['boxer', 'shed', 'skull', 'figures'];
/** Models that only some missions use. They are fetched when one of those begins. */
const EXTRA = { 'the-bell': ['engine'], 'long-barn': ['rebellion'], 'falling-iron': ['rebellion'], 'market-wagon': ['rebellion'], gatehouse: ['rebellion'] };

/** Loads every model once. `onProgress` gets a number from 0 to 1. */
export async function loadModels(onProgress) {
  const loader = new GLTFLoader();
  // Load textures as plain images. The default fetches them again, which strict pages block.
  loader.register((parser) => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return { name: 'plain-images' };
  });
  let done = 0;
  const scenes = {};
  const fetchModel = async (file) => { scenes[file] ??= (await loader.loadAsync(`assets/models/${file}.glb`)).scene; };
  await Promise.all(NAMES.map(async (file) => {
    await fetchModel(file);
    onProgress(++done / NAMES.length);
  }));
  const wear = (node, dress) => {
    if (!node.isMesh) return;
    node.frustumCulled = false;
    node.castShadow = node.receiveShadow = true;
    node.material = dress(node.material);
  };
  /** One of the stand-in figures: { holder, arm }. The arm holds the tool, and may be missing. */
  const getFigure = (name, dress) => {
    const holder = (scenes.figures.getObjectByName(name) ?? scenes.rebellion?.getObjectByName(name)).clone();
    holder.traverse((node) => wear(node, dress));
    return { holder, arm: holder.getObjectByName(`${name}-arm`) };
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
  const loadFor = (mission) => Promise.all((EXTRA[mission] ?? []).map(fetchModel));
  return { getModel, getFigure, loadFor };
}
