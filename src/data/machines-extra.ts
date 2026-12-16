/**
 * Machines and stations added on top of the original library. Their exercises, photos and
 * technique steps come from free-exercise-db (see generated-variations.ts), so these entries
 * carry what the database does not: a name, search aliases, how to set the station up, cues and
 * common mistakes, the prompts photo recognition uses, and logging defaults.
 */
import { GENERATED_VARIATIONS } from './generated-variations';
import type { Category, LoadType, Machine } from './machines';
import type { MotionId } from './motions';
import type { MuscleId } from './muscles';

type Extra = {
  id: string;
  name: string;
  aliases: string[];
  category: Category;
  load: LoadType;
  /** Smallest sensible weight jump in kg. */
  step: number;
  reps: [number, number];
  summary: string;
  /** How to adjust the station before any exercise on it. What one exercise adds is in setups.ts. */
  setup: string[];
  /** For a single machine, its main exercise's; for a shared station, general to the equipment. */
  cues: string[];
  mistakes: string[];
  /** Empty for things a camera cannot recognise as equipment (bodyweight work). */
  prompts: string[];
  /** Hosts unrelated exercises, so it has no single movement of its own. */
  multi?: boolean;
  motion?: MotionId;
};

/** A single-purpose machine takes its muscles from its main exercise; a multi-purpose station lists the ones it is used for most. */
function musclesFor(id: string, multi: boolean): { primary: MuscleId[]; secondary: MuscleId[] } {
  const list = GENERATED_VARIATIONS[id] ?? [];
  if (!multi) return { primary: list[0]?.primary ?? [], secondary: list[0]?.secondary ?? [] };
  const count = new Map<MuscleId, number>();
  for (const v of list) for (const m of v.primary) count.set(m, (count.get(m) ?? 0) + 1);
  const ranked = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
  return { primary: ranked.slice(0, 4), secondary: ranked.slice(4, 8) };
}

const define = (e: Extra): Machine => ({
  id: e.id,
  name: e.name,
  aliases: e.aliases,
  category: e.category,
  load: e.load,
  weightStep: e.step,
  repRange: e.reps,
  ...musclesFor(e.id, !!e.multi),
  summary: e.summary,
  setup: e.setup,
  // The movement itself comes from the exercise database, step by step, for every exercise here.
  execution: [],
  cues: e.cues,
  mistakes: e.mistakes,
  prompts: e.prompts,
  motion: e.motion ?? 'none',
  art: 'chestpress',
  multi: e.multi,
});

const EXTRAS: Extra[] = [
  // Machines
  {
    id: 'cable_station', name: 'Cable Machine', aliases: ['functional trainer', 'adjustable pulley', 'cable tower', 'cable column'], category: 'functional', load: 'cable', step: 2.5, reps: [10, 15], multi: true,
    summary: 'A weight stack with a pulley you can set to any height. One station covers curls, face pulls, raises, crunches, wood chops and glute work.',
    setup: [
      'Set the pulley height: pull the pin on the column, slide the carriage to the mark the exercise needs and let the pin click all the way in. Top for pushdowns and crunches, chest height for presses and face pulls, bottom for curls and raises.',
      'Clip on the attachment the exercise needs: rope, straight bar, single handle or ankle strap.',
      'Set the weight with the pin pushed all the way through the stack.',
      'Stand, sit or kneel far enough away that the plates stay lifted off the stack through the whole movement.',
    ],
    cues: [
      'Start light: a cable pulls you toward the machine as well as loading the muscle',
      'Keep the cable in line with the arm or leg doing the work',
      'Control the way back, never let the stack drop',
    ],
    mistakes: [
      'Weight pin only halfway into the stack',
      'Pulley carriage not clicked into its hole',
      'Standing so close that the plates touch down between reps',
      'Letting the handle snap back',
    ],
    prompts: ['a photo of a cable machine with an adjustable pulley in a gym', 'a functional trainer with two weight stacks and adjustable cable arms', 'a single cable column with a handle and weight stack'],
  },
  {
    id: 'tbar_row', name: 'T-Bar Row / Landmine', aliases: ['t bar', 'landmine', 'lever row', 'chest supported row'], category: 'pull', load: 'plate', step: 5, reps: [8, 12],
    summary: 'A bar hinged at the floor and loaded with plates at the free end, rowed to the chest. The same pivot is used for landmine presses and twists.',
    setup: [
      'Load plates on the free end of the bar. Small plates (10 kg) allow a longer pull than large ones, which hit the chest early.',
      'Chest-supported machine: set the chest pad so its top edge is at your upper chest and you can just reach the handles with straight arms.',
      'Bar in a landmine: stand astride the bar facing the loaded end, feet shoulder width, and hook the V-handle under the bar just behind the plates.',
      'Standing versions: bend at the hips with a flat back until your torso is about 45 degrees to the floor, knees slightly bent.',
    ],
    cues: ['Flat back from the first rep to the last', 'Pull with the elbows, close to your sides', 'Torso stays still'],
    mistakes: [
      'Standing up with each rep to heave the weight',
      'Rounding the lower back',
      'Plates so large they hit the chest and cut the pull short',
    ],
    prompts: ['a photo of a T-bar row machine in a gym', 'a barbell anchored in a landmine attachment loaded with weight plates', 'a chest supported T-bar row machine with a pad and plate loaded lever'],
  },
  {
    id: 'row_machine', name: 'Seated Row Machine', aliases: ['iso row', 'plate loaded row', 'lever row machine', 'hammer strength row'], category: 'pull', load: 'plate', step: 5, reps: [8, 12],
    summary: 'A chest-supported row on lever arms. Each arm moves on its own, so one side cannot do the work for the other.',
    setup: [
      'Set the seat so the chest pad rests on your breastbone and the handles are level with your lower chest.',
      'If the chest pad slides, set it so you can only just reach the handles with straight arms.',
      'Load the same weight on each arm.',
      'Sit with your chest on the pad and your feet flat on the floor or the footrests.',
    ],
    cues: ['Chest stays on the pad', 'Elbows back, shoulders down', 'Reach to a full stretch every rep'],
    mistakes: [
      'Leaning back off the chest pad to move more weight',
      'Shrugging the shoulders toward the ears',
      'Short reps that never reach the stretch',
    ],
    prompts: ['a photo of a plate loaded seated row machine in a gym', 'a hammer strength iso lateral row machine with a chest pad', 'a seated lever row machine with two handles and weight plates'],
  },
  {
    id: 'high_row_machine', name: 'High Row Machine', aliases: ['iso high row', 'plate loaded pulldown', 'hammer strength high row'], category: 'pull', load: 'plate', step: 5, reps: [8, 12],
    summary: 'Lever arms pulled down and back from overhead, somewhere between a pulldown and a row.',
    setup: [
      'Set the seat so that with your arms straight you can just reach the handles overhead.',
      'Lower the thigh pad until it holds your legs down firmly.',
      'Load the same weight on each arm.',
      'Sit facing the machine, chest up, and against the chest pad if there is one.',
    ],
    cues: ['Elbows down to your back pockets', 'Chest up', 'Let the arms go fully straight at the top'],
    mistakes: [
      'Thigh pad loose, so the hips lift off the seat',
      'Leaning far back and turning it into a row',
      'Stopping short of the stretch at the top',
    ],
    prompts: ['a photo of a plate loaded high row machine in a gym', 'a hammer strength iso lateral high row with overhead handles and a knee pad', 'a lever pulldown machine loaded with weight plates'],
  },
  {
    id: 'lever_deadlift_shrug', name: 'Shrug / Deadlift Machine', aliases: ['plate loaded shrug', 'lever shrug', 'lever deadlift', 'hammer strength shrug'], category: 'pull', load: 'plate', step: 5, reps: [8, 12],
    summary: 'Two low lever handles either side of the body, lifted by shrugging or by standing up as in a deadlift.',
    setup: [
      'Load the same weight on both sides.',
      'Stand between the handles in the middle of the platform, feet hip width.',
      'Shrug: bend the knees to take the handles, then stand up straight with your arms hanging.',
      'Deadlift: push the hips back and bend the knees to take the handles, back flat and arms straight.',
    ],
    cues: ['Straight up, straight down', 'Arms are hooks: they stay straight', 'Back flat'],
    mistakes: ['Rolling the shoulders in circles', 'Bending the elbows to help the lift', 'Rounding the back to reach the handles'],
    prompts: ['a photo of a plate loaded shrug machine in a gym', 'a lever deadlift machine with two low handles and weight plates', 'a hammer strength shrug and deadlift machine'],
  },
  {
    id: 'dip_machine', name: 'Seated Dip Machine', aliases: ['dip press', 'triceps dip machine', 'seated dip'], category: 'push', load: 'stack', step: 5, reps: [8, 12],
    summary: 'A seated press straight down beside the hips, the dip movement without having to lift your body weight.',
    setup: [
      'Set the seat so that with your elbows bent to 90 degrees the handles are beside your lower ribs.',
      'Fasten the seat belt or lower the thigh pad, if the machine has one, so the weight cannot lift you off the seat.',
      'Sit back against the pad with your palms on the handles and your elbows pointing straight behind you.',
    ],
    cues: ['Elbows back, not out', 'Shoulders down, away from the ears', 'Upright for triceps, a slight lean forward for chest'],
    mistakes: [
      'Shoulders rising toward the ears as the handles come up',
      'Letting the handles rise so high that the shoulders roll forward',
      'Lifting off the seat',
    ],
    prompts: ['a photo of a seated dip machine in a gym', 'a seated triceps dip press machine with handles at the sides and a weight stack', 'a dip machine with a seat and back pad'],
  },
  {
    id: 'triceps_machine', name: 'Triceps Extension Machine', aliases: ['triceps press machine', 'arm extension machine'], category: 'push', load: 'stack', step: 2.5, reps: [10, 15],
    summary: 'Upper arms rest on a pad while the forearms push the handles down and away, isolating the triceps.',
    setup: [
      'Set the seat so the backs of your upper arms lie flat on the pad with your elbows in line with the machine pivot.',
      'Sit with your chest against the edge of the pad and take the handles with your palms facing each other.',
    ],
    cues: ['Upper arms stay on the pad', 'Only the forearms move', 'Slow on the way back'],
    mistakes: ['Elbows lifting off the pad', 'Seat too low, so the shoulders hunch up', 'Letting the stack drop on the way back'],
    prompts: ['a photo of a seated triceps extension machine in a gym', 'an arm extension machine with an angled arm pad and handles', 'a triceps machine with a weight stack and elbow pad'],
  },
  {
    id: 'standing_leg_curl', name: 'Standing Leg Curl', aliases: ['single leg curl', 'standing hamstring curl'], category: 'legs', load: 'stack', step: 2.5, reps: [10, 15],
    summary: 'One leg at a time curls a roller pad up behind you while you stand against a support.',
    setup: [
      'Set the roller height so it rests behind your ankle, just above the heel.',
      'Stand with the front of the working thigh against the thigh pad and that knee in line with the machine pivot.',
      'Lean onto the chest or forearm pad and hold the handles. The other foot stands flat on the platform.',
    ],
    cues: ['Hips square to the pad', 'Thigh stays against the pad', 'Lower slowly'],
    mistakes: ['Twisting or lifting the hip to swing the weight', 'Arching the lower back', 'Half the range'],
    prompts: ['a photo of a standing leg curl machine in a gym', 'a single leg hamstring curl machine used standing up', 'a standing leg curl machine with an ankle roller and thigh pad'],
  },
  {
    id: 'seated_calf_raise', name: 'Seated Calf Raise Machine', aliases: ['seated calf', 'soleus machine'], category: 'legs', load: 'plate', step: 5, reps: [10, 20], motion: 'seated_calf_raise',
    summary: 'Pads rest on the knees while the balls of the feet push a plate-loaded lever up. The bent knee shifts the work to the deeper calf muscle.',
    setup: [
      'Load plates on the lever.',
      'Sit and place the balls of your feet on the foot bar with your heels hanging off.',
      'Set the knee pad so it clamps down on your lower thighs, just above the knees and not on the kneecaps.',
      'Lift your heels a little and push the safety lever forward to release the weight.',
    ],
    cues: [
      'Pause at the bottom, pause at the top',
      'Push through the big toe',
      'Before you relax, hold the heels up and pull the safety lever back',
    ],
    mistakes: [
      'Bouncing out of the stretch',
      'A tiny range of movement',
      'Pads sitting on the kneecaps',
      'Relaxing before the safety lever is back in place',
    ],
    prompts: ['a photo of a seated calf raise machine in a gym', 'a seated calf machine with knee pads and a plate loaded lever', 'a low calf raise bench with thigh pads and a foot bar'],
  },
  {
    id: 'ghd', name: 'Glute-Ham Developer', aliases: ['ghd', 'glute ham raise', 'ghr'], category: 'legs', load: 'body', step: 2.5, reps: [6, 12],
    summary: 'Feet lock between rollers and the thighs rest on a rounded pad, so the hamstrings lift the whole torso.',
    setup: [
      'Set the foot plate distance. For glute-ham raises your knees rest on the rounded pad, just behind its top. For back extensions and sit-ups your hips sit just clear of the pad so you can bend freely.',
      'Lock your feet between the rollers with the soles flat against the plate.',
      'Start upright on your knees with your body in a straight line from knees to head, arms crossed on your chest.',
    ],
    cues: ['Straight line from knees to shoulders', 'Push your toes into the plate', 'Squeeze the glutes the whole way'],
    mistakes: [
      'Bending at the hips on the way up',
      'Dropping fast on the way down',
      'Foot plate too far back, so the thighs slide off the pad',
    ],
    prompts: ['a photo of a glute ham developer machine in a gym', 'a GHD bench with a rounded hip pad and foot rollers', 'a glute ham raise bench with a foot plate'],
  },
  {
    id: 'reverse_hyper', name: 'Reverse Hyper', aliases: ['reverse hyperextension', 'reverse hyper machine'], category: 'legs', load: 'plate', step: 5, reps: [10, 15],
    summary: 'The torso lies on a high pad and the legs swing a weighted pendulum up behind, working the glutes, hamstrings and lower back.',
    setup: [
      'Load plates on the pendulum.',
      'Lie face down on the pad with your hips at its rear edge, so your legs hang straight down.',
      'Hook your ankles into the strap or between the rollers and hold the front handles.',
    ],
    cues: ['Hips on the edge of the pad', 'Lift with the glutes, not by arching', 'Control the swing down'],
    mistakes: [
      'Kicking the legs far above the body and arching the lower back',
      'Letting the pendulum swing freely and pull on the spine',
      'Lifting the chest off the pad',
    ],
    prompts: ['a photo of a reverse hyperextension machine in a gym', 'a reverse hyper bench with a swinging weighted pendulum under a flat pad', 'a high padded table with a plate loaded leg strap'],
  },
  {
    id: 'ab_bench', name: 'Decline Sit-Up Bench', aliases: ['ab bench', 'decline bench', 'sit up bench'], category: 'core', load: 'body', step: 2.5, reps: [10, 20],
    summary: 'A sloping bench with rollers that hold the feet, for crunches and sit-ups against gravity.',
    setup: [
      'Set the slope: nearly flat is easiest, steeper is harder.',
      'Sit at the high end, hook your feet under the rollers with your knees bent over the pad, then lie back.',
      'Hands across your chest or lightly at your temples.',
    ],
    cues: ['Chin off the chest', 'Breathe out on the way up', 'Lower more slowly than you rise'],
    mistakes: ['Pulling on the head or neck', 'Swinging the arms for momentum', 'A slope too steep to control'],
    prompts: ['a photo of a decline sit-up bench in a gym', 'an abdominal bench sloping downward with foot rollers', 'a decline ab bench with leg pads'],
  },
  // Cardio
  {
    id: 'rowing_machine', name: 'Rowing Machine', aliases: ['rower', 'erg', 'ergometer', 'concept2'], category: 'cardio', load: 'cardio', step: 0, reps: [0, 0],
    summary: 'Seated rowing against a flywheel. Legs drive first, then the back swings and the arms finish.',
    setup: [
      'Set the damper lever on the side of the flywheel to between 3 and 5.',
      'Sit, put your feet on the footplates and slide them so the strap crosses the widest part of your foot, then pull the straps tight.',
      'Take the handle with both hands, overhand, at shoulder width.',
    ],
    cues: ['Legs, then back, then arms; return in reverse', 'Drive hard, recover slowly', 'The handle travels in a level line'],
    mistakes: [
      'Pulling with the arms before the legs have pushed',
      'Bending the knees before the hands have passed them on the way back',
      'Hunching the back',
      'Damper set to 10',
    ],
    prompts: ['a photo of an indoor rowing machine in a gym', 'a rowing ergometer with a sliding seat, flywheel and handle', 'a concept2 rower on the floor'],
  },
  {
    id: 'stair_climber', name: 'Stair Climber', aliases: ['stairmaster', 'step mill', 'stepper', 'stair machine'], category: 'cardio', load: 'cardio', step: 0, reps: [0, 0],
    summary: 'A revolving staircase or a pair of stepping pedals for steady climbing.',
    setup: [
      'Hold the rails and step on while the stairs are still.',
      'Press start and pick a low level first.',
      'To finish, lower the speed, press stop and wait until the stairs are still before stepping off.',
    ],
    cues: ['Whole foot on each step', 'Light hands on the rails', 'Stand tall'],
    mistakes: [
      'Leaning on the rails and hanging your weight off them',
      'Climbing on your toes',
      'Stepping off while the stairs still move',
    ],
    prompts: ['a photo of a stair climber machine in a gym', 'a stepmill with a revolving staircase and handrails', 'a stairmaster stepper cardio machine'],
  },
  {
    id: 'recumbent_bike', name: 'Recumbent Bike', aliases: ['reclined bike', 'recumbent cycle'], category: 'cardio', load: 'cardio', step: 0, reps: [0, 0],
    summary: 'A bike with a reclined seat and back support and the pedals out in front, which is easier on the lower back.',
    setup: [
      'Slide the seat so that with a pedal at its furthest point your knee is still slightly bent.',
      'Tighten the pedal straps over the widest part of your feet.',
      'Sit back fully against the backrest.',
    ],
    cues: ['A slight bend in the knee at full reach', 'Smooth circles', 'Back stays on the rest'],
    mistakes: [
      'Seat too far back, so the hips rock to reach the pedals',
      'Seat too close, so the knees come up toward the chest',
      'Resistance so high the pedalling turns jerky',
    ],
    prompts: ['a photo of a recumbent exercise bike in a gym', 'a stationary bike with a reclined seat with a backrest and pedals in front', 'a recumbent cycle cardio machine'],
  },
  {
    id: 'jump_rope', name: 'Jump Rope', aliases: ['skipping rope', 'speed rope'], category: 'cardio', load: 'cardio', step: 0, reps: [0, 0],
    summary: 'Skipping on the balls of the feet with the rope turned from the wrists.',
    setup: [
      'Size the rope: stand on its middle with one foot. The tips of the handles should reach your armpits.',
      'Hold a handle in each hand with the rope behind your heels and your elbows by your sides.',
    ],
    cues: ['Small jumps', 'Elbows in', 'The wrists do the turning'],
    mistakes: ['Jumping far higher than the rope needs', 'Swinging from the shoulders', 'Landing flat-footed or on the heels'],
    prompts: ['a photo of a jump rope', 'a skipping rope with two handles lying on a gym floor', 'a speed rope coiled up'],
  },
  // Free weights
  {
    id: 'bench_press', name: 'Bench Press Station', aliases: ['bench press', 'flat bench', 'incline bench', 'decline bench', 'olympic bench'], category: 'free', load: 'free', step: 2.5, reps: [5, 10],
    summary: 'A bench with uprights that hold a barbell over the chest, in flat, incline and decline versions.',
    setup: [
      'Choose the bench: flat, incline or decline. If the bar hooks adjust, set them so you can lift the bar off with your arms almost straight.',
      'Load the same weight on both ends and fit the collars.',
      'For anything heavy, have a spotter stand behind the bar, or set the safety arms just below chest height.',
    ],
    cues: ['Shoulder blades pinned back and down', 'Wrists straight above the elbows', 'Feet push into the floor'],
    mistakes: [
      'Bouncing the bar off the chest',
      'Hips lifting off the bench',
      'Elbows flared straight out to the sides',
      'Pressing heavy alone with no safeties',
    ],
    prompts: ['a photo of a bench press station in a gym', 'an olympic flat bench with a barbell resting on uprights', 'an incline bench press rack with a barbell'],
  },
  {
    id: 'power_rack', name: 'Squat Rack / Power Rack', aliases: ['squat rack', 'power cage', 'half rack', 'squat stand'], category: 'free', load: 'free', step: 2.5, reps: [5, 10],
    summary: 'Uprights with adjustable hooks and safety bars, for squats and other heavy barbell lifts taken from a set height.',
    setup: [
      'Set the hooks so the bar sits at mid-chest height. You should take it out by straightening your knees, never by going up on your toes.',
      'Set the safety bars just below the lowest point the bar will reach.',
      'Load the same weight on both ends and fit the collars.',
    ],
    cues: ['Brace before you bend', 'Knees out over the toes', 'Bar stays over the middle of the foot'],
    mistakes: ['Hooks set so high you must tiptoe to lift the bar out', 'No safety bars', 'Heels lifting', 'Knees caving inward'],
    prompts: ['a photo of a squat rack in a gym', 'a power rack cage with a barbell on J-hooks and safety bars', 'a half rack with a barbell at shoulder height'],
  },
  {
    id: 'barbell', name: 'Barbell', aliases: ['olympic bar', 'bar and plates', 'deadlift', 'overhead press', 'bent over row', 'curl bar'], category: 'free', load: 'free', step: 2.5, reps: [5, 10], multi: true,
    summary: 'A straight bar loaded with plates, lifted from the floor or held standing: deadlifts, rows, overhead presses, curls, lunges and more.',
    setup: [
      'Load both ends with the same weight and fit the collars.',
      'For lifts from the floor, stand with the bar over the middle of your feet.',
      'For lifts taken from a rack, set the hooks so you never have to tiptoe to lift the bar out.',
      'Grip evenly: use the smooth rings in the knurling to check both hands are the same distance from the centre.',
    ],
    cues: ['Brace your trunk before the bar moves', 'Keep the bar close to your body', 'Same grip width every set'],
    mistakes: ['Uneven loading', 'No collars, so the plates slide', 'Rounding the back to pick the bar up'],
    prompts: ['a photo of a barbell loaded with weight plates on a gym floor', 'an olympic barbell with bumper plates', 'a rack of fixed weight barbells'],
  },
  {
    id: 'lifting_platform', name: 'Olympic Lifting Platform', aliases: ['weightlifting platform', 'clean and jerk', 'snatch', 'bumper plates'], category: 'free', load: 'free', step: 2.5, reps: [1, 5], multi: true,
    summary: 'A wooden and rubber platform where the bar can be dropped, for cleans, jerks, snatches and their pulls.',
    setup: [
      'Use bumper plates so the bar can be dropped, and fit the collars.',
      'Stand in the middle of the platform with the bar over the balls of your feet and clear space all round.',
      'Learn these lifts with an empty bar first. They are fast and technical.',
    ],
    cues: ['Bar close to the body', 'Legs first, arms last', 'Finish tall before you pull under the bar'],
    mistakes: [
      'Pulling with the arms early',
      'Letting the bar swing away from the body',
      'Dropping a bar on a floor that is not made for it',
    ],
    prompts: ['a photo of an olympic weightlifting platform in a gym', 'a wooden lifting platform with rubber sides and a barbell with bumper plates', 'a deadlift platform with a barbell'],
  },
  {
    id: 'dumbbells', name: 'Dumbbells', aliases: ['dumbbell rack', 'free weights', 'db'], category: 'free', load: 'free', step: 2.5, reps: [8, 12], multi: true,
    summary: 'A pair of hand weights. Each arm works on its own, which covers presses, flyes, rows, raises, curls and leg work.',
    setup: [
      'Pick a pair you can control for every rep. Go lighter than you would with a barbell.',
      'For bench exercises set the backrest first: flat, a low incline (30 to 45 degrees) or upright (about 80 degrees).',
      'To get heavy dumbbells into place for a press, sit with them standing on your thighs and kick one knee up at a time as you lie back.',
      'When you finish, lower them to your thighs or to the floor beside you. Do not drop them from arm’s length.',
    ],
    cues: ['Both hands move at the same speed', 'Wrists straight', 'Control the lowering'],
    mistakes: ['Swinging the weights', 'A weight so heavy it cuts the range short', 'Dropping them from the top'],
    prompts: ['a photo of a rack of dumbbells in a gym', 'rows of hex dumbbells on a dumbbell rack', 'a pair of dumbbells on a gym floor'],
  },
  {
    id: 'kettlebells', name: 'Kettlebells', aliases: ['kettlebell', 'kb', 'girya'], category: 'free', load: 'free', step: 4, reps: [8, 15], multi: true,
    summary: 'A ball of iron with a handle on top, swung, cleaned, pressed and carried.',
    setup: [
      'Start lighter than you think. Swings, cleans and snatches are fast.',
      'For swings, stand with the bell on the floor about a foot in front of your feet. For deadlifts, cleans and presses it starts between your feet.',
      'Clear the space in front of you and behind you.',
    ],
    cues: ['In a swing, hinge at the hips; it is not a squat', 'Handle deep in the palm, wrist straight', 'Shoulders pulled down'],
    mistakes: [
      'Lifting the bell with the arms in a swing',
      'Rounding the back',
      'Letting the bell bang the forearm in cleans and snatches',
    ],
    prompts: ['a photo of kettlebells on a gym floor', 'a row of cast iron kettlebells with handles', 'a kettlebell rack in a gym'],
  },
  {
    id: 'ez_bar', name: 'EZ Curl Bar & Preacher Bench', aliases: ['ez bar', 'curl bar', 'preacher curl', 'skullcrusher', 'cambered bar'], category: 'free', load: 'free', step: 2.5, reps: [8, 12],
    summary: 'A short bar with angled grips that is kinder to the wrists, used for curls and triceps extensions, often on a preacher bench.',
    setup: [
      'Load both ends evenly and fit the collars.',
      'Hold the bar on the angled parts of the grip: the inner bends for a close grip, the outer bends for a wider one.',
      'For preacher curls, set the seat so your armpits rest over the top of the pad and the backs of your upper arms lie flat on it.',
      'For lying triceps extensions, lie on a flat bench and have the bar handed to you, or lift it from your thighs.',
    ],
    cues: ['Elbows stay where they are', 'Wrists straight', 'No swinging'],
    mistakes: ['Leaning back to swing the bar up', 'Elbows drifting forward', 'Letting the bar drop on the way down'],
    prompts: ['a photo of an EZ curl bar with weight plates', 'a zigzag cambered curl bar', 'a preacher curl bench with an angled arm pad and a curl bar'],
  },
  {
    id: 'trap_bar', name: 'Trap Bar', aliases: ['hex bar', 'trap bar deadlift'], category: 'free', load: 'free', step: 5, reps: [5, 10],
    summary: 'A hexagonal bar you stand inside, with handles at your sides, which keeps the load closer to the body in a deadlift.',
    setup: [
      'Load both sleeves evenly and fit the collars.',
      'Step inside the bar and stand in its centre, feet hip width.',
      'Push your hips back and bend your knees to take the handles. Use the raised handles, if the bar has them, when you are new to the lift or stiff in the hips.',
      'Flatten your back, lift your chest and straighten your arms before the bar leaves the floor.',
    ],
    cues: ['Push the floor away', 'Back flat, arms long', 'Stand tall at the top without leaning back'],
    mistakes: ['Rounding the back', 'Hips shooting up before the bar moves', 'Bouncing the plates off the floor'],
    prompts: ['a photo of a trap bar in a gym', 'a hexagonal hex bar loaded with weight plates', 'a hex deadlift bar with two side handles'],
  },
  {
    id: 'weight_plate', name: 'Weight Plates', aliases: ['plate', 'bumper plate', 'olympic plate'], category: 'free', load: 'free', step: 5, reps: [8, 15], multi: true,
    summary: 'A single plate held in the hands for raises, twists, presses and grip work.',
    setup: [
      'Pick a plate with grip holes if there is one.',
      'Hold it by its edges at 3 and 9 o’clock, or hug it to your chest for weighted sit-ups and back extensions.',
    ],
    cues: ['A firm grip before it leaves the rack', 'Keep it close to your body when you carry it'],
    mistakes: ['Pinching a smooth plate with the fingertips overhead', 'Twisting fast with a heavy plate held far from the body'],
    prompts: ['a photo of weight plates on a storage rack in a gym', 'a stack of olympic weight plates', 'a plate tree with bumper plates'],
  },
  // Bodyweight and functional
  {
    id: 'pullup_bar', name: 'Pull-Up Bar', aliases: ['chin up bar', 'pullup', 'chin-up', 'hanging leg raise', 'power tower'], category: 'functional', load: 'body', step: 2.5, reps: [5, 12],
    summary: 'A fixed overhead bar for pull-ups and chin-ups in every grip, and for hanging leg raises.',
    setup: [
      'If the bar is high, use a step or box to reach it instead of jumping.',
      'Take the grip the exercise calls for and wrap your thumbs around the bar.',
      'Hang with straight arms, then pull your shoulders down away from your ears. Cross your ankles or keep your legs straight.',
      'Too hard at first? Loop a resistance band over the bar and put a knee or foot in it.',
    ],
    cues: ['Shoulders down first', 'Chest to the bar', 'A full hang every rep'],
    mistakes: ['Swinging or kicking', 'Half reps', 'Poking the chin forward to reach the bar'],
    prompts: ['a photo of a pull-up bar in a gym', 'a wall mounted chin-up bar with multiple grips', 'a power tower with a pull-up bar'],
  },
  {
    id: 'dip_station', name: 'Dip Bars', aliases: ['dip station', 'parallel bars', 'captains chair', 'dips'], category: 'functional', load: 'body', step: 2.5, reps: [6, 12],
    summary: 'Two parallel bars at about hip height for dips and for knee and leg raises.',
    setup: [
      'If the bars are angled or adjust, use a width just wider than your shoulders.',
      'Step up, take the bars with your palms facing in and press up until your arms are straight and hold your weight.',
      'Bend your knees and cross your ankles. Shoulders down, away from the ears.',
    ],
    cues: ['Shoulders stay down', 'Elbows track over the hands', 'Upright for triceps, lean forward for chest'],
    mistakes: ['Dropping so deep that the shoulders roll forward', 'Shrugging', 'Swinging the legs'],
    prompts: ['a photo of a dip station with parallel bars in a gym', 'a dip stand with two parallel handles', 'a captain\'s chair with arm pads and a back rest'],
  },
  {
    id: 'bodyweight', name: 'Bodyweight (Mat)', aliases: ['push-up', 'pushup', 'crunch', 'plank', 'sit-up', 'floor', 'calisthenics', 'no equipment'], category: 'functional', load: 'body', step: 2.5, reps: [10, 20], multi: true,
    summary: 'Exercises that need only a mat or a bench: push-ups, crunches, planks, bridges, lunges and squats.',
    setup: [
      'Use a mat on a firm, flat floor.',
      'When an exercise needs the feet anchored, hook them under something solid or have a partner hold them.',
      'Where it calls for a bench or chair, check that it cannot slide.',
    ],
    cues: ['Slower is harder', 'Keep the trunk braced', 'Full range before more reps'],
    mistakes: ['Rushing the reps', 'Hips sagging in planks and push-ups', 'Pulling on the neck in crunches'],
    prompts: [],
  },
  {
    id: 'suspension_trainer', name: 'Suspension Trainer', aliases: ['trx', 'straps', 'rings'], category: 'functional', load: 'body', step: 2.5, reps: [8, 15], multi: true,
    summary: 'Two straps with handles hung from an anchor. Leaning further makes each row, push-up or fallout harder.',
    setup: [
      'Check the anchor and pull hard on both handles before you trust your weight to it.',
      'Strap length: short for rows, mid-length for presses, long (handles about 30 cm off the floor) for exercises with the feet in the loops.',
      'Walk your feet toward the anchor to make an exercise harder, away from it to make it easier.',
    ],
    cues: ['Body straight like a plank', 'Straps tight the whole time', 'Change the angle, not the speed'],
    mistakes: ['Straps going slack', 'Hips sagging', 'Straps rubbing on the arms in presses'],
    prompts: ['a photo of TRX suspension trainer straps hanging in a gym', 'yellow and black suspension straps with handles', 'gymnastic rings hanging from straps'],
  },
  {
    id: 'resistance_bands', name: 'Resistance Bands', aliases: ['bands', 'loop band', 'mini band', 'tube'], category: 'functional', load: 'body', step: 2.5, reps: [10, 20], multi: true,
    summary: 'Elastic bands and loops that pull harder the further they stretch.',
    setup: [
      'Check the band for nicks or tears before you load it.',
      'Anchor it on something that cannot move, or stand on its middle with both feet.',
      'Step away or shorten your grip until there is light tension at the start.',
    ],
    cues: ['Tension from start to finish', 'Control the way back', 'Anchor at the height of the pull'],
    mistakes: ['Letting it snap back', 'Anchoring on something that can slip', 'Using a worn band'],
    prompts: ['a photo of resistance bands hanging on a rack in a gym', 'coloured elastic loop bands', 'a resistance tube with handles'],
  },
  {
    id: 'medicine_ball', name: 'Medicine Ball', aliases: ['med ball', 'slam ball', 'wall ball'], category: 'functional', load: 'free', step: 1, reps: [8, 15], multi: true,
    summary: 'A weighted ball for slams, throws and passes, mostly done fast.',
    setup: [
      'Slam balls do not bounce. Rubber medicine balls do. Check which one you have before you slam it.',
      'Clear the space. For wall throws stand about an arm’s length from a solid wall.',
    ],
    cues: ['Power comes from the hips and legs', 'Catch with soft elbows', 'Reset between throws'],
    mistakes: ['Throwing with the arms only', 'Slamming a ball that bounces back at your face', 'Rounding the back to pick it up'],
    prompts: ['a photo of medicine balls on a rack in a gym', 'a heavy weighted slam ball on a gym floor', 'a stack of wall balls'],
  },
  {
    id: 'stability_ball', name: 'Exercise Ball', aliases: ['swiss ball', 'stability ball', 'physio ball', 'gym ball'], category: 'functional', load: 'body', step: 2.5, reps: [10, 20], multi: true,
    summary: 'A large inflatable ball. Its instability makes crunches, bridges, leg curls and push-ups harder to control.',
    setup: [
      'Use the right size: sitting on it, your knees and hips should be at about 90 degrees.',
      'It should be firm. A soft ball is easier to balance on but gives too much.',
      'Feet wide for balance at first, closer together to make it harder.',
    ],
    cues: ['Move slowly', 'Brace before you move', 'Keep the ball still'],
    mistakes: ['A ball with too little air', 'Using it on a slippery floor', 'Lying on it with heavy weights'],
    prompts: ['a photo of a large inflatable exercise ball in a gym', 'a swiss stability ball', 'a rack of big gym balls'],
  },
  {
    id: 'plyo_box', name: 'Plyo Box', aliases: ['jump box', 'box jump', 'step'], category: 'functional', load: 'body', step: 2.5, reps: [5, 10],
    summary: 'A sturdy box to jump onto, step over or squat down to.',
    setup: [
      'Pick a height you can land on softly with room to spare. Start low.',
      'Check the box is stable and on a floor that does not slip.',
      'Stand about half a step away from it, feet hip width.',
    ],
    cues: ['Land quietly', 'Whole foot on the box', 'Step down, do not jump down'],
    mistakes: ['A box so high you land in a deep tuck', 'Landing on the edge', 'Jumping back down rep after rep'],
    prompts: ['a photo of a wooden plyo box in a gym', 'a stack of foam plyometric jump boxes', 'a steel plyo jump platform'],
  },
  {
    id: 'sled', name: 'Sled / Prowler', aliases: ['prowler', 'push sled', 'drag sled'], category: 'functional', load: 'plate', step: 10, reps: [1, 10], multi: true,
    summary: 'A loaded sled pushed, pulled or dragged along a strip of turf.',
    setup: [
      'Load plates on the centre post.',
      'Clear a straight lane on the turf.',
      'To push: hands on the upright poles, arms straight, body leaning at about 45 degrees. To pull or drag: clip on the strap or harness and take up the slack.',
    ],
    cues: ['Lean in and drive with the legs', 'Short, strong steps', 'Back flat'],
    mistakes: ['Hips rising and the back rounding', 'Arms that bend and collapse on a push', 'So much weight that every step stalls'],
    prompts: ['a photo of a weight sled on gym turf', 'a prowler push sled with upright poles loaded with plates', 'a drag sled with a harness strap'],
  },
  {
    id: 'battle_ropes', name: 'Battle Ropes', aliases: ['battling ropes', 'heavy ropes'], category: 'functional', load: 'body', step: 0, reps: [10, 30],
    summary: 'A heavy rope anchored at its middle, whipped in waves with both arms.',
    setup: [
      'Loop the rope around a fixed post so both ends are the same length.',
      'Hold one end in each hand with your palms facing in and step back until there is a little slack.',
      'Feet shoulder width, knees bent, hips back, chest up.',
    ],
    cues: ['The waves should reach the anchor', 'Knees bent, trunk still', 'Keep breathing'],
    mistakes: ['Standing so far back the rope is tight', 'Standing upright with locked knees', 'Tiny waves from the wrists only'],
    prompts: ['a photo of battle ropes on a gym floor', 'a thick heavy rope anchored to a post', 'two ends of a battling rope with black handles'],
  },
  {
    id: 'ab_wheel', name: 'Ab Wheel', aliases: ['ab roller', 'rollout wheel'], category: 'core', load: 'body', step: 2.5, reps: [8, 15],
    summary: 'A small wheel with a handle either side, rolled out along the floor from the knees and pulled back with the abs.',
    setup: [
      'Kneel on a mat with the wheel on the floor under your shoulders.',
      'Grip both handles with straight arms and tuck your ribs down so your back is slightly rounded.',
    ],
    cues: ['Ribs tucked, glutes tight', 'Hips and shoulders move forward together', 'Only as far as you can control'],
    mistakes: ['Lower back sagging', 'Coming back by sitting the hips to the heels first', 'Rolling out too far too soon'],
    prompts: ['a photo of an ab wheel roller', 'a small wheel with two side handles on a gym mat', 'an abdominal rollout wheel'],
  },
];

export const EXTRA_MACHINES: Machine[] = EXTRAS.map(define);
