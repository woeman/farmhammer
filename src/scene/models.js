import { Box3, Group, GLTFLoader, TextureLoader, cloneSkinned } from '../../vendor/three.js';

const NAMES = ['boxer', 'engine', 'shed', 'skull'];

/** Loads every model once. `onProgress` gets a number from 0 to 1. */
export async function loadModels(onProgress) {
  const files = NAMES.flatMap((name) => [name, `${name}-panes`]);
  const loader = new GLTFLoader();
  // Load textures as plain images. The default fetches them again, which strict pages block.
  loader.register((parser) => {
    parser.textureLoader = new TextureLoader(parser.options.manager);
    return { name: 'plain-images' };
  });
  let done = 0;
  const loaded = await Promise.all(files.map(async (file) => {
    const gltf = await loader.loadAsync(`assets/models/${file}.glb`);
    onProgress(++done / files.length);
    return [file, gltf.scene];
  }));
  const scenes = Object.fromEntries(loaded);
  /** A fresh copy of a model. Shapes and textures are shared between copies. */
  return (file, dress) => {
    const holder = new Group();
    const copy = cloneSkinned(scenes[file]);
    holder.add(copy);
    holder.updateMatrixWorld(true);
    holder.userData.bounds = new Box3().setFromObject(holder, true);
    copy.traverse((node) => {
      if (!node.isMesh) return;
      node.frustumCulled = false;
      node.castShadow = node.receiveShadow = true;
      node.material = dress(node.material);
    });
    return holder;
  };
}
