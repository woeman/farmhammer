// The parts of three.js 0.188.0 the game uses, bundled into vendor/three.js:
//   npm install --no-save three@0.188.0 esbuild
//   npx esbuild tools/vendor-three.js --bundle --minify --format=esm --legal-comments=eof --outfile=vendor/three.js
export * from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
