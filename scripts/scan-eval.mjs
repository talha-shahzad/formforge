/**
 * Measures photo recognition on a folder of labelled photos, with the app's own scoring code,
 * class file and model, so a change can be judged by numbers before it goes into an APK.
 *
 *   TRANSFORMERS_DIR=<folder where @huggingface/transformers@3.8.1 is installed> \
 *     node scripts/scan-eval.mjs <photos folder>
 *
 * The folder holds one sub-folder per machine id (lat_pulldown, leg_press, ...; the ids are in
 * src/data/machines.ts and machines-extra.ts) with that machine's photos inside. A sub-folder
 * whose name is not a machine id is skipped and named. HF_CACHE can point at a model cache.
 *
 * Each photo is cut to its centred square, as the app does, and goes through the same vision
 * model the phone runs (8-bit). "Exact" means the right station; "group" also accepts a station
 * the app treats as a look-alike of it (src/data/scan-families.ts).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './exercise-db.mjs';

const folder = process.argv[2];
const dir = process.env.TRANSFORMERS_DIR;
if (!folder || !dir) {
  console.error('Usage: TRANSFORMERS_DIR=<folder with @huggingface/transformers> node scripts/scan-eval.mjs <photos folder>');
  process.exit(2);
}

/* The app's own TypeScript, compiled on the fly. */
const projectRequire = createRequire(join(ROOT, 'package.json'));
const ts = projectRequire('typescript');
function load(file) {
  const js = ts.transpileModule(readFileSync(join(ROOT, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, () => ({}));
  return mod.exports;
}
const { classify, groupMatches } = load('src/lib/scan-score.ts');
const { SCAN_CLASSES, SCAN_DIM, SCAN_MODEL } = load('src/data/generated-scan-classes.ts');
const { SCAN_FAMILIES } = load('src/data/scan-families.ts');
const classes = SCAN_CLASSES.map((c) => {
  const buf = Buffer.from(c.b64, 'base64');
  return { id: c.id, isNegative: c.id.startsWith('neg:'), vec: new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + SCAN_DIM * 4)) };
});
const known = new Set(classes.map((c) => c.id));

/* The model runner and the image library it brings with it. */
const toolRequire = createRequire(join(resolve(dir), 'package.json'));
const loaded = await import(pathToFileURL(toolRequire.resolve('@huggingface/transformers')).href);
const { env, AutoProcessor, SiglipVisionModel, RawImage } = loaded.env ? loaded : loaded.default;
const sharp = toolRequire('sharp');
if (process.env.HF_CACHE) env.cacheDir = resolve(process.env.HF_CACHE);
env.allowLocalModels = false;
const processor = await AutoProcessor.from_pretrained(SCAN_MODEL);
const model = await SiglipVisionModel.from_pretrained(SCAN_MODEL, { dtype: 'q8' });

async function embed(file) {
  // The app's prepareForClip: centred square, 320 px, JPEG.
  const jpg = await sharp(file).rotate().resize(320, 320, { fit: 'cover', position: 'centre' }).jpeg({ quality: 80 }).toBuffer();
  const { data, info } = await sharp(jpg).raw().toBuffer({ resolveWithObject: true });
  const { pooler_output } = await model(await processor(new RawImage(new Uint8ClampedArray(data), info.width, info.height, info.channels)));
  const row = pooler_output.tolist()[0];
  let s = 0;
  for (const x of row) s += x * x;
  return row.map((x) => x / Math.sqrt(s));
}

let n = 0, exact1 = 0, exact3 = 0, group1 = 0, group3 = 0;
for (const label of readdirSync(folder).sort()) {
  const sub = join(folder, label);
  if (!statSync(sub).isDirectory()) continue;
  if (!known.has(label)) {
    console.log(`skipped ${label}: not a machine id`);
    continue;
  }
  for (const name of readdirSync(sub).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort()) {
    const { matches, negativeProb } = classify(await embed(join(sub, name)), classes);
    const groups = groupMatches(matches, SCAN_FAMILIES);
    const inGroup = (g) => g.machineId === label || g.alike.includes(label);
    const e1 = matches[0].machineId === label;
    const g1 = inGroup(groups[0]);
    n++;
    if (e1) exact1++;
    if (matches.slice(0, 3).some((m) => m.machineId === label)) exact3++;
    if (g1) group1++;
    if (groups.slice(0, 3).some(inGroup)) group3++;
    const shown = groups.slice(0, 3).map((g) => `${g.machineId} ${Math.round(g.score * 100)}%`).join(', ');
    console.log(`${e1 ? 'right ' : g1 ? 'alike ' : 'WRONG '} ${label}/${name}  ->  ${shown}${negativeProb > 0.45 ? '  (reads as no machine)' : ''}`);
  }
}
const pct = (x) => (n ? Math.round((100 * x) / n) : 0) + '%';
console.log(`\n${n} photos. Exact station: first guess ${pct(exact1)}, in the top three ${pct(exact3)}. Counting look-alikes: first guess ${pct(group1)}, in the top three ${pct(group3)}.`);
