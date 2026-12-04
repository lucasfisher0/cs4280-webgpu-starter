import {fileURLToPath, URL} from "node:url";
import {defineConfig} from "vite";
import path from 'path';

// A plain multipage site: every activity/assignment gets its own HTML page
// (own <script type="module" src="./main.js">), not a single-page app with
// client-side routing. Vite's dev server serves any of these paths
// directly with no extra config; for `vite build`, every page needs to be
// listed as a build input below, or it won't end up in dist/. Paths are
// relative to src/ (this project's Vite `root`). activities/ and
// assignments/ are currently just placeholder folders (see their
// README.md) — add an entry here (e.g. "activities/week03-transforms/
// index.html") for each one as it gets built.
const pages = [
  "index.html",
  "assignments/a1-image-compression/index.html",
  "assignments/a2-transforms-camera/index.html",
  "assignments/a3-sierpinski-gasket/index.html",
  "assignments/a3-sierpinski-gasket/index.html",
  "assignments/a4-instancing-textures/index.html",
  "assignments/a5-curves-splines/index.html",
  "assignments/a6-raytracer/index.html",
  "assignments/template/index.html",
  "activities/sample-triangle/index.html",
  "activities/pyramid-mvp/index.html",
  "activities/pyramid-shaded/index.html",
  "activities/sphere-shaded/index.html",
  "activities/teapot/index.html",
  "activities/snowmen/index.html",
  "activities/snowmen-shader-pattern/index.html",
  "activities/snowmen-canvas-texture/index.html",
  "activities/globe/index.html",
  "activities/sierpinski/index.html",
  "activities/splines/index.html",
  "activities/game-of-life/index.html",
  "activities/lsystem-trees/index.html",
  "activities/rtracer/index.html",
  "activities/pathtracer/index.html",
  "activities/pathtracer/step1.html",
  "activities/pathtracer/step2.html",
  "activities/pathtracer/step3.html",
  "activities/pathtracer/step4.html",
  "activities/pathtracer/step5.html",
];

// https://vite.dev/config/
export default defineConfig({
  root: "src",
  publicDir: "../public",
  plugins: [],
  define: {
    // __APP_VERSION__: JSON.stringify('1.0.0'),
    __ENABLE_SCENE_EDITOR__: true,
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      // "@" here refers to the root folder
      // "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@": path.resolve(import.meta.dirname, './src'),
    }
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    // minify: 'esbuild',
    sourcemap: true,
    rolldownOptions: {
      input: Object.fromEntries(
        pages.map((page) => [
          page.replace(/\/index\.html$/, "").replace(/\.html$/, ""),
          fileURLToPath(new URL(`./src/${page}`, import.meta.url)),
        ]),
      ),
    }
  }
});
