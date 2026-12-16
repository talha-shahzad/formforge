/**
 * Consistency check for the exercise catalog. Run after build-catalog and sync-exercises:
 *
 *   node scripts/check-catalog.mjs
 *
 * Fails if a machine has no exercises, no photo or no setup text, if setup text is filed under an
 * exercise that does not exist, if two exercises on one machine share an id,
 * if an exercise points at a database entry that was not synced, or if a photo file is missing.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, slug } from './exercise-db.mjs';

const read = (f) => readFileSync(join(ROOT, 'src', 'data', f), 'utf8');
const STR = "'((?:[^'\\\\]|\\\\.)*)'";

const machineIds = [...(read('machines.ts') + read('machines-extra.ts')).matchAll(/^\s+id: '(\w+)'/gm)].map((m) => m[1]);

/** machine id -> [{ id, source }] for one of the two variation files. */
function parse(text, entry) {
  const out = {};
  for (const block of text.matchAll(/^  (\w+): \[([\s\S]*?)^  \],/gm)) {
    out[block[1]] = [...block[2].matchAll(entry)].map((m) => ({ id: m[1], source: m[2] == null ? null : m[2].replace(/\\'/g, "'") }));
  }
  return out;
}
const WRITTEN_ENTRY = () => new RegExp(`id: '(\\w+)',[\\s\\S]*?source: (?:${STR}|null)`, 'g');
const written = parse(read('variations.ts'), WRITTEN_ENTRY());
// Grips added to machines whose main exercise comes from the database; listed after it.
const added = parse(read('variations-added.ts'), WRITTEN_ENTRY());
const generated = parse(read('generated-variations.ts'), new RegExp(`\\{ id: '(\\w+)', name: ${STR.replace('(', '(?:')}, source: ${STR}`, 'g'));
const synced = new Set([...read('source-exercises.ts').matchAll(/^  ("(?:[^"\\]|\\.)*"): \{/gm)].map((m) => JSON.parse(m[1])));

const problems = [];
let total = 0;
const perMachine = [];
for (const id of machineIds) {
  const list = [...(written[id] ?? []), ...(generated[id] ?? []), ...(added[id] ?? [])];
  total += list.length;
  perMachine.push(list.length);
  if (!list.length) problems.push(`${id}: no exercises`);
  // A machine needs a photo: one of its exercises' from the database, or its own under assets/machines.
  if (!list.some((v) => v.source) && !existsSync(join(ROOT, 'assets', 'machines', `${id}.jpg`))) problems.push(`${id}: no photo`);
  const seen = new Set();
  for (const v of list) {
    if (seen.has(v.id)) problems.push(`${id}: two exercises share the id ${v.id}`);
    seen.add(v.id);
    if (!v.source) continue;
    if (!synced.has(v.source)) problems.push(`${id}: ${v.source} is not in source-exercises.ts`);
    for (const n of [0, 1]) if (!existsSync(join(ROOT, 'assets', 'exercises', slug(v.source), `${n}.jpg`))) problems.push(`${id}: photo ${n} missing for ${v.source}`);
  }
}
for (const id of Object.keys({ ...written, ...generated })) if (!machineIds.includes(id)) problems.push(`exercises are filed under ${id}, which is not a machine`);

// Setup text (src/data/setups.ts): every entry belongs to an exercise that exists, and every
// station says how to set itself up.
const setupKeys = [...read('setups.ts').matchAll(/^  '([a-z_0-9]+)[/]([a-z_0-9]+)': /gm)].map((m) => [m[1], m[2]]);
for (const [station, exercise] of setupKeys) {
  const list = [...(written[station] ?? []), ...(generated[station] ?? []), ...(added[station] ?? [])];
  if (!list.some((v) => v.id === exercise)) problems.push(`setups.ts: ${station}/${exercise} is not an exercise`);
}
// Easier and harder versions (src/data/ladders.ts), and 3D set-ups (src/data/rigs.ts): every entry
// names an exercise that exists.
const exists = (station, exercise) => [...(written[station] ?? []), ...(generated[station] ?? []), ...(added[station] ?? [])].some((v) => v.id === exercise);
for (const m of read('ladders.ts').matchAll(/key: '([a-z_0-9]+)[|]([a-z_0-9]+)'/g)) {
  if (!exists(m[1], m[2])) problems.push(`ladders.ts: ${m[1]}|${m[2]} is not an exercise`);
}
// "Something feels wrong" (src/data/troubles.ts): every exercise it sends people to exists.
for (const m of read('troubles.ts').matchAll(/swap: '([a-z_0-9]+)[|]([a-z_0-9]+)'/g)) {
  if (!exists(m[1], m[2])) problems.push(`troubles.ts: ${m[1]}|${m[2]} is not an exercise`);
}
for (const m of read('rigs.ts').matchAll(/^  '([a-z_0-9]+)[/]([a-z_0-9]+)': /gm)) {
  if (!exists(m[1], m[2])) problems.push(`rigs.ts: ${m[1]}/${m[2]} is not an exercise`);
}

const stationText = read('machines.ts') + read('machines-extra.ts');
for (const id of machineIds) {
  const block = stationText.slice(stationText.indexOf(`id: '${id}'`));
  // The first setup list after the station's id; an empty one is `setup: []`.
  const at = block.indexOf('    setup: [');
  if (at < 0 || block.startsWith('    setup: [],', at) || block.startsWith('    setup: []', at)) problems.push(`${id}: no setup text`);
}

// Movements (scripts/build-groups.mjs): every member is an exercise the app has, none sits in two
// movements, and nothing new has been added to the catalog since the groups were built.
const used = new Set(Object.values({ ...written }).concat(Object.values(generated)).flat().map((v) => v.source).filter(Boolean));
const groupOf = new Map();
let movements = 0;
for (const line of read('generated-groups.ts').matchAll(/\{ id: '(\w+)', name: [^\n]*?members: \[([^\n]*)\] \},/g)) {
  movements++;
  const members = [...line[2].matchAll(new RegExp(STR, 'g'))].map((m) => m[1].replace(/\\'/g, "'"));
  if (!members.length) problems.push(`movement ${line[1]}: no exercises`);
  for (const source of members) {
    if (!used.has(source)) problems.push(`movement ${line[1]}: ${source} is not an exercise in the app`);
    if (groupOf.has(source)) problems.push(`${source} is in two movements: ${groupOf.get(source)} and ${line[1]}`);
    groupOf.set(source, line[1]);
  }
}
const ungrouped = [...used].filter((s) => !groupOf.has(s));
if (!movements) problems.push('generated-groups.ts lists no movements: run scripts/build-groups.mjs');
// A handful of one-off movements (a Turkish get-up) belong to no family. More than that means the groups are stale.
if (ungrouped.length > 12) problems.push(`${ungrouped.length} exercises are in no movement: run scripts/build-groups.mjs (first few: ${ungrouped.slice(0, 5).join(', ')})`);

// Equipment: every station named in the equipment map exists.
const gearBlock = read('groups.ts').match(/const STATION_GEAR[^{]*\{([\s\S]*?)\n\};/)?.[1] ?? '';
for (const m of gearBlock.matchAll(/^\s+(\w+): '\w+',/gm)) if (!machineIds.includes(m[1])) problems.push(`groups.ts gives equipment to ${m[1]}, which is not a machine`);

console.log(`${machineIds.length} machines and stations, ${total} exercises (${synced.size} distinct database entries).`);
console.log(`Exercises per machine: 1 on ${perMachine.filter((n) => n === 1).length}, 2 to 9 on ${perMachine.filter((n) => n > 1 && n < 10).length}, 10 or more on ${perMachine.filter((n) => n >= 10).length}.`);
console.log(`${movements} movements cover ${groupOf.size} exercises; ${ungrouped.length} stand alone.`);
if (problems.length) {
  console.error(`${problems.length} problems:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('No problems.');
