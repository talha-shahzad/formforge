/**
 * Renders the app's 3D view to a PNG on this PC, with the same scene code the phone runs.
 * Far quicker than an emulator for checking a pose, a handle or a muscle area.
 *
 *   node scripts/preview-3d.mjs --motion horizontal_pull --t 0,0.45 --az 80,200 --out row.png
 *   node scripts/preview-3d.mjs --bind --muscles chest:2,front_delts:1 --az 0,90,180 --out chest.png
 *
 *   --motion   id from src/data/motions.ts
 *   --t        progress through the rep, 0 to 1. A list gives one row per value.
 *   --az       camera angle in degrees, 0 = facing the figure. A list gives one column per value.
 *              Left out, the movement's own starting view is used.
 *   --pitch --dist --targetY   camera height angle, distance and aim height
 *   --grip --handle --width --stance --single   the variation, as in src/data/variation-types.ts
 *   --muscles  id:2 for a main muscle, id:1 for an assisting one
 *   --bind     the bare figure in the pose it is stored in, without a machine
 *   --size     pixels per picture (default 480)
 *   --out      PNG to write (default preview.png in the current folder)
 *
 * Needs Chrome or Edge installed. Nothing is installed or downloaded.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ts = createRequire(import.meta.url)(path.join(ROOT, 'node_modules', 'typescript'));

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const key = process.argv[i].replace(/^--/, '');
  const next = process.argv[i + 1];
  if (next == null || next.startsWith('--')) args[key] = true;
  else args[key] = process.argv[++i];
}
const list = (v, fallback) => (v == null || v === true ? fallback : String(v).split(',').map(Number));
const config = {
  motion: args.motion ?? 'horizontal_pull',
  bind: !!args.bind,
  ts: list(args.t, [0]),
  azs: list(args.az, null),
  pitch: args.pitch != null ? +args.pitch : null,
  dist: args.dist != null ? +args.dist : null,
  targetY: args.targetY != null ? +args.targetY : null,
  rig: {
    ...(args.grip ? { grip: args.grip } : {}),
    ...(args.handle ? { handle: args.handle } : {}),
    ...(args.width ? { width: args.width } : {}),
    ...(args.stance ? { stance: args.stance } : {}),
    ...(args.single ? { unilateral: true } : {}),
  },
  muscles: Object.fromEntries(
    String(args.muscles === true || args.muscles == null ? '' : args.muscles)
      .split(',')
      .filter(Boolean)
      .map((m) => [m.split(':')[0], +(m.split(':')[1] ?? 2)])
  ),
  size: +(args.size ?? 480),
};
const out = path.resolve(String(args.out ?? 'preview.png'));

/* ---------- the app's TypeScript, as modules a browser can load ---------- */
const SRC = path.join(ROOT, 'src');
const compiled = new Map(); // url path -> JavaScript
function resolveSource(from, spec) {
  const base = spec.startsWith('@/') ? path.join(SRC, spec.slice(2)) : path.resolve(path.dirname(from), spec);
  for (const ext of ['.ts', '.tsx']) if (fs.existsSync(base + ext)) return base + ext;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
const urlOf = (file) => '/' + path.relative(ROOT, file).replace(/\\/g, '/').replace(/\.tsx?$/, '.js');
function compile(file) {
  const url = urlOf(file);
  if (compiled.has(url)) return url;
  compiled.set(url, '');
  let js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  js = js.replace(/(from\s+|import\s+)(['"])([^'"]+)\2/g, (whole, lead, quote, spec) => {
    if (!spec.startsWith('.') && !spec.startsWith('@/')) return whole; // three: left to the import map
    return `${lead}${quote}${compile(resolveSource(file, spec))}${quote}`;
  });
  compiled.set(url, js);
  return url;
}
const stageUrl = compile(path.join(SRC, 'components/form3d/Stage.ts'));
const mannequinUrl = compile(path.join(SRC, 'components/form3d/Mannequin.ts'));
const motionsUrl = compile(path.join(SRC, 'data/motions.ts'));
const themeUrl = compile(path.join(SRC, 'theme.ts'));

const cols = config.azs?.length ?? 1;
const rows = config.bind ? 1 : config.ts.length;
const page = `<!doctype html>
<meta charset="utf-8">
<style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block}pre{color:#f66;font:14px monospace;white-space:pre-wrap;margin:8px}</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/examples/jsm/":"/node_modules/three/examples/jsm/"}}</script>
<canvas id="c" width="${cols * config.size}" height="${rows * config.size}"></canvas>
<script>
  const report = (m) => { fetch('/log?m=' + encodeURIComponent(m)); document.body.insertAdjacentHTML('beforeend', '<pre>' + m + '</pre>'); };
  addEventListener('error', (e) => report(e.message + ' @ ' + e.filename + ':' + e.lineno));
  addEventListener('unhandledrejection', (e) => report(String(e.reason && e.reason.stack || e.reason)));
</script>
<script type="module">
  import * as THREE from 'three';
  import { createStage } from '${stageUrl}';
  import { createMannequin } from '${mannequinUrl}';
  import { MOTIONS } from '${motionsUrl}';
  import { colors } from '${themeUrl}';
  const cfg = ${JSON.stringify(config)};
  const size = cfg.size;
  const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
  // The same output settings react-three-fiber gives the app.
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(colors.stage);
  renderer.setScissorTest(true);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  const scene = new THREE.Scene();
  const motion = MOTIONS[cfg.motion];
  if (!motion) throw new Error('no such motion: ' + cfg.motion);

  let setTime = () => {};
  let setCamera = () => {};
  let view = { az: -motion.cameraYaw, pitch: motion.view?.pitch ?? 10, dist: motion.view?.dist ?? 4, targetY: motion.view?.targetY ?? 0.95 };
  if (cfg.bind) {
    const stage = createStage(MOTIONS.none, {});
    // Keep the lights and floor, drop the posed figure and machine, and stand a bare figure in their place.
    stage.object.children.filter((o) => o.isGroup && !o.children.some((c) => c.isLight)).forEach((o) => stage.object.remove(o));
    const figure = createMannequin({ body: colors.mannequin, shorts: colors.mannequinShorts, primary: colors.muscleMain, secondary: colors.muscleAssist });
    figure.setActivation(cfg.muscles, true);
    stage.object.add(figure.object);
    scene.add(stage.object);
    setCamera = (az) => stage.setCamera(az);
    view = { az: 0, pitch: 4, dist: 4.4, targetY: 0.95 };
  } else {
    const stage = createStage(motion, cfg.rig);
    stage.setMuscles(cfg.muscles, true);
    scene.add(stage.object);
    setTime = (t) => stage.setTime(t);
    setCamera = (az) => stage.setCamera(az);
  }
  if (cfg.pitch != null) view.pitch = cfg.pitch;
  if (cfg.dist != null) view.dist = cfg.dist;
  if (cfg.targetY != null) view.targetY = cfg.targetY;

  const rad = Math.PI / 180;
  const azs = cfg.azs ?? [view.az];
  const times = cfg.bind ? [0] : cfg.ts;
  times.forEach((t, row) => {
    setTime(t);
    azs.forEach((az, col) => {
      const flat = Math.cos(view.pitch * rad) * view.dist;
      camera.position.set(Math.sin(az * rad) * flat, view.targetY + Math.sin(view.pitch * rad) * view.dist, Math.cos(az * rad) * flat);
      camera.lookAt(0, view.targetY, 0);
      setCamera(az * rad);
      const y = (times.length - 1 - row) * size;
      renderer.setViewport(col * size, y, size, size);
      renderer.setScissor(col * size, y, size, size);
      renderer.render(scene, camera);
    });
  });
  fetch('/log?m=rendered');
</script>`;

/* ---------- serve it and take the picture ---------- */
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
let rendered = false;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/log') {
    const m = url.searchParams.get('m');
    if (m === 'rendered') rendered = true;
    else console.error('[page] ' + m);
    return res.end();
  }
  if (url.pathname === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(page);
  if (compiled.has(url.pathname)) return res.writeHead(200, { 'content-type': 'text/javascript' }).end(compiled.get(url.pathname));
  if (url.pathname.startsWith('/node_modules/three/')) {
    const file = path.join(ROOT, url.pathname);
    if (fs.existsSync(file)) return res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
  }
  res.writeHead(404).end();
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;

const browsers = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const browser = browsers.find((b) => fs.existsSync(b));
if (!browser) {
  console.error('Chrome or Edge is needed to draw the preview, and neither was found.');
  process.exit(1);
}
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'formforge-preview-'));
fs.rmSync(out, { force: true });
const child = spawn(
  browser,
  [
    '--headless=new',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--hide-scrollbars',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    `--window-size=${cols * config.size},${rows * config.size}`,
    '--virtual-time-budget=3000',
    `--screenshot=${out}`,
    `http://127.0.0.1:${port}/`,
  ],
  { stdio: 'ignore' }
);
const code = await new Promise((ok) => child.on('exit', ok));
server.close();
try {
  fs.rmSync(profile, { recursive: true, force: true });
} catch {
  // The browser can still hold its profile for a moment; the temp folder is cleaned up by the system.
}
if (!fs.existsSync(out)) {
  console.error(`The browser exited with code ${code} without writing a picture.`);
  process.exit(1);
}
console.log(`${rendered ? 'wrote' : 'wrote (the page did not report a finished render; look for an error in the picture)'} ${out}`);
