import { EXTRA_MACHINES } from './machines-extra';
import type { MuscleId } from './muscles';
import type { MotionId } from './motions';

export type Category = 'push' | 'pull' | 'legs' | 'core' | 'cardio' | 'free' | 'functional';
/** 'free' = free weights, 'body' = body weight (the logged weight is what you add to it). */
export type LoadType = 'stack' | 'plate' | 'cable' | 'assisted' | 'cardio' | 'free' | 'body';

export type Machine = {
  id: string;
  name: string;
  aliases: string[];
  category: Category;
  load: LoadType;
  /** Smallest sensible weight jump in kg. */
  weightStep: number;
  repRange: [number, number];
  primary: MuscleId[];
  secondary: MuscleId[];
  summary: string;
  setup: string[];
  execution: string[];
  cues: string[];
  mistakes: string[];
  /**
   * What the machine looks like, in words, for photo recognition. Its name and aliases are added by
   * scripts/build-scan-classes.mjs, which must be run again after a change here.
   */
  prompts: string[];
  motion: MotionId;
  /** Illustration variant key. */
  art: string;
  /** A station that hosts unrelated exercises (dumbbells, a cable machine), so it has no single movement of its own. */
  multi?: boolean;
};

const p = (...items: string[]) => items;

/**
 * In a station's `setup`, the step at which the exercise's own lines belong (which bar to attach,
 * where the feet go). Without it they follow the station's lines.
 */
export const EXERCISE_STEP = '{exercise}';

const ORIGINAL_MACHINES: Machine[] = [
  {
    id: 'lat_pulldown',
    name: 'Lat Pulldown',
    aliases: ['pulldown', 'cable pulldown'],
    category: 'pull',
    load: 'stack',
    weightStep: 5,
    repRange: [8, 12],
    primary: ['lats'],
    secondary: ['biceps', 'upper_back', 'rear_delts'],
    summary: 'Vertical pull that builds back width. Pull the bar to the upper chest, not behind the neck.',
    setup: [
      'Set the weight with the pin pushed all the way through the stack.',
      'Adjust the thigh pad so it holds your legs down firmly with your feet flat on the floor.',
      EXERCISE_STEP,
      'Stand up to take hold of the bar, then sit down with it so your arms are straight overhead.',
      'Sit tall and lean back about 10 to 15 degrees, chest up.',
    ],
    execution: [
      'Start with arms fully extended overhead and shoulders relaxed up.',
      'Pull your shoulder blades down first, then drive the elbows down and back.',
      'Bring the bar to the top of your chest, pause one second.',
      'Control the bar back up over 2 to 3 seconds until your arms are straight.',
    ],
    cues: ['Elbows into your back pockets', 'Chest to the bar, not bar to chest', 'Keep the torso angle fixed'],
    mistakes: ['Rocking the torso to swing the weight', 'Pulling behind the neck', 'Letting the shoulders shrug up at the top', 'Half reps that stop at chin height'],
    prompts: p(
      'a photo of a lat pulldown machine in a gym',
      'a cable pulldown station with a wide bar, knee pad and weight stack',
      'gym lat pull down machine with overhead bar'
    ),
    motion: 'vertical_pull',
    art: 'pulldown',
  },
  {
    id: 'seated_row',
    name: 'Seated Cable Row',
    aliases: ['cable row', 'low row', 'seated row machine'],
    category: 'pull',
    load: 'stack',
    weightStep: 5,
    repRange: [8, 12],
    primary: ['upper_back', 'lats'],
    secondary: ['biceps', 'rear_delts', 'lower_back'],
    summary: 'Horizontal pull for back thickness. Drive the elbows back and squeeze the shoulder blades.',
    setup: [
      'Set the weight with the pin.',
      EXERCISE_STEP,
      'Sit on the bench with your feet flat on the foot plates and your knees slightly bent, never locked.',
      'Reach forward from the hips with a flat back to take the handle, then sit up until your torso is upright and your arms are straight.',
    ],
    execution: [
      'Pull the handle to your lower ribs while keeping your torso upright.',
      'Squeeze the shoulder blades together at the end for one second.',
      'Let the arms extend slowly and allow a slight stretch in the lats.',
    ],
    cues: ['Elbows back, not up', 'Chest proud', 'Pull with the back, hands are hooks'],
    mistakes: ['Leaning far back to move the stack', 'Rounding the lower back on the stretch', 'Shrugging the shoulders', 'Yanking with the arms'],
    prompts: p(
      'a photo of a seated cable row machine in a gym',
      'low row cable machine with foot plates, a long bench and a weight stack',
      'seated row station with cable and handle'
    ),
    motion: 'horizontal_pull',
    art: 'row',
  },
  {
    id: 'chest_press',
    name: 'Chest Press Machine',
    aliases: ['seated chest press', 'machine press'],
    category: 'push',
    load: 'stack',
    weightStep: 5,
    repRange: [8, 12],
    primary: ['chest'],
    secondary: ['triceps', 'front_delts'],
    summary: 'Horizontal press for the chest. Handles should line up with the middle of your chest.',
    setup: [
      'Set the seat height so the handles are level with the middle of your chest.',
      'If the machine has a foot lever or a start-position setting, use it to bring the handles forward so you do not begin from a deep stretch.',
      'Sit with your head, upper back and hips against the pad and your feet flat on the floor.',
      'Squeeze your shoulder blades back and down and keep your wrists straight behind the handles.',
    ],
    execution: [
      'Press forward until your arms are nearly straight. Do not lock the elbows hard.',
      'Pause briefly, then return under control until your hands are level with your chest.',
      'Keep your head and upper back on the pad throughout.',
    ],
    cues: ['Shoulder blades pinned back', 'Elbows at 45 degrees, not flared', 'Push through the heel of the palm'],
    mistakes: ['Handles set too high so shoulders take the load', 'Shoulders rolling forward at lockout', 'Bouncing out of the bottom', 'Lifting the hips off the seat'],
    prompts: p(
      'a photo of a seated chest press machine in a gym',
      'selectorized chest press machine with handles and back pad',
      'gym machine for pressing with horizontal handles and weight stack'
    ),
    motion: 'horizontal_push',
    art: 'chestpress',
  },
  {
    id: 'incline_press',
    name: 'Incline Press Machine',
    aliases: ['incline chest press'],
    category: 'push',
    load: 'plate',
    weightStep: 2.5,
    repRange: [8, 12],
    primary: ['chest', 'front_delts'],
    secondary: ['triceps'],
    summary: 'Press on an upward angle to target the upper chest. Set the seat so handles start at the collarbone.',
    setup: [
      'Set the seat so the handles start level with your upper chest, just below the collarbones.',
      'Load the same weight on both sides.',
      'Sit with your head, shoulders and hips on the pad and your feet flat.',
      'Grip the handles slightly wider than your shoulders, wrists straight.',
    ],
    execution: ['Press up and slightly forward until arms are nearly straight.', 'Lower slowly for 2 to 3 seconds to a full but comfortable stretch.', 'Keep the elbows under the wrists.'],
    cues: ['Drive the handles toward the ceiling', 'Ribcage up, shoulders down', 'Controlled stretch at the bottom'],
    mistakes: ['Flaring elbows out to the sides', 'Arching the back off the pad', 'Cutting the range short at the bottom'],
    prompts: p(
      'a photo of an incline chest press machine in a gym',
      'plate loaded incline press machine with angled seat and handles',
      'hammer strength incline press machine'
    ),
    motion: 'incline_push',
    art: 'incline',
  },
  {
    id: 'pec_deck',
    name: 'Pec Deck / Chest Fly',
    aliases: ['pec deck', 'butterfly machine', 'fly machine'],
    category: 'push',
    load: 'stack',
    weightStep: 5,
    repRange: [10, 15],
    primary: ['chest'],
    secondary: ['front_delts'],
    summary: 'Isolation for the chest. Arms sweep together in a wide arc with a soft bend at the elbow.',
    setup: [
      'Set the seat so that holding the handles your hands, elbows and shoulders are level: upper arms parallel to the floor.',
      'Set where the arms start, with the pin or dial above each arm, so the handles begin just in front of the line of your chest: a stretch, not a strain.',
      'Sit back with your head and shoulder blades on the pad and your feet flat. Keep a soft bend in the elbows.',
      'On a machine with forearm pads instead of handles, rest your forearms on the pads with your elbows at shoulder height.',
    ],
    execution: ['Bring the handles together in front of your chest in a smooth arc.', 'Squeeze the chest for one second at the middle.', 'Return slowly until you feel a stretch across the chest.'],
    cues: ['Hug a barrel', 'Lead with the elbows, not the hands', 'Keep shoulders back and down'],
    mistakes: ['Letting the arms go behind the body at the stretch', 'Bending the elbows more to lift heavier', 'Shrugging the shoulders'],
    prompts: p(
      'a photo of a pec deck machine in a gym',
      'chest fly machine with two padded arms and a seat',
      'butterfly machine for chest flys with weight stack'
    ),
    motion: 'fly',
    art: 'pecdeck',
  },
  {
    id: 'rear_delt_fly',
    name: 'Rear Delt Fly Machine',
    aliases: ['reverse fly', 'reverse pec deck'],
    category: 'pull',
    load: 'stack',
    weightStep: 5,
    repRange: [12, 15],
    primary: ['rear_delts'],
    secondary: ['upper_back', 'traps'],
    summary: 'Sit facing the pad and sweep the arms back and out to hit the rear delts and upper back.',
    setup: [
      'On a combined fly machine, move both arm pins to the rearmost setting so the handles start together in front of you.',
      'Set the seat so the handles are level with your shoulders.',
      'Sit facing the pad with your chest against it and your feet flat.',
      'Hold the handles with your arms nearly straight, palms facing each other or facing down.',
    ],
    execution: ['Sweep the arms back in a wide arc until they are in line with your shoulders.', 'Pause and squeeze, then return slowly without letting the weights touch.'],
    cues: ['Reach wide, not back', 'Pinkies lead the way', 'Keep the elbows slightly bent and fixed'],
    mistakes: ['Shrugging and using the traps', 'Swinging the torso', 'Pulling with bent elbows like a row'],
    prompts: p(
      'a photo of a rear delt fly machine in a gym',
      'reverse pec deck machine with chest pad and two handles',
      'rear deltoid machine with weight stack'
    ),
    motion: 'reverse_fly',
    art: 'pecdeck',
  },
  {
    id: 'shoulder_press',
    name: 'Shoulder Press Machine',
    aliases: ['overhead press machine', 'seated shoulder press'],
    category: 'push',
    load: 'stack',
    weightStep: 5,
    repRange: [8, 12],
    primary: ['front_delts', 'side_delts'],
    secondary: ['triceps', 'traps'],
    summary: 'Vertical press for the shoulders. Start with the handles level with your ears.',
    setup: [
      'Set the seat so the handles start at about ear height, just above your shoulders.',
      'Sit with your back and head against the pad, feet flat on the floor, ribs down.',
      'Grip the handles with your forearms upright and your elbows under your wrists.',
    ],
    execution: ['Press straight up until the arms are nearly straight.', 'Lower slowly until the handles are just above shoulder height.', 'Keep the forearms vertical throughout.'],
    cues: ['Push your head through at the top', 'Elbows slightly in front of the handles', 'Ribs down, do not arch'],
    mistakes: ['Excessive lower-back arch', 'Lowering so far the shoulders get pinched', 'Flaring elbows straight out to the sides'],
    prompts: p(
      'a photo of a seated shoulder press machine in a gym',
      'overhead press machine with handles above the seat and a weight stack',
      'gym machine for shoulder pressing'
    ),
    motion: 'vertical_push',
    art: 'shoulderpress',
  },
  {
    id: 'lateral_raise_machine',
    name: 'Lateral Raise Machine',
    aliases: ['side raise machine', 'deltoid raise'],
    category: 'push',
    load: 'stack',
    weightStep: 2.5,
    repRange: [12, 20],
    primary: ['side_delts'],
    secondary: ['traps'],
    summary: 'Isolation for the side delts. The pads sit on the outside of your upper arms and you raise them to shoulder height.',
    setup: [
      'Set the seat so your shoulders are level with the pivots of the two arms.',
      'Sit upright against the pad (some machines have you face it) with your feet flat.',
      'Rest the outside of your upper arms or forearms against the pads and hold the handles lightly.',
    ],
    execution: ['Raise the arms out to the side until the upper arms are parallel with the floor.', 'Pause, then lower slowly for 2 to 3 seconds.'],
    cues: ['Lead with the elbows', 'Elbows and hands rise together', 'Stop at shoulder height'],
    mistakes: ['Going above shoulder height and shrugging', 'Using momentum from the legs', 'Pushing with the hands instead of the upper arms'],
    prompts: p(
      'a photo of a lateral raise machine in a gym',
      'side deltoid raise machine with arm pads and weight stack',
      'shoulder lateral raise gym machine'
    ),
    motion: 'lateral_raise',
    art: 'lateral',
  },
  {
    id: 'leg_press',
    name: 'Leg Press',
    aliases: ['45 degree leg press', 'sled leg press'],
    category: 'legs',
    load: 'plate',
    weightStep: 10,
    repRange: [8, 15],
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'adductors'],
    summary: 'Compound leg press on an angled sled. Lower until your knees are about 90 degrees without the lower back lifting.',
    setup: [
      'If the backrest adjusts, set it so that with your knees bent to 90 degrees your lower back stays flat on the pad. More upright is easier on stiff hips.',
      'Sit with your hips and lower back flat against the pad and your head on the rest.',
      EXERCISE_STEP,
      'Push the platform up a little, turn the safety handles out to release it, then hold the handles beside the seat.',
    ],
    execution: [
      'Lower the sled slowly until the knees reach roughly 90 degrees.',
      'Drive through the whole foot back to near-straight legs. Do not lock out.',
      'Keep knees tracking over the toes.',
      'After the last rep, push up and turn the safety handles back in before you relax your legs.',
    ],
    cues: ['Knees follow the toes', 'Tailbone stays glued to the pad', 'Push the floor away'],
    mistakes: [
      'Lower back rounding off the pad at the bottom',
      'Locking the knees hard at the top',
      'Knees caving inward',
      'Heels lifting off the platform',
      'Relaxing before the safety handles are back in',
    ],
    prompts: p(
      'a photo of a 45 degree leg press machine in a gym',
      'plate loaded leg press sled with large foot platform',
      'gym leg press machine with weight plates'
    ),
    motion: 'leg_press',
    art: 'legpress',
  },
  {
    id: 'hack_squat',
    name: 'Hack Squat',
    aliases: ['hack squat machine'],
    category: 'legs',
    load: 'plate',
    weightStep: 10,
    repRange: [8, 12],
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'calves'],
    summary: 'Squat on an angled sled with shoulder pads. Great for quad focus with a supported back.',
    setup: [
      'Step in with your back flat against the pad and your shoulders snug under the shoulder pads.',
      EXERCISE_STEP,
      'Stand up a little to take the weight, then turn the safety handles to release the sled.',
    ],
    execution: [
      'Lower by bending the knees and hips until thighs are at least parallel.',
      'Drive up through mid-foot without locking the knees at the top.',
      'After the last rep, stand up and turn the safety handles back before you step out.',
    ],
    cues: ['Chest up, knees out', 'Control the descent', 'Full foot on the platform'],
    mistakes: ['Heels rising', 'Knees collapsing inward', 'Bouncing at the bottom', 'Stopping well above parallel'],
    prompts: p(
      'a photo of a hack squat machine in a gym',
      'angled hack squat sled with shoulder pads and foot platform',
      'plate loaded hack squat machine'
    ),
    motion: 'hack_squat',
    art: 'hacksquat',
  },
  {
    id: 'smith_machine',
    name: 'Smith Machine',
    aliases: ['smith', 'smith squat', 'guided barbell'],
    category: 'legs',
    load: 'plate',
    weightStep: 5,
    repRange: [6, 12],
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'lower_back', 'abs'],
    summary: 'A barbell on fixed vertical rails. Used for squats, presses, rows, lunges and calf raises.',
    setup: [
      'Hook the bar at the height the exercise starts from. The bar turns in your hands: roll it back to unhook, roll it forward to hook it again.',
      'Set the safety stops just below the lowest point the bar will reach.',
      'Load the same weight on both ends.',
    ],
    execution: [
      'Sit the hips down and back until thighs are parallel or lower.',
      'Drive up through the heels, keeping the chest tall.',
      'Roll the bar forward onto the hooks when finished.',
    ],
    cues: ['Brace before every rep', 'Knees out over the toes', 'Smooth, no bouncing'],
    mistakes: ['Feet directly under the bar, forcing the knees too far forward', 'Rounding the back', 'Not setting the safety stops'],
    prompts: p(
      'a photo of a smith machine in a gym',
      'barbell on vertical guide rails with safety hooks',
      'smith machine squat rack with weight plates'
    ),
    motion: 'squat',
    art: 'smith',
  },
  {
    id: 'leg_extension',
    name: 'Leg Extension',
    aliases: ['quad extension', 'knee extension machine'],
    category: 'legs',
    load: 'stack',
    weightStep: 5,
    repRange: [10, 15],
    primary: ['quads'],
    secondary: [],
    summary: 'Quad isolation. Line your knee up with the pivot and extend to straight legs.',
    setup: [
      'Slide the backrest so your knees are right at the front edge of the seat, in line with the machine pivot.',
      'Set the shin roller so it rests on the front of your lower shins, just above the ankles.',
      'If there is a start-position setting, begin with your knees bent to about 90 degrees.',
      'Sit back fully and hold the side handles.',
    ],
    execution: ['Extend the legs until they are straight, squeezing the quads for one second.', 'Lower slowly for 2 to 3 seconds, stopping just before the stack touches.'],
    cues: ['Toes pointed slightly up', 'Hips glued to the seat', 'Squeeze at the top'],
    mistakes: ['Hips lifting off the seat', 'Letting the weight drop on the way down', 'Knee pivot misaligned with the machine'],
    prompts: p(
      'a photo of a leg extension machine in a gym',
      'seated leg extension machine with shin pad and weight stack',
      'quadriceps extension gym machine'
    ),
    motion: 'knee_extension',
    art: 'legext',
  },
  {
    id: 'seated_leg_curl',
    name: 'Seated Leg Curl',
    aliases: ['hamstring curl', 'seated hamstring curl'],
    category: 'legs',
    load: 'stack',
    weightStep: 5,
    repRange: [10, 15],
    primary: ['hamstrings'],
    secondary: ['calves'],
    summary: 'Hamstring isolation from a seated position. Curl the pad under the seat and control the return.',
    setup: [
      'Slide the backrest so your knees are in line with the machine pivot, just past the edge of the seat.',
      'With your legs out straight, set the lower roller so it sits behind your ankles, just above the heels.',
      'Lower the thigh pad until it clamps firmly just above your knees.',
      'Hold the handles and keep your back on the pad.',
    ],
    execution: ['Curl the legs back as far as possible, squeezing the hamstrings.', 'Pause, then return slowly to just short of straight.'],
    cues: ['Toes relaxed, not pointed', 'Drive the heels under the seat', 'No hip lift'],
    mistakes: ['Hips rising off the seat', 'Using momentum from a fast swing', 'Partial range that never straightens the leg'],
    prompts: p(
      'a photo of a seated leg curl machine in a gym',
      'seated hamstring curl machine with thigh pad and ankle pad',
      'leg curl gym machine with weight stack'
    ),
    motion: 'knee_flexion_seated',
    art: 'legcurl',
  },
  {
    id: 'lying_leg_curl',
    name: 'Lying Leg Curl',
    aliases: ['prone leg curl', 'prone hamstring curl'],
    category: 'legs',
    load: 'stack',
    weightStep: 5,
    repRange: [10, 15],
    primary: ['hamstrings'],
    secondary: ['glutes', 'calves'],
    summary: 'Face-down hamstring curl. Keep the hips pressed into the pad as you curl the heels toward the glutes.',
    setup: [
      'Set the roller so it rests on the back of your ankles, just above the heels.',
      'Lie face down with your knees just off the end of the bench, in line with the machine pivot.',
      'Hold the handles in front of you and press your hips into the pad.',
    ],
    execution: ['Curl the heels toward the glutes while keeping the hips down.', 'Lower slowly and stop just before the legs are fully straight.'],
    cues: ['Hips heavy on the bench', 'Squeeze at the top', 'Slow negatives'],
    mistakes: ['Hips popping up to help the lift', 'Kicking the weight with momentum', 'Letting the stack slam'],
    prompts: p(
      'a photo of a lying leg curl machine in a gym',
      'prone hamstring curl bench with ankle pad and weight stack',
      'lying leg curl gym equipment'
    ),
    motion: 'knee_flexion_lying',
    art: 'lyingcurl',
  },
  {
    id: 'hip_abduction',
    name: 'Hip Abduction Machine',
    aliases: ['outer thigh machine', 'abductor machine'],
    category: 'legs',
    load: 'stack',
    weightStep: 5,
    repRange: [12, 20],
    primary: ['abductors', 'glutes'],
    secondary: [],
    summary: 'Push the knee pads outward to work the outer glutes and hips.',
    setup: [
      'Set the pads to their closest starting position.',
      'Sit back against the pad with the pads against the outside of your knees and your feet on the footrests.',
      'Hold the handles beside the seat.',
    ],
    execution: ['Push the knees apart as far as you comfortably can.', 'Pause one second, then return slowly without letting the stack rest.'],
    cues: ['Lean slightly forward to bias the glutes', 'Slow return', 'Feet flat on the rests'],
    mistakes: ['Bouncing the weight', 'Leaning back and pushing with the lower back', 'Very short range'],
    prompts: p(
      'a photo of a hip abduction machine in a gym',
      'seated outer thigh machine with two knee pads',
      'abductor machine with weight stack'
    ),
    motion: 'hip_abduction',
    art: 'hipabd',
  },
  {
    id: 'hip_adduction',
    name: 'Hip Adduction Machine',
    aliases: ['inner thigh machine', 'adductor machine'],
    category: 'legs',
    load: 'stack',
    weightStep: 5,
    repRange: [12, 20],
    primary: ['adductors'],
    secondary: [],
    summary: 'Squeeze the knee pads together to train the inner thighs.',
    setup: [
      'Use the lever to set how wide the pads start: a mild stretch in the inner thighs, not a strain.',
      'Sit back against the pad with the pads against the inside of your knees and your feet on the footrests.',
      'Hold the handles beside the seat.',
    ],
    execution: ['Squeeze the legs together under control.', 'Pause, then open slowly back to the stretch position.'],
    cues: ['Smooth and slow', 'Keep the torso still', 'Breathe out as you squeeze'],
    mistakes: ['Opening too far and straining the groin', 'Letting the pads slam open', 'Using the hands to pull on the handles'],
    prompts: p(
      'a photo of a hip adduction machine in a gym',
      'seated inner thigh machine with two leg pads',
      'adductor machine with weight stack'
    ),
    motion: 'hip_adduction',
    art: 'hipabd',
  },
  {
    id: 'calf_raise',
    name: 'Calf Raise Machine',
    aliases: ['standing calf raise', 'calf machine'],
    category: 'legs',
    load: 'stack',
    weightStep: 5,
    repRange: [12, 20],
    primary: ['calves'],
    secondary: [],
    summary: 'Stand with shoulders under the pads and the balls of your feet on the step. Full stretch, full squeeze.',
    setup: [
      'Set the shoulder pads low enough that you must bend your knees a little to get under them.',
      'Place the balls of your feet on the edge of the step with your heels hanging off.',
      'Stand up straight to lift the weight. Legs straight but not locked.',
    ],
    execution: ['Lower the heels slowly until you feel a deep stretch.', 'Rise onto your toes as high as possible and pause for one second.'],
    cues: ['Pause at the top and bottom', 'Knees soft, not bent', 'Push through the big toe'],
    mistakes: ['Bouncing out of the stretch', 'Bending the knees to push the weight', 'Tiny range of motion'],
    prompts: p(
      'a photo of a standing calf raise machine in a gym',
      'calf raise machine with shoulder pads and a raised foot step',
      'gym machine for calves with weight stack'
    ),
    motion: 'calf_raise',
    art: 'calf',
  },
  {
    id: 'preacher_curl_machine',
    name: 'Preacher Curl Machine',
    aliases: ['bicep curl machine', 'arm curl machine'],
    category: 'pull',
    load: 'stack',
    weightStep: 2.5,
    repRange: [10, 15],
    primary: ['biceps'],
    secondary: ['forearms'],
    summary: 'Biceps isolation with the upper arms supported on an angled pad.',
    setup: [
      'Set the seat so your armpits rest over the top edge of the pad and the backs of your upper arms lie flat on it.',
      'Line your elbows up with the machine pivot.',
      'Grip the handles with your palms up.',
    ],
    execution: ['Curl until the forearms are just short of vertical.', 'Lower slowly until the arms are nearly straight, keeping tension.'],
    cues: ['Elbows stay on the pad', 'Squeeze at the top', 'Do not let the shoulders creep up'],
    mistakes: ['Lifting the elbows off the pad', 'Fully straightening and resting at the bottom', 'Rocking the body'],
    prompts: p(
      'a photo of a preacher curl machine in a gym',
      'seated bicep curl machine with angled arm pad',
      'arm curl gym machine with weight stack'
    ),
    motion: 'curl',
    art: 'preacher',
  },
  {
    id: 'triceps_pushdown',
    name: 'Cable Triceps Pushdown',
    aliases: ['cable station', 'triceps pressdown', 'cable machine'],
    category: 'push',
    load: 'cable',
    weightStep: 2.5,
    repRange: [10, 15],
    primary: ['triceps'],
    secondary: [],
    summary: 'Push a bar or rope down from a high pulley while the elbows stay pinned to your sides.',
    setup: [
      'Use the high pulley, or set an adjustable one to the top.',
      'Set the weight with the pin.',
      EXERCISE_STEP,
      'Stand facing the stack about a foot away, feet hip width, leaning forward slightly from the hips.',
      'Pull the handle down until your elbows are at your sides. That is the start of every rep.',
    ],
    execution: ['Push the handle down until the arms are straight.', 'Squeeze the triceps, then let the forearms rise until they are just above parallel.'],
    cues: ['Elbows are hinges, they do not move', 'Shoulders down', 'Squeeze at lockout'],
    mistakes: ['Elbows drifting forward and back', 'Leaning on the bar with body weight', 'Letting the handle rise too high and losing tension'],
    prompts: p(
      'a photo of a triceps pushdown cable station in a gym',
      'high pulley cable machine with rope attachment for triceps pushdowns',
      'a single cable column with a high pulley and a short bar'
    ),
    motion: 'triceps_pushdown',
    art: 'cable',
  },
  {
    id: 'cable_crossover',
    name: 'Cable Crossover',
    aliases: ['cable fly', 'functional trainer', 'dual pulley'],
    category: 'push',
    load: 'cable',
    weightStep: 2.5,
    repRange: [10, 15],
    primary: ['chest'],
    secondary: ['front_delts'],
    summary: 'Standing chest fly from two high pulleys. Bring the handles together in front of you in an arc.',
    setup: [
      'Set both pulleys to the same height, as this exercise asks: pull the pin on each column, slide the carriage and let it click in.',
      'Set the same weight on both stacks.',
      'Clip a single handle onto each cable.',
    ],
    execution: ['Sweep the arms down and together until the hands meet in front of the lower chest.', 'Squeeze, then return slowly until the chest is stretched.'],
    cues: ['Soft elbows, fixed angle', 'Hug a tree', 'Lean from the ankles, not the waist'],
    mistakes: ['Turning it into a press by bending the elbows', 'Hunching the shoulders forward', 'Going too heavy and swinging'],
    prompts: p(
      'a photo of a cable crossover machine in a gym',
      'two tall cable towers with adjustable pulleys facing each other',
      'functional trainer cable machine with handles'
    ),
    motion: 'standing_fly',
    art: 'cable',
  },
  {
    id: 'assisted_pullup',
    name: 'Assisted Pull-up / Dip',
    aliases: ['assisted dip', 'gravitron'],
    category: 'pull',
    load: 'assisted',
    weightStep: 5,
    repRange: [6, 12],
    primary: ['lats', 'biceps'],
    secondary: ['upper_back', 'triceps', 'chest'],
    summary: 'Kneel on the platform; the weight you select is how much the machine helps you. Less weight is harder.',
    setup: [
      'Set the pin. The weight is how much the machine lifts for you, so more weight is easier.',
      'Step up on the side steps.',
      EXERCISE_STEP,
      'Put one knee, then the other, on the pad (or stand on the bar, on a standing model) and lower yourself under control until your arms are straight.',
    ],
    execution: [
      'Pull until your chin passes the handles, elbows driving down.',
      'Lower slowly for 2 to 3 seconds to a full hang.',
      'To get off, hold the handles and step back onto the side steps one leg at a time. The pad rises quickly once your weight leaves it.',
    ],
    cues: ['Chest up, pull the handles to you', 'Lower under control', 'Lower the assistance over time, that is your progression'],
    mistakes: [
      'Kipping or swinging',
      'Half reps at the top',
      'Keeping the same assistance for months',
      'Letting go of the handles before both feet are on the steps',
    ],
    prompts: p(
      'a photo of an assisted pull up and dip machine in a gym',
      'tall gym machine with knee platform, pull up handles and dip bars',
      'assisted chin up machine with weight stack'
    ),
    motion: 'pullup',
    art: 'assisted',
  },
  {
    id: 'ab_crunch_machine',
    name: 'Ab Crunch Machine',
    aliases: ['abdominal machine', 'seated crunch'],
    category: 'core',
    load: 'stack',
    weightStep: 5,
    repRange: [12, 20],
    primary: ['abs'],
    secondary: ['obliques'],
    summary: 'Seated crunch against resistance. Curl the ribcage toward the hips rather than bending at the hips.',
    setup: [
      'Start with a light weight.',
      'Set the seat so your feet hook under the rollers with your knees at about 90 degrees.',
      'Hold the handles beside your head, or cross your arms over the chest pad, depending on the machine.',
    ],
    execution: ['Exhale and curl the ribcage down toward the pelvis.', 'Pause at the squeeze, then return slowly to a slight stretch.'],
    cues: ['Round the spine, do not fold at the hips', 'Breathe out hard at the squeeze', 'Light weight, slow reps'],
    mistakes: ['Pulling with the arms', 'Using hip flexors instead of abs', 'Going so heavy the range shrinks'],
    prompts: p(
      'a photo of a seated ab crunch machine in a gym',
      'abdominal crunch machine with chest pad and weight stack',
      'gym machine for abs with handles'
    ),
    motion: 'crunch',
    art: 'abcrunch',
  },
  {
    id: 'back_extension',
    name: 'Back Extension Bench',
    aliases: ['hyperextension', '45 degree back extension', 'roman chair'],
    category: 'core',
    load: 'plate',
    weightStep: 5,
    repRange: [10, 15],
    primary: ['lower_back', 'glutes'],
    secondary: ['hamstrings'],
    summary: 'Hinge over a 45-degree pad to strengthen the glutes, hamstrings and spinal erectors.',
    setup: [
      'Adjust the hip pad so its top edge sits just below the crease of your hips. You must be able to bend freely at the hips.',
      'Stand on the foot plate with the backs of your ankles against the rollers.',
      'Cross your arms on your chest, or hold a plate there for the weighted version.',
    ],
    execution: [
      'Bend forward at the hips with a straight back until you feel a strong stretch in the hamstrings.',
      'Squeeze the glutes and rise until your body is a straight line.',
      'Do not arch past straight.',
    ],
    cues: ['Hinge at the hips, long spine', 'Squeeze the glutes at the top', 'Slow down the descent'],
    mistakes: ['Arching far past neutral at the top', 'Rounding the back when lowering', 'Rushing the reps'],
    prompts: p(
      'a photo of a 45 degree back extension bench in a gym',
      'hyperextension bench with angled hip pad and foot rollers',
      'roman chair for back extensions'
    ),
    motion: 'hip_hinge',
    art: 'backext',
  },
  {
    id: 'treadmill',
    name: 'Treadmill',
    aliases: ['running machine'],
    category: 'cardio',
    load: 'cardio',
    weightStep: 0,
    repRange: [0, 0],
    primary: ['cardio'],
    secondary: ['calves', 'quads'],
    summary: 'Walk, jog or run on a moving belt. Use incline for low-impact intensity.',
    setup: ['Clip the safety key to your clothing.', 'Start at a slow walk and increase speed gradually.'],
    execution: ['Keep your eyes forward and arms swinging naturally.', 'Avoid holding the rails during normal walking or running.', 'Cool down with 3 to 5 minutes of slow walking.'],
    cues: ['Land under your hips', 'Relax the shoulders', 'Use incline instead of speed to spare the knees'],
    mistakes: ['Holding the handrails for the whole session', 'Stepping off a moving belt', 'Skipping the warm-up'],
    prompts: p('a photo of a treadmill in a gym', 'running machine with a belt and console', 'row of treadmills in a fitness center'),
    motion: 'none',
    art: 'treadmill',
  },
  {
    id: 'stationary_bike',
    name: 'Stationary Bike',
    aliases: ['exercise bike', 'spin bike', 'upright bike'],
    category: 'cardio',
    load: 'cardio',
    weightStep: 0,
    repRange: [0, 0],
    primary: ['cardio'],
    secondary: ['quads', 'glutes'],
    summary: 'Low-impact cardio. Set the saddle so your knee is slightly bent at the bottom of the pedal stroke.',
    setup: [
      'Saddle height: level with your hip bone when you stand beside the bike.',
      'With a pedal at the bottom of the stroke your knee should still be slightly bent.',
      'Tighten the foot straps over the widest part of your feet.',
    ],
    execution: ['Pedal smoothly in circles, not stomping down.', 'Keep a light grip and relaxed shoulders.'],
    cues: ['Cadence around 80 to 95 rpm', 'Relax the upper body', 'Breathe rhythmically'],
    mistakes: ['Saddle too low, overloading the knees', 'Rocking the hips side to side', 'Death grip on the handlebars'],
    prompts: p('a photo of a stationary exercise bike in a gym', 'upright exercise bike with console', 'spin bike in a fitness studio'),
    motion: 'none',
    art: 'bike',
  },
  {
    id: 'elliptical',
    name: 'Elliptical Trainer',
    aliases: ['cross trainer'],
    category: 'cardio',
    load: 'cardio',
    weightStep: 0,
    repRange: [0, 0],
    primary: ['cardio'],
    secondary: ['quads', 'glutes', 'hamstrings'],
    summary: 'Full-body, low-impact cardio with gliding foot pedals and moving handles.',
    setup: ['Step on while holding the fixed rails.', 'Start pedaling slowly before increasing resistance.'],
    execution: ['Keep the whole foot on the pedal and push through the heels.', 'Use the moving handles to involve the upper body.'],
    cues: ['Stand tall, do not lean on the console', 'Push and pull the handles evenly', 'Try reverse pedaling for variety'],
    mistakes: ['Leaning heavily on the handles', 'Pedaling on the toes', 'Letting the stride get choppy at high resistance'],
    prompts: p('a photo of an elliptical cross trainer in a gym', 'elliptical machine with moving handles and foot pedals', 'cross trainer cardio machine'),
    motion: 'none',
    art: 'elliptical',
  },
];

export const MACHINES: Machine[] = [...ORIGINAL_MACHINES, ...EXTRA_MACHINES];

export const MACHINE_BY_ID: Record<string, Machine> = Object.fromEntries(MACHINES.map((m) => [m.id, m]));

/** Negative labels so photos without a machine do not get forced into a machine class. */
export const NEGATIVE_PROMPTS = [
  'a photo of an empty gym floor with rubber mats',
  'a photo of a person standing in a gym',
  'a photo of a wall with mirrors',
  'a photo of a water bottle and towel',
  'a blurry dark photo',
  'a photo of a ceiling with lights',
  'a photo of a locker room',
];

export const CATEGORY_LABEL: Record<Category, string> = {
  push: 'Push',
  pull: 'Pull',
  legs: 'Legs',
  core: 'Core',
  cardio: 'Cardio',
  free: 'Free weights',
  functional: 'Functional',
};

export const LOAD_LABEL: Record<LoadType, string> = {
  stack: 'Weight stack',
  plate: 'Plate loaded',
  cable: 'Cable',
  assisted: 'Assisted',
  cardio: 'Cardio',
  free: 'Free weight',
  body: 'Body weight',
};
