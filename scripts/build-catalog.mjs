/**
 * Assigns every strength and cardio exercise in free-exercise-db to the machine or piece of
 * equipment it is done on, and writes src/data/generated-variations.ts.
 *
 *   node scripts/build-catalog.mjs            write the file and print a summary
 *   node scripts/build-catalog.mjs --report   also list every exercise per item, and what was left out
 *
 * Hand-written variations in src/data/variations.ts always win: an exercise listed there is not
 * generated again. Run scripts/sync-exercises.mjs afterwards to fetch photos and steps.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadDatabase, ROOT, slug } from './exercise-db.mjs';

const OUT = join(ROOT, 'src', 'data', 'generated-variations.ts');
const report = process.argv.includes('--report');

/* ---------- What is in scope ---------- */

const LIFTING = new Set(['strength', 'powerlifting', 'olympic weightlifting']);

/**
 * Exercises you can do at home that the database files under plyometrics or stretching, or lists with
 * no equipment category. They are in scope by name, so the body-weight list covers jumps, floor
 * abs work and a lunge as well as the strength entries.
 */
const HOME_EXTRAS = new Set([
  'Mountain_Climbers', 'Star_Jump', 'Split_Jump', 'Rocket_Jump', 'Knee_Tuck_Jump', 'Scissors_Jump', 'Bench_Jump', 'Frog_Hops', 'Plyo_Push-up',
  'Superman', 'Scissor_Kick', 'Toe_Touchers', 'Crossover_Reverse_Lunge', 'Platform_Hamstring_Slides', 'Otis-Up',
]);

/** Where the database lists what a movement stretches instead of what it works. */
const MUSCLE_FIX = {
  Crossover_Reverse_Lunge: { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'abs'] },
};

function inScope(e) {
  if (HOME_EXTRAS.has(e.id)) return true;
  if (LIFTING.has(e.category) || e.category === 'cardio') return true;
  // Plyometrics and strongman only where they use standard gym equipment.
  if (e.category === 'plyometrics') return e.equipment === 'medicine ball' || e.equipment === 'dumbbell' || /\bBox\b/.test(e.name);
  if (e.category === 'strongman') return /Sled|Drag/.test(e.name);
  return false; // stretching, bodyweight drills, strongman implements
}

/* ---------- Which machine or station an exercise belongs to ---------- */

const MACHINE_RULES = [
  [/Leverage High Row/, 'high_row_machine'],
  [/Leverage Iso Row/, 'row_machine'],
  [/T-Bar/, 'tbar_row'],
  [/Leverage Shrug|Leverage Deadlift/, 'lever_deadlift_shrug'],
  [/Calf-Machine Shoulder Shrug|Standing Calf Raises|^Calf Press$/, 'calf_raise'],
  [/Leverage Incline Chest Press/, 'incline_press'],
  [/Leverage (Decline )?Chest Press|Machine Bench Press/, 'chest_press'],
  [/Leverage Shoulder Press|Machine Shoulder/, 'shoulder_press'],
  [/Dip Machine/, 'dip_machine'],
  [/Machine Triceps Extension/, 'triceps_machine'],
  [/Machine Bicep Curl|Machine Preacher/, 'preacher_curl_machine'],
  [/Standing Leg Curl/, 'standing_leg_curl'],
  [/Lying Leg Curl/, 'lying_leg_curl'],
  [/Seated Leg Curl/, 'seated_leg_curl'],
  [/Leg Extension/, 'leg_extension'],
  [/Seated Calf Raise/, 'seated_calf_raise'],
  [/Leg Press/, 'leg_press'],
  [/Hack Squat|Lying Machine Squat/, 'hack_squat'],
  [/Thigh Abductor/, 'hip_abduction'],
  [/Thigh Adductor/, 'hip_adduction'],
  [/Butterfly/, 'pec_deck'],
  [/Reverse (Machine )?Flyes/, 'rear_delt_fly'],
  [/Ab Crunch Machine/, 'ab_crunch_machine'],
  [/Glute Ham Raise/, 'ghd'],
  [/Reverse Hyperextension/, 'reverse_hyper'],
  [/Chair Squat|Lunge Sprint/, 'smith_machine'],
];

const CABLE_RULES = [
  [/Pulldown/i, 'lat_pulldown'],
  [/Seated Cable Rows|Seated One-arm Cable Pulley Rows|Low Pulley Row To Neck|Elevated Cable Rows|Shotgun Row/, 'seated_row'],
  [/Pushdown|Triceps? Extension|Triceps Overhead/, 'triceps_pushdown'],
  [/Crossover|Cable Flyes?|Cable Chest Press|Incline Cable|Iron Cross|Rear Delt Fly|Low-Pulley Deltoid Raise/, 'cable_crossover'],
];

const BARBELL_RULES = [
  [/T-Bar|Long Bar Row|Landmine|Linear Jammer/, 'tbar_row'],
  [/EZ[ -]Bar|Preacher Curl/, 'ez_bar'],
  [/Clean|Snatch|Jerk/, 'lifting_platform'],
  [/Bench Press|Board Press|Pin Presses|Floor Press|JM Press|Neck Press|Bench To Skull/, 'bench_press'],
  [/Squat|Rack Pull|Rack Delivery|off Pins|Hanging Bar Good Morning/, 'power_rack'],
];

const first = (rules, name) => rules.find(([re]) => re.test(name))?.[1];

function home(e) {
  const n = e.name;
  const eq = e.equipment;
  const is = (re) => re.test(n);
  if (is(/Pulldown/) && is(/Behind The Neck/)) return null; // the app's own guidance is not to do this

  if (e.category === 'cardio') {
    if (is(/Treadmill/)) return 'treadmill';
    if (is(/Recumbent/)) return 'recumbent_bike';
    if (is(/Bicycling, Stationary/)) return 'stationary_bike';
    if (is(/Elliptical/)) return 'elliptical';
    if (is(/Rowing/)) return 'rowing_machine';
    if (is(/Stairmaster|Step Mill/)) return 'stair_climber';
    if (is(/Rope Jumping/)) return 'jump_rope';
    if (is(/Prowler/)) return 'sled';
    return null; // outdoor cardio
  }
  if (is(/Smith/)) return 'smith_machine';
  if (eq === 'machine') return first(MACHINE_RULES, n) ?? null;
  if (eq === 'cable') return first(CABLE_RULES, n) ?? 'cable_station';
  if (is(/Sled|Prowler|Backward Drag|Forward Drag/)) return 'sled';
  if (eq === 'barbell') return first(BARBELL_RULES, n) ?? (e.category === 'olympic weightlifting' ? 'lifting_platform' : 'barbell');
  if (eq === 'e-z curl bar') return 'ez_bar';
  if (eq === 'dumbbell') return 'dumbbells';
  if (eq === 'kettlebells') return 'kettlebells';
  if (eq === 'bands' || is(/\bBands?\b/)) return 'resistance_bands';
  if (eq === 'medicine ball') return 'medicine_ball';
  if (eq === 'exercise ball') return 'stability_ball';
  // Bodyweight and small gear
  if (is(/Pull[- ]?Ups?\b|\bChins?\b|Chin-Up|Hanging (Leg|Pike)|Muscle Up|Bodyweight Mid Row/i)) return 'pullup_bar';
  if (is(/^Dips - |Parallel Bar|Ring Dips/)) return 'dip_station';
  if (is(/Suspended|with Straps/)) return 'suspension_trainer';
  if (is(/\bPlate\b|Svend Press|Otis-Up/)) return 'weight_plate';
  if (is(/Hamstring Slides/)) return 'bodyweight';
  if (is(/Ab Roller/)) return 'ab_wheel';
  if (is(/Battling Ropes/)) return 'battle_ropes';
  if (is(/Trap Bar/)) return 'trap_bar';
  if (is(/\bBox\b/)) return 'plyo_box';
  if (is(/Hyperextensions \(Back Extensions\)/)) return 'back_extension';
  if (is(/Donkey Calf/)) return 'calf_raise';
  if (is(/^Decline (Crunch|Oblique Crunch|Reverse Crunch)/)) return 'ab_bench';
  if (is(/Inverted Row/)) return 'power_rack';
  if (eq === 'body only' || eq === null || is(/Bench Dip/)) return 'bodyweight';
  return null;
}

/** Listed under this item even though a hand-written variation elsewhere uses the same exercise. */
const ALSO_LIST = new Set(['Pullups', 'Chin-Up', 'V-Bar_Pullup', 'Dips_-_Triceps_Version', 'Dips_-_Chest_Version']);

/** The exercise shown first for a new item: it supplies the item's photo and is what a set logs by default. */
const LEAD = {
  cable_station: 'Face_Pull',
  bench_press: 'Barbell_Bench_Press_-_Medium_Grip',
  power_rack: 'Barbell_Squat',
  barbell: 'Barbell_Deadlift',
  lifting_platform: 'Clean_and_Jerk',
  dumbbells: 'Dumbbell_Bench_Press',
  kettlebells: 'One-Arm_Kettlebell_Swings',
  ez_bar: 'EZ-Bar_Curl',
  pullup_bar: 'Pullups',
  dip_station: 'Dips_-_Triceps_Version',
  bodyweight: 'Pushups',
  tbar_row: 'T-Bar_Row_with_Handle',
  resistance_bands: 'Band_Pull_Apart',
  suspension_trainer: 'Suspended_Row',
  medicine_ball: 'One-Arm_Medicine_Ball_Slam',
  stability_ball: 'Exercise_Ball_Crunch',
  sled: 'Sled_Push',
  weight_plate: 'Front_Plate_Raise',
  plyo_box: 'Front_Box_Jump',
  stair_climber: 'Stairmaster',
  lever_deadlift_shrug: 'Leverage_Shrug',
};

/** Generated exercises whose movement one of the app's 3D scenes shows correctly. Everything else has no 3D. */
const RIGS = {
  'Full_Range-Of-Motion_Lat_Pulldown': "{ handle: 'wide_bar', grip: 'overhand', width: 'wide' }",
  'Smith_Machine_Close-Grip_Bench_Press': "{ motion: 'lying_press', handle: 'barbell', grip: 'overhand', width: 'close' }",
  Seated_Calf_Raise: "{ motion: 'seated_calf_raise' }",
};

/* ---------- Muscles ---------- */

const MUSCLE = {
  abdominals: 'abs', abductors: 'abductors', adductors: 'adductors', biceps: 'biceps', calves: 'calves', chest: 'chest',
  forearms: 'forearms', glutes: 'glutes', hamstrings: 'hamstrings', lats: 'lats', 'lower back': 'lower_back',
  'middle back': 'upper_back', quadriceps: 'quads', traps: 'traps', triceps: 'triceps',
};

/**
 * The database lists "shoulders" as one muscle; the app tracks the three heads separately.
 * The split follows the movement: pulls and reverse flyes work the rear head, lateral raises and
 * upright rows the side head, front raises the front head, overhead presses the front and side heads.
 */
function delts(e, main) {
  const n = e.name.toLowerCase();
  if (/rear|reverse fl|face pull|bent.over.*(raise|lateral)|external rotation|back fl/.test(n)) return ['rear_delts'];
  if (/lateral|upright|iron cross|deltoid raise|side raise|side lat/.test(n)) return ['side_delts'];
  if (!main) return [e.force === 'pull' ? 'rear_delts' : 'front_delts'];
  if (/front.*raise|raise.*front|front plate|front cable|front two/.test(n)) return ['front_delts'];
  if (e.force === 'pull' && !/press|jerk|raise/.test(n)) return ['rear_delts'];
  return ['front_delts', 'side_delts'];
}

function muscles(e, list, main) {
  const out = [];
  for (const m of list) {
    for (const id of m === 'shoulders' ? delts(e, main) : MUSCLE[m] ? [MUSCLE[m]] : []) if (!out.includes(id)) out.push(id);
  }
  return out;
}

const NEEDS = {
  machine: 'Machine', cable: 'Cable machine', barbell: 'Barbell', dumbbell: 'Dumbbells', kettlebells: 'Kettlebell', bands: 'Resistance band',
  'e-z curl bar': 'EZ curl bar', 'medicine ball': 'Medicine ball', 'exercise ball': 'Exercise ball', 'body only': 'Body weight',
};

/* ---------- Build ---------- */

const db = await loadDatabase();
const curatedText = readFileSync(join(ROOT, 'src', 'data', 'variations.ts'), 'utf8');
const curatedBy = {};
for (const block of curatedText.matchAll(/^  (\w+): \[([\s\S]*?)^  \],/gm)) {
  curatedBy[block[1]] = new Set([...block[2].matchAll(/source: '((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]));
}
const curatedAnywhere = new Set(Object.values(curatedBy).flatMap((s) => [...s]));

const byItem = {};
const leftOut = { 'out of scope': [], 'no home': [], 'no muscles the app tracks': [], 'no photos in the database': [] };
for (const e of db) {
  if (!inScope(e)) { leftOut['out of scope'].push(e.name); continue; }
  if (!e.images.length) { leftOut['no photos in the database'].push(e.name); continue; }
  const item = home(e);
  if (!item) { leftOut['no home'].push(`${e.name} [${e.equipment}]`); continue; }
  if (curatedBy[item]?.has(e.id)) continue; // already hand-written for this item
  if (curatedAnywhere.has(e.id) && !ALSO_LIST.has(e.id)) continue; // hand-written under a related item
  const cardio = e.category === 'cardio';
  const fix = MUSCLE_FIX[e.id];
  const primary = fix ? fix.primary : cardio ? ['cardio'] : muscles(e, e.primaryMuscles, true);
  const secondary = fix ? fix.secondary : muscles(e, cardio ? [...e.primaryMuscles, ...e.secondaryMuscles] : e.secondaryMuscles, false).filter((m) => !primary.includes(m));
  if (!primary.length) { leftOut['no muscles the app tracks'].push(e.name); continue; }
  (byItem[item] ??= []).push({ e, primary, secondary });
}

const ORDER = ['chest', 'front_delts', 'side_delts', 'rear_delts', 'triceps', 'lats', 'upper_back', 'traps', 'biceps', 'forearms', 'quads', 'glutes', 'hamstrings', 'adductors', 'abductors', 'calves', 'abs', 'obliques', 'lower_back', 'cardio'];
const q = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const lines = [];
let total = 0;
for (const item of Object.keys(byItem).sort()) {
  const list = byItem[item].sort(
    (a, b) => (b.e.id === LEAD[item]) - (a.e.id === LEAD[item]) || ORDER.indexOf(a.primary[0]) - ORDER.indexOf(b.primary[0]) || a.e.name.localeCompare(b.e.name)
  );
  if (LEAD[item] && list[0].e.id !== LEAD[item] && !curatedBy[item]) throw new Error(`${item}: lead exercise ${LEAD[item]} is not in the database or not assigned here`);
  total += list.length;
  lines.push(`  ${item}: [`);
  for (const { e, primary, secondary } of list) {
    const rig = RIGS[e.id] ?? "{ motion: 'none' }";
    lines.push(
      `    { id: ${q(slug(e.id))}, name: ${q(e.name)}, source: ${q(e.id)}, equipment: ${q(NEEDS[e.equipment] ?? '')}, primary: [${primary.map(q).join(', ')}], secondary: [${secondary.map(q).join(', ')}], rig: ${rig} },`
    );
  }
  lines.push('  ],');
}

writeFileSync(
  OUT,
  `/**
 * GENERATED by scripts/build-catalog.mjs. Do not edit by hand: change the rules there instead.
 * Every strength and cardio exercise in free-exercise-db that is not already hand-written in
 * variations.ts, filed under the machine or piece of equipment it is done on.
 */
import type { Variation } from './variation-types';

export const GENERATED_VARIATIONS: Record<string, Variation[]> = {
${lines.join('\n')}
};
`
);

console.log(`${total} generated exercises across ${Object.keys(byItem).length} items (plus ${curatedAnywhere.size} hand-written).`);
for (const item of Object.keys(byItem).sort()) {
  console.log(`  ${item.padEnd(24)} ${String(byItem[item].length).padStart(3)}${curatedBy[item] ? `  (+${curatedBy[item].size} hand-written)` : ''}`);
  if (report) console.log(`      ${byItem[item].map((x) => x.e.name).join('; ')}`);
}
for (const [why, names] of Object.entries(leftOut)) {
  console.log(`Left out, ${why}: ${names.length}`);
  if (report && why !== 'out of scope') console.log(`      ${names.join('; ')}`);
}
