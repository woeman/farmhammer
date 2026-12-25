import { Box3, Group, GLTFLoader, TextureLoader, cloneSkinned } from '../../vendor/three.js';

const NAMES = ['boxer', 'shed', 'skull', 'figures', 'rebellion'];

/** Loads every model once. `onProgress` gets a number from 0 to 1. */
export async function loadModels(onProgress) {
  const loader = new GLTFLoader();
  // Load textures as plain images. The default fetches them again, which strict pages block.
  loader.register((parser) => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return { name: 'plain-images' };
  });
  let done = 0;
  const loaded = await Promise.all(NAMES.map(async (file) => {
    const gltf = await loader.loadAsync(`assets/models/${file}.glb`);
    onProgress(++done / NAMES.length);
    return [file, gltf.scene];
  }));
  const scenes = Object.fromEntries(loaded);
  const wear = (node, dress) => {
    if (!node.isMesh) return;
    node.frustumCulled = false;
    node.castShadow = node.receiveShadow = true;
    node.material = dress(node.material);
  };
  /** One of the stand-in figures: { holder, arm }. The arm holds the tool, and may be missing. */
  const getFigure = (name, dress) => {
    const holder = (scenes.figures.getObjectByName(name) ?? scenes.rebellion.getObjectByName(name)).clone();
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
  return { getModel, getFigure };
}
