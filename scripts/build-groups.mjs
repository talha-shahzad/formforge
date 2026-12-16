/**
 * Sorts every exercise in the app into a movement ("Shoulder press", "Row", "Crunch & sit-up"), so the
 * app can show the same movement done with other equipment, and writes src/data/generated-groups.ts.
 *
 *   node scripts/build-groups.mjs            write the file and print a summary
 *   node scripts/build-groups.mjs --report   also list every exercise per movement, best first
 *
 * Run it after scripts/build-catalog.mjs: it reads the exercises that script and variations.ts list.
 * Within a movement the exercises are ranked most standard first; the app shows the first one it
 * finds for each kind of equipment.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadDatabase, ROOT, sourcesIn } from './exercise-db.mjs';

const DATA = join(ROOT, 'src', 'data');
const OUT = join(DATA, 'generated-groups.ts');
const report = process.argv.includes('--report');

/* ---------- The movements, in the order the app lists them ---------- */

const AREAS = [
  ['chest', 'Chest'],
  ['shoulders', 'Shoulders'],
  ['back', 'Back'],
  ['arms', 'Arms'],
  ['legs', 'Legs & glutes'],
  ['core', 'Abs & core'],
  ['power', 'Power & conditioning'],
];

const GROUPS = [
  ['chest_press', 'Chest press & push-up', 'chest'],
  ['incline_press', 'Incline press', 'chest'],
  ['decline_press', 'Decline press', 'chest'],
  ['chest_fly', 'Chest fly', 'chest'],
  ['dip', 'Dip', 'chest'],
  ['shoulder_press', 'Shoulder press', 'shoulders'],
  ['lateral_raise', 'Lateral raise', 'shoulders'],
  ['front_raise', 'Front raise', 'shoulders'],
  ['rear_delt', 'Rear delt fly & face pull', 'shoulders'],
  ['upright_row', 'Upright row', 'shoulders'],
  ['shrug', 'Shrug', 'shoulders'],
  ['rotator', 'Shoulder rotation', 'shoulders'],
  ['pull_up', 'Pulldown & pull-up', 'back'],
  ['row', 'Row', 'back'],
  ['pullover', 'Pullover', 'back'],
  ['deadlift', 'Deadlift', 'back'],
  ['back_extension', 'Back extension', 'back'],
  ['biceps_curl', 'Biceps curl', 'arms'],
  ['triceps_extension', 'Triceps extension', 'arms'],
  ['close_grip_press', 'Close-grip press', 'arms'],
  ['forearm', 'Wrist & reverse curl', 'arms'],
  ['squat', 'Squat & leg press', 'legs'],
  ['lunge', 'Lunge & split squat', 'legs'],
  ['hip_hinge', 'Romanian deadlift & good morning', 'legs'],
  ['hip_thrust', 'Hip thrust & glute bridge', 'legs'],
  ['leg_extension', 'Leg extension', 'legs'],
  ['leg_curl', 'Leg curl', 'legs'],
  ['glute_kickback', 'Glute kickback', 'legs'],
  ['calf_raise', 'Calf raise', 'legs'],
  ['hip_abduction', 'Hip abduction', 'legs'],
  ['hip_adduction', 'Hip adduction', 'legs'],
  ['crunch', 'Crunch & sit-up', 'core'],
  ['leg_raise', 'Leg raise & reverse crunch', 'core'],
  ['twist', 'Twist & side bend', 'core'],
  ['plank', 'Plank & hold', 'core'],
  ['rollout', 'Ab rollout', 'core'],
  ['olympic', 'Clean, snatch & jerk', 'power'],
  ['swing', 'Swing', 'power'],
  ['jump', 'Jump', 'power'],
  ['throw', 'Medicine ball throw & slam', 'power'],
  ['conditioning', 'Cardio & conditioning', 'power'],
];

/* ---------- Which movement an exercise is. The first rule that matches wins. ---------- */

const P = (e, muscle) => e.primaryMuscles.includes(muscle);

/** Movements of their own that belong to no family: they are listed under their equipment only. */
const ALONE = /Get-Up/;

const RULES = [
  // Named lifts first, so "Clean and Press" is a clean and "Calf-Machine Shoulder Shrug" a shrug.
  ['shrug', (n) => /Shrug/.test(n)],
  ['olympic', (n) => /\b(Clean|Snatch|Jerk)\b|Thruster|High Pull\b|Rack Delivery/.test(n) && !/Clean Grip/.test(n)],
  ['swing', (n) => /Swing/.test(n)],
  ['throw', (n, e) => e.equipment === 'medicine ball' && /Throw|Slam|Chest Push|Chest Pass|Return Push/.test(n)],
  ['jump', (n) => /Jump|Box Skip|Box Shuffle|Frog Hops/.test(n) && !/Rope Jumping/.test(n)],
  ['conditioning', (n, e) => e.category === 'cardio' || /Mountain Climbers|Battling Ropes|Bear Crawl|Spider Crawl|Sled Push|Sled Drag|Backward Drag|Forward Drag|Prowler|Sled Overhead Backward Walk/.test(n)],

  // Legs
  ['calf_raise', (n) => /Calf/.test(n)],
  ['lunge', (n) => /Lunge|Split Squat|Step[- ]?[Uu]ps?\b|One Leg Barbell Squat/.test(n)],
  ['squat', (n) => /Squat|Leg Press/.test(n)],
  ['leg_extension', (n) => /Leg Extension/.test(n)],
  ['leg_curl', (n) => /Leg Curl|Hamstring Curl|Glute[- ]Ham Raise|Manual Hamstring|Hamstring Slides/.test(n)],
  ['deadlift', (n) => /Deadlift|Rack Pull/.test(n) && !/Stiff|Romanian|One-Legged/.test(n)],
  ['hip_hinge', (n) => /Stiff|Romanian|Good Morning|Pull Through|One-Legged Deadlift/.test(n)],
  ['hip_thrust', (n) => /Hip Thrust|Glute Bridge|Butt Lift|Hip Bridge|Hip Lift/.test(n)],
  ['glute_kickback', (n, e) => P(e, 'glutes') && /Kickback|Hip Extension|Leg Lift|Flutter Kicks/.test(n)],
  ['hip_abduction', (n) => /Abductor|Monster Walk/.test(n)],
  ['hip_adduction', (n) => /Adduct/.test(n)],

  // Abs and core
  ['rollout', (n) => /Rollout|Ab Roller|Fallout/.test(n)],
  ['plank', (n) => /\bPlank\b|Side Bridge|Pallof|Dead Bug/.test(n) && !/Push/.test(n)],
  ['twist', (n, e) => P(e, 'abdominals') && /Twist|Side Bend|Wood Chop|Oblique|Windmill|Cable Lift|Judo Flip|Landmine 180|Cross-Body|Air Bike|Elbow to Knee|Side Jackknife|Heel Touchers|Spell Caster/.test(n)],
  ['leg_raise', (n) => /Leg Raise|Hip Raise|Reverse Crunch|Pull-In|Hanging Pike|Bottoms Up|Butt-Ups|Leg Tucks|Scissor Kick|Wind Sprints/.test(n)],
  ['crunch', (n) => /Crunch|Sit-?Ups?\b|Cocoons|Otis-Up|Toe Touchers/.test(n)],

  // Shoulders
  ['rear_delt', (n) => /Rear Delt|Rear-Delt|Rear Lateral|Reverse (Machine )?Flye?s?\b|Back Flyes|Face Pull|Pull Apart|Bent Over Low-Pulley Side Lateral|Sled Reverse Flye|Row To Neck/.test(n)],
  ['rotator', (n) => /External Rotation|Internal Rotation|Cuban Press/.test(n)],
  ['upright_row', (n) => /Upright|^Dumbbell Raise$/.test(n)],
  ['lateral_raise', (n, e) => /Lateral|Deltoid Raise|Scaption|Power Partials/.test(n) || (/Iron Cross/.test(n) && e.equipment === 'dumbbell')],
  ['front_raise', (n) => /Front.*Raise|Front Plate|Incline Shoulder Raise|Straight Raises on Incline|Front Delt Raise|Single Dumbbell Raise|Car Drivers/.test(n) && !/Pullover/.test(n)],

  // Back
  ['pullover', (n) => /Pullover|Straight-Arm Pulldown|Incline Pushdown/.test(n)],
  ['pull_up', (n) => /Pulldown|Pull[- ]?Ups?\b|Pullups?\b|\bChins?\b|Chin-Up|Muscle Up|High Row|High Pulley Row/.test(n) && !/Triceps/.test(n)],
  ['row', (n) => /\bRows?\b|Bench Pull|Renegade/.test(n)],
  ['back_extension', (n) => /Hyperextension|Superman/.test(n)],

  // Arms
  ['forearm', (n) => /Wrist|Reverse.*Curl|Finger Curls|Pronation|Supination|Plate Pinch|Hand Squeeze/.test(n)],
  ['biceps_curl', (n, e) => /Curl/.test(n) && P(e, 'biceps')],
  ['close_grip_press', (n) => /Close[- ]Grip.*(Bench|Press)|Close.*Push-?Up|Push-?Up Close|Close Triceps Position|JM Press|Reverse Triceps Bench Press/.test(n) && !/Extension|To Chin|Skull/.test(n)],
  ['dip', (n) => /\bDips?\b/.test(n)],
  ['triceps_extension', (n, e) => P(e, 'triceps') && /Extension|Pushdown|Skull|Kickback|Triceps? Press|Press To Chin|Body-Up|Overhead Triceps|Tate Press/.test(n)],

  // Chest, then the overhead presses, then every other press
  ['chest_fly', (n, e) => P(e, 'chest') && /Fly|Butterfly|Cross ?[Oo]ver|Iron Cross|Around The Worlds/.test(n)],
  ['incline_press', (n, e) => P(e, 'chest') && (/Incline.*(Press|Bench)|Incline DB/.test(n) || /Feet Elevated|^Decline Push-Up/.test(n))],
  ['decline_press', (n, e) => P(e, 'chest') && /Decline.*Press|Decline Smith/.test(n)],
  ['shoulder_press', (n, e) => P(e, 'shoulders') && /Press|Jammer|Handstand Push-Ups/.test(n)],
  ['chest_press', (n) => /Bench Press|Chest Press|Floor Press|Push[- ]?Ups?\b|Pushups?\b|Neck Press|Board Press|Pin Presses|Svend Press|Isometric Wipers/i.test(n)],
];

/* ---------- The exercise the app shows first for a kind of equipment ---------- */

/** Exercise names in the database's own spelling. Any listed here outranks the rest of its movement. */
const STANDARD = [
  // Chest
  'Dumbbell Bench Press', 'Barbell Bench Press - Medium Grip', 'Smith Machine Bench Press', 'Pushups', 'Machine Bench Press', 'Cable Chest Press', 'Bench Press - With Bands', 'One-Arm Kettlebell Floor Press', 'Suspended Push-Up',
  'Incline Dumbbell Press', 'Barbell Incline Bench Press - Medium Grip', 'Smith Machine Incline Bench Press', 'Leverage Incline Chest Press', 'Incline Cable Chest Press', 'Push-Ups With Feet Elevated',
  'Decline Dumbbell Bench Press', 'Decline Barbell Bench Press', 'Decline Smith Press', 'Leverage Decline Chest Press',
  'Dumbbell Flyes', 'Cable Crossover', 'Butterfly', 'Cross Over - With Bands',
  'Dips - Chest Version', 'Bench Dips', 'Dip Machine',
  // Shoulders
  'Dumbbell Shoulder Press', 'Barbell Shoulder Press', 'Smith Machine Overhead Shoulder Press', 'Machine Shoulder (Military) Press', 'Cable Shoulder Press', 'Shoulder Press - With Bands', 'Two-Arm Kettlebell Military Press', 'Handstand Push-Ups',
  'Side Lateral Raise', 'Cable Seated Lateral Raise', 'Lateral Raise - With Bands',
  'Front Dumbbell Raise', 'Front Cable Raise', 'Front Plate Raise', 'Standing Front Barbell Raise Over Head',
  'Reverse Flyes', 'Face Pull', 'Reverse Machine Flyes', 'Band Pull Apart', 'Barbell Rear Delt Row',
  'Upright Barbell Row', 'Standing Dumbbell Upright Row', 'Upright Cable Row', 'Smith Machine Upright Row', 'Upright Row - With Bands',
  'Barbell Shrug', 'Dumbbell Shrug', 'Cable Shrugs', 'Leverage Shrug', 'Smith Machine Behind the Back Shrug',
  'External Rotation', 'External Rotation with Cable', 'External Rotation with Band',
  // Back
  'Wide-Grip Lat Pulldown', 'Pullups', 'Chin-Up', 'Band Assisted Pull-Up', 'Leverage High Row',
  'Seated Cable Rows', 'Bent Over Barbell Row', 'One-Arm Dumbbell Row', 'Bent Over Two-Dumbbell Row', 'Smith Machine Bent Over Row', 'Leverage Iso Row', 'T-Bar Row with Handle', 'Inverted Row', 'Suspended Row', 'Two-Arm Kettlebell Row',
  'Bent-Arm Dumbbell Pullover', 'Bent-Arm Barbell Pullover', 'Straight-Arm Pulldown',
  'Barbell Deadlift', 'Sumo Deadlift', 'Trap Bar Deadlift', 'Cable Deadlifts', 'Leverage Deadlift',
  'Hyperextensions (Back Extensions)', 'Superman', 'Hyperextensions With No Hyperextension Bench', 'Weighted Ball Hyperextension',
  // Arms
  'Dumbbell Bicep Curl', 'Barbell Curl', 'EZ-Bar Curl', 'Standing Biceps Cable Curl', 'Machine Bicep Curl', 'Hammer Curls',
  'Triceps Pushdown', 'Standing Dumbbell Triceps Extension', 'EZ-Bar Skullcrusher', 'Machine Triceps Extension', 'Band Skull Crusher', 'Body Tricep Press', 'Standing Overhead Barbell Triceps Extension', 'Tricep Dumbbell Kickback',
  'Close-Grip Barbell Bench Press', 'Close-Grip Dumbbell Press', 'Push-Ups - Close Triceps Position', 'Smith Machine Close-Grip Bench Press',
  'Palms-Up Barbell Wrist Curl Over A Bench', 'Seated Dumbbell Palms-Up Wrist Curl', 'Cable Wrist Curl', 'Reverse Barbell Curl',
  // Legs
  'Barbell Squat', 'Dumbbell Squat', 'Goblet Squat', 'Bodyweight Squat', 'Smith Machine Squat', 'Leg Press', 'Hack Squat', 'Squats - With Bands',
  'Dumbbell Lunges', 'Barbell Lunge', 'Bodyweight Walking Lunge', 'Smith Single-Leg Split Squat', 'Split Squat with Dumbbells', 'Suspended Split Squat',
  'Romanian Deadlift', 'Stiff-Legged Dumbbell Deadlift', 'Stiff-Legged Barbell Deadlift', 'Smith Machine Stiff-Legged Deadlift', 'Band Good Morning', 'Kettlebell One-Legged Deadlift', 'Pull Through',
  'Barbell Hip Thrust', 'Barbell Glute Bridge', 'Butt Lift (Bridge)', 'Single Leg Glute Bridge', 'Hip Lift with Band', 'Physioball Hip Bridge',
  'Leg Extensions', 'Lying Leg Curls', 'Seated Leg Curl', 'Ball Leg Curl', 'Seated Band Hamstring Curl', 'Platform Hamstring Slides',
  'Glute Kickback', 'One-Legged Cable Kickback', 'Hip Extension with Bands',
  'Standing Calf Raises', 'Standing Dumbbell Calf Raise', 'Standing Barbell Calf Raise', 'Smith Machine Calf Raise', 'Calf Raises - With Bands',
  // Abs and core
  'Crunches', 'Sit-Up', 'Cable Crunch', 'Ab Crunch Machine', 'Exercise Ball Crunch', 'Otis-Up', 'Weighted Crunches', 'Decline Crunch', 'Weighted Sit-Ups - With Bands', 'Press Sit-Up',
  'Hanging Leg Raise', 'Flat Bench Lying Leg Raise', 'Reverse Crunch', 'Cable Reverse Crunch',
  'Russian Twist', 'Dumbbell Side Bend', 'Standing Cable Wood Chop', 'Barbell Side Bend', 'Kettlebell Windmill', 'Plate Twist',
  'Plank', 'Side Bridge', 'Pallof Press',
  'Ab Roller', 'Barbell Ab Rollout - On Knees',
  // Power and conditioning
  'Clean and Jerk', 'Power Clean', 'One-Arm Kettlebell Clean', 'Dumbbell Clean',
  'One-Arm Kettlebell Swings', 'Front Box Jump', 'Freehand Jump Squat', 'Star Jump',
  'One-Arm Medicine Ball Slam', 'Mountain Climbers', 'Rope Jumping', 'Sled Push', 'Battling Ropes', 'Running, Treadmill',
];

const ONE_SIDED = /One[- ]Arm|One[- ]Leg|Single|Alternat|See-?Saw|Unilateral/i;
const UNUSUAL = /Chains|Reverse Band|with Bands|Deficit|Blocks|Pins|Behind|Speed|Isometric|Partial|Plyo|Clock|Guillotine|Neck|Powerlifting|Board|Kneeling|Twist|Bosu|Plate Movers|Zercher|Jefferson|Frankenstein|Overhead Squat|Pistol|Sissy|Extended Range|Leg-Over|Rocky|Gironda|Kipping|Muscle Up|Weighted/i;
const ANGLED = /Incline|Decline|Lying|Seated/i;

/** Lower is more standard. */
function rank(e, group) {
  const listed = STANDARD.indexOf(e.name);
  if (listed >= 0) return listed - 1000;
  let score = e.name.length / 30;
  if (ONE_SIDED.test(e.name)) score += 3;
  if (UNUSUAL.test(e.name)) score += 2;
  if (ANGLED.test(e.name) && group !== 'incline_press' && group !== 'decline_press') score += 1;
  score += { beginner: 0, intermediate: 0.5, expert: 2 }[e.level] ?? 1;
  return score;
}

/* ---------- Build ---------- */

const db = await loadDatabase();
const byId = Object.fromEntries(db.map((e) => [e.id, e]));
const used = sourcesIn(join(DATA, 'variations.ts'), join(DATA, 'generated-variations.ts'));

const known = new Set(GROUPS.map(([id]) => id));
for (const [group] of RULES) if (!known.has(group)) throw new Error(`A rule names the movement "${group}", which is not in GROUPS.`);

const members = Object.fromEntries(GROUPS.map(([id]) => [id, []]));
const ungrouped = [];
for (const id of used) {
  const e = byId[id];
  if (!e) throw new Error(`${id} is used by the app but is not in the database.`);
  const group = ALONE.test(e.name) ? undefined : RULES.find(([, test]) => test(e.name, e))?.[0];
  if (group) members[group].push(e);
  else ungrouped.push(e.name);
}

const usedNames = new Set(used.map((id) => byId[id].name));
const strangers = STANDARD.filter((name) => !usedNames.has(name));
if (strangers.length) throw new Error(`Listed as standard but not in the app: ${strangers.join('; ')}`);

const q = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const lines = [];
for (const [id, name, area] of GROUPS) {
  const list = members[id].sort((a, b) => rank(a, id) - rank(b, id) || a.name.localeCompare(b.name));
  if (!list.length) throw new Error(`No exercise matched the movement "${id}".`);
  lines.push(`  { id: ${q(id)}, name: ${q(name)}, area: ${q(area)}, members: [${list.map((e) => q(e.id)).join(', ')}] },`);
}

writeFileSync(
  OUT,
  `/**
 * GENERATED by scripts/build-groups.mjs. Do not edit by hand: change the rules there instead.
 * Every exercise in the app sorted into a movement, most standard exercise first, so the same
 * movement can be shown with other equipment. Members are free-exercise-db ids.
 */
export type AreaId = ${AREAS.map(([id]) => q(id)).join(' | ')};

export const AREAS: { id: AreaId; name: string }[] = [
${AREAS.map(([id, name]) => `  { id: ${q(id)}, name: ${q(name)} },`).join('\n')}
];

export type GroupDef = { id: string; name: string; area: AreaId; members: string[] };

export const GROUP_DEFS: GroupDef[] = [
${lines.join('\n')}
];
`
);

const grouped = used.length - ungrouped.length;
console.log(`${grouped} of ${used.length} exercises sorted into ${GROUPS.length} movements.`);
for (const [id, name] of GROUPS) {
  console.log(`  ${name.padEnd(34)} ${String(members[id].length).padStart(3)}`);
  if (report) console.log(`      ${members[id].map((e) => `${e.name} [${e.equipment ?? '-'}]`).join('; ')}`);
}
console.log(`In no movement (shown under their own equipment only): ${ungrouped.length}`);
console.log(`      ${ungrouped.join('; ')}`);
