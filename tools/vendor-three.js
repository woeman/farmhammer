// The parts of three.js 0.188.0 the game uses, bundled into vendor/three.js:
//   npm install --no-save three@0.188.0 meshoptimizer@1.3.0 esbuild
//   npx esbuild tools/vendor-three.js --bundle --minify --format=esm --legal-comments=eof --outfile=vendor/three.js
export * from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/*! Mesh decoder from meshoptimizer. MIT License, see vendor/LICENSE-meshoptimizer.txt */
// The plain JavaScript decoder: the faster one needs WebAssembly, which strict pages block.
export { MeshoptDecoder } from '../node_modules/meshoptimizer/meshopt_decoder_reference.js';
