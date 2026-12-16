/**
 * Builds what photo recognition compares a photo against: one text embedding per machine, plus a
 * few "not a machine" classes. Writes src/data/generated-scan-classes.ts.
 *
 * The phone only runs the vision half of the model. The text half runs here, once, at full
 * precision, so the app downloads less and has nothing to compute before the first scan.
 *
 *   TRANSFORMERS_DIR=<folder where @huggingface/transformers@3.8.1 is installed> \
 *     node scripts/build-scan-classes.mjs [--dump prompts.json]
 *
 * Run it again after changing a machine's name, aliases or `prompts`, or after adding a machine.
 * HF_CACHE can point at an existing model cache; the text model is about 440 MB.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './exercise-db.mjs';

export const SCAN_MODEL = 'Xenova/siglip-base-patch16-224';

const read = (f) => readFileSync(join(ROOT, 'src', 'data', f), 'utf8');

/** Every string literal in a piece of TypeScript, unescaped. */
function strings(src) {
  const out = [];
  for (const m of src.matchAll(/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"/g)) out.push((m[1] ?? m[2]).replace(/\\(.)/g, '$1'));
  return out;
}

/** id, name, aliases and prompts of every station, read from the two data files as text. */
function loadStations() {
  const out = [];
  const original = read('machines.ts');
  for (const block of original.split(/\n  \{\n(?=    id: ')/).slice(1)) {
    const id = block.match(/^    id: '(\w+)'/)?.[1];
    const name = block.match(/\n    name: '((?:\\.|[^'\\])*)'/)?.[1];
    const aliases = block.match(/\n    aliases: \[(.*)\],/)?.[1];
    const prompts = block.match(/\n    prompts: p\(([\s\S]*?)\),\n    motion/)?.[1];
    if (!id || !name || aliases == null || prompts == null) throw new Error(`machines.ts: could not read ${id ?? 'an entry'}`);
    out.push({ id, name, aliases: strings(aliases), prompts: strings(prompts) });
  }
  const extra = read('machines-extra.ts');
  for (const block of extra.split(/\n  \{\n(?=    id: ')/).slice(1)) {
    const head = block.match(/^    id: '(\w+)', name: '((?:\\.|[^'\\])*)', aliases: \[(.*?)\], category:/);
    const prompts = block.match(/\n    prompts: \[(.*)\],\n/);
    if (!head || !prompts) throw new Error(`machines-extra.ts: could not read ${block.slice(0, 40)}`);
    out.push({ id: head[1], name: head[2].replace(/\\(.)/g, '$1'), aliases: strings(head[3]), prompts: strings(prompts[1]) });
  }
  const negatives = strings(original.match(/export const NEGATIVE_PROMPTS = \[([\s\S]*?)\];/)[1]);
  return { stations: out, negatives };
}

/**
 * Aliases that name an exercise, an abbreviation or another machine. They help the search box but
 * would mislead the recogniser, which should only hear what the equipment is called.
 */
const NOT_A_NAME = new Set([
  'cable station', 'cable machine', 'cable fly', 'smith squat', 'deadlift', 'overhead press', 'bent over row', 'curl bar', 'clean and jerk', 'snatch',
  'bumper plates', 'preacher curl', 'skullcrusher', 'pullup', 'chin-up', 'hanging leg raise', 'dips', 'box jump', 'step', 'db', 'kb', 'girya', 'erg',
  'tube', 'ghr', 'ghd', 'plate', 'bands', 'straps', 'rings', 'smith', 'trx', 'rower', 'stepper', 'free weights', 'decline bench', 'flat bench',
  'incline bench', 'seated dip', 'assisted dip', 'reverse fly', 'lever row', 'landmine',
]);

const article = (n) => (/^[aeiou]/i.test(n) ? 'an' : 'a');

/** What the model is asked to tell apart: the hand-written descriptions, then the plain names. */
export function promptsFor(station) {
  // "Squat Rack / Power Rack" is two names; "(Mat)" is not part of one.
  const names = station.name.replace(/\(.*?\)/g, '').split(/\s*[/&]\s*/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  for (const a of station.aliases) if (!NOT_A_NAME.has(a.toLowerCase()) && a.length > 4) names.push(a.toLowerCase());
  const out = [...station.prompts];
  for (const n of [...new Set(names)]) out.push(`a photo of ${article(n)} ${n}`, `${article(n)} ${n} in a gym`, `gym equipment: ${n}`);
  return out;
}

const { stations, negatives } = loadStations();
// A station with no description cannot be photographed (body-weight work on a mat).
const classes = stations.filter((s) => s.prompts.length).map((s) => ({ id: s.id, prompts: promptsFor(s) }));
negatives.forEach((p, i) => classes.push({ id: `neg:${i}`, prompts: [p] }));

const dumpAt = process.argv.indexOf('--dump');
if (dumpAt > 0) {
  writeFileSync(resolve(process.argv[dumpAt + 1]), JSON.stringify(Object.fromEntries(classes.filter((c) => !c.id.startsWith('neg:')).map((c) => [c.id, c.prompts])), null, 1));
  console.log(`wrote the prompts of ${classes.length} classes to ${process.argv[dumpAt + 1]}`);
  process.exit(0);
}

const dir = process.env.TRANSFORMERS_DIR;
if (!dir) throw new Error('Set TRANSFORMERS_DIR to a folder where @huggingface/transformers is installed.');
const entry = createRequire(join(resolve(dir), 'package.json')).resolve('@huggingface/transformers');
// The resolved entry is the package's CommonJS build, which an import() hands over as `default`.
const loaded = await import(pathToFileURL(entry).href);
const { env, AutoTokenizer, SiglipTextModel } = loaded.env ? loaded : loaded.default;
if (process.env.HF_CACHE) env.cacheDir = resolve(process.env.HF_CACHE);
env.allowLocalModels = false;

const tokenizer = await AutoTokenizer.from_pretrained(SCAN_MODEL);
const model = await SiglipTextModel.from_pretrained(SCAN_MODEL, { dtype: 'fp32' });

const unit = (v) => {
  let s = 0;
  for (const x of v) s += x * x;
  const n = Math.sqrt(s) || 1;
  return v.map((x) => x / n);
};
async function embed(texts) {
  const out = [];
  for (let i = 0; i < texts.length; i += 16) {
    // SigLIP was trained with every text padded to its full length.
    const inputs = tokenizer(texts.slice(i, i + 16), { padding: 'max_length', truncation: true });
    const { pooler_output } = await model(inputs);
    for (const row of pooler_output.tolist()) out.push(unit(row));
  }
  return out;
}

const rows = [];
let dim = 0;
for (const c of classes) {
  const vecs = await embed(c.prompts);
  dim = vecs[0].length;
  const mean = new Array(dim).fill(0);
  for (const v of vecs) for (let i = 0; i < dim; i++) mean[i] += v[i] / vecs.length;
  rows.push({ id: c.id, b64: Buffer.from(new Float32Array(unit(mean)).buffer).toString('base64') });
}

const text = `/**
 * GENERATED by scripts/build-scan-classes.mjs. Do not edit by hand: change a machine's name,
 * aliases or prompts and run the script again.
 *
 * One text embedding per machine (and per "not a machine" class, ids starting neg:), from the
 * text half of ${SCAN_MODEL} at full precision. Each is ${dim} little-endian float32 values,
 * unit length, base64 encoded. The phone runs only the vision half and compares against these.
 */
export const SCAN_MODEL = '${SCAN_MODEL}';
export const SCAN_DIM = ${dim};

export const SCAN_CLASSES: { id: string; b64: string }[] = [
${rows.map((r) => `  { id: '${r.id}', b64: '${r.b64}' },`).join('\n')}
];
`;
writeFileSync(join(ROOT, 'src', 'data', 'generated-scan-classes.ts'), text);
console.log(`${rows.length} classes (${rows.filter((r) => !r.id.startsWith('neg:')).length} machines), ${dim} values each -> src/data/generated-scan-classes.ts`);
