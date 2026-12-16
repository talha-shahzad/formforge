/**
 * What one exercise adds to its station's setup: pulley height, handle, grip, bench and stance.
 * Hand-written and checked exercise by exercise against the machine it is done on.
 *
 * Keys are `stationId/exerciseId`. A plain list is shown after the station's own setup lines
 * (seat, pads, pin, safeties: see `setup` in machines.ts and machines-extra.ts). `{ instead }`
 * replaces the station's lines, for an exercise that uses the station a different way round.
 *
 * Exercises without an entry show the station's setup and the database's steps.
 */
export type ExerciseSetup = string[] | { instead: string[] };

const instead = (...lines: string[]): ExerciseSetup => ({ instead: lines });

/** Foot positions shared by the leg press and the hack squat. */
const STANCE = {
  shoulder: 'Place your feet shoulder width apart in the middle of the platform, toes turned out slightly, heels down.',
  narrow: 'Place your feet a few inches apart in the middle of the platform, toes straight ahead or turned out slightly, heels down.',
  wide: 'Place your feet wider than your shoulders, toes turned out 30 to 45 degrees, heels down. Your knees follow your toes.',
  high: 'Place your feet shoulder width apart near the top of the platform, with the whole foot still on it.',
  low: 'Place your feet shoulder width apart near the bottom of the platform, heels fully on it. Use less weight and less depth if the heels want to lift.',
};

export const SETUPS: Record<string, ExerciseSetup> = {
  /* ---------- Lat pulldown ---------- */
  'lat_pulldown/wide_overhand': ['Attach the long lat bar.', 'Overhand grip (palms facing away), hands wider than your shoulders, at about the bends of the bar.'],
  'lat_pulldown/close_overhand': ['Attach the long lat bar or a short straight bar.', 'Overhand grip with your hands at shoulder width or a little closer.'],
  'lat_pulldown/underhand': ['Attach a short straight bar, or use the lat bar.', 'Underhand grip (palms facing you), hands at shoulder width or a little closer.'],
  'lat_pulldown/v_bar': ['Attach the V-bar, the close double handle. You hold it with your palms facing each other, and lean back a little more than with a bar so the handle can reach your upper chest.'],
  'lat_pulldown/neutral_wide': [
    'Attach the parallel-grip bar: a long bar with a handle at each end that turns your palms to face each other.',
    'Palms face each other, hands at shoulder width or a little wider.',
  ],
  'lat_pulldown/rope': ['Attach the rope. You hold one end in each hand, palms facing each other, thumbs against the stoppers.'],
  'lat_pulldown/one_arm': ['Attach a single handle. You hold it in one hand, palm facing forward, and may let the palm turn in as you pull.', 'Once seated, sit square to the machine with the free hand resting on the thigh pad.'],
  'lat_pulldown/straight_arm': instead(
    'Attach the lat bar or a straight bar to the high pulley and set a light weight.',
    'Stand facing the machine about two feet back, feet shoulder width, knees soft.',
    'Overhand grip at shoulder width, arms straight, the bar at about eye level.',
    'Lean forward slightly from the hips with a flat back.'
  ),
  'lat_pulldown/straight_arm_rope': instead(
    'Attach the rope to the high pulley and set a light weight.',
    'Stand facing the machine about two feet back, feet shoulder width, knees soft.',
    'Hold the rope ends with your palms facing each other, arms straight, hands at about eye level.',
    'Lean forward slightly from the hips with a flat back.'
  ),
  'lat_pulldown/full_range_of_motion_lat_pulldown': instead(
    'This one needs two high pulleys, so use a cable crossover: both pulleys at the top, a single handle on each.',
    'Stand midway between the columns, or sit there on a high bench.',
    'Cross your arms to take the opposite handles: right hand on the left cable, left hand on the right.',
    'Arms straight up and out, chest up.'
  ),

  /* ---------- Seated cable row ---------- */
  'seated_row/v_bar': ['Clip on the V-bar, the close double handle. You hold it with your palms facing each other.'],
  'seated_row/wide_overhand': ['Clip on the long lat bar. You hold it overhand (palms down) with your hands wider than your shoulders.'],
  'seated_row/straight_overhand': ['Clip on a short straight bar. You hold it overhand (palms down) at shoulder width.'],
  'seated_row/underhand': ['Clip on a short straight bar or an EZ bar. You hold it underhand (palms up) at shoulder width.'],
  'seated_row/neutral_wide': ['Clip on the parallel-grip bar: a long bar with a handle at each end. You hold the two handles with your palms facing each other.'],
  'seated_row/rope': ['Clip on the rope. You hold one end in each hand, palms facing each other, thumbs against the stoppers.'],
  'seated_row/one_arm': ['Clip on a single handle. You hold it in one hand, palm facing in, with the free hand on your thigh.'],
  'seated_row/rope_to_neck': ['Clip on the rope. You hold the ends overhand (palms down).'],
  'seated_row/elevated_cable_rows': ['Put a platform 4 to 6 inches high (an aerobic step) on the seat and sit on it. The higher seat lets you reach further forward.', 'Clip on the V-bar. Palms face each other.'],
  'seated_row/shotgun_row': instead(
    'Use a low pulley with a single handle and set the weight.',
    'Stand a couple of feet back, facing the stack, in a wide split stance with the leg opposite the working arm in front.',
    'Arm straight, shoulder reaching forward, palm facing down.'
  ),

  /* ---------- Plate-loaded row machines ---------- */
  'row_machine/leverage_iso_row': ['Take the vertical handles, palms facing each other.'],
  'row_machine/overhand': ['Take the horizontal handles with an overhand grip, palms down.'],
  'row_machine/one_arm': ['Take one vertical handle, palm facing in. The other hand holds the frame or the chest pad to keep you square.'],
  'high_row_machine/leverage_high_row': ['Take the handles overhand, palms facing down and slightly in.'],
  'high_row_machine/underhand': ['Take the handles from below with an underhand grip, palms facing you.'],
  'high_row_machine/one_arm': ['Take one handle overhand. The other hand holds the frame to stop your trunk from twisting.'],

  /* ---------- Chest and shoulder press machines ---------- */
  'chest_press/seated_press': ['Take the horizontal handles with an overhand grip, palms facing down.'],
  'chest_press/neutral': ['Take the vertical handles, palms facing each other.', 'Your elbows stay closer to your sides than with the horizontal handles.'],
  'chest_press/plate_loaded': ['Load the same weight on both arms.', 'Overhand grip. Each arm moves on its own, so start both together.'],
  'chest_press/decline': instead(
    'Set the seat so the handles start level with the bottom of your chest.',
    'On a plate-loaded machine, load the same weight on both sides.',
    'Sit with your head, upper back and hips against the pad, feet flat or under the foot pads if the machine has them.',
    'Shoulder blades back and down, overhand grip, wrists straight.'
  ),
  'shoulder_press/seated_press': ['Take the horizontal handles with an overhand grip, palms facing forward.'],
  'shoulder_press/neutral': ['Take the inner, vertical handles, palms facing each other.', 'Your elbows point forward more than out to the sides, which many shoulders find more comfortable.'],
  'shoulder_press/plate_loaded': ['Load the same weight on both arms.', 'Overhand grip. Each arm moves on its own, so press both together.'],

  /* ---------- Leg press and hack squat ---------- */
  'leg_press/shoulder_width': [STANCE.shoulder],
  'leg_press/narrow': [STANCE.narrow],
  'leg_press/wide': [STANCE.wide],
  'leg_press/feet_high': [STANCE.high],
  'leg_press/feet_low': [STANCE.low],
  'leg_press/calf_press': instead(
    'Sit with your hips and lower back flat against the pad.',
    'Press the sled up with your whole feet on the platform and leave the safety handles locked in. If your feet slip, the catches stop the sled.',
    'Slide your feet down until only the balls of your feet are on the lower edge of the platform, heels hanging off.',
    'Legs straight with a slight bend in the knees that does not change during the set.'
  ),
  'hack_squat/shoulder_width': [STANCE.shoulder],
  'hack_squat/narrow': [STANCE.narrow],
  'hack_squat/wide': [STANCE.wide],
  'hack_squat/feet_high': [STANCE.high],
  'hack_squat/feet_low': [STANCE.low],

  /* ---------- Smith machine ---------- */
  'smith_machine/squat': [
    'Hook the bar at upper-chest height.',
    'Step under so the bar rests across your upper traps, hands just outside your shoulders.',
    'Feet shoulder width apart and a little in front of the bar, toes turned out slightly.',
    'Stand up and roll the bar back to unhook it.',
  ],
  'smith_machine/split_squat': [
    'Hook the bar at upper-chest height and place a flat bench about two feet behind you.',
    'Bar across your upper traps. Step one foot forward and rest the top of the other foot on the bench.',
    'The front foot is far enough forward that the knee stays over the ankle at the bottom.',
    'Stand up and roll the bar back to unhook it.',
  ],
  'smith_machine/bench_press': [
    'Slide a flat bench under the bar so the bar comes down to the middle of your chest. Check the position with the empty bar first.',
    'Hook the bar where you can reach it with your arms almost straight.',
    'Lie with your eyes under the bar, feet flat, shoulder blades squeezed together.',
    'Overhand grip a little wider than your shoulders. Lift and roll the bar to unhook it.',
  ],
  'smith_machine/incline_press': [
    'Set an adjustable bench to 30 to 45 degrees and slide it under the bar so the bar comes down to your upper chest, just below the collarbones.',
    'Hook the bar where you can reach it with your arms almost straight.',
    'Head, shoulders and hips on the bench, feet flat.',
    'Overhand grip a little wider than your shoulders. Lift and roll the bar to unhook it.',
  ],
  'smith_machine/shoulder_press': [
    'Set an adjustable bench upright (about 80 degrees) and place it so the bar travels just in front of your face.',
    'Hook the bar where you can reach it seated, with your elbows bent to about 90 degrees.',
    'Sit back against the pad, feet flat.',
    'Overhand grip a little wider than your shoulders, forearms upright. Lift and roll the bar to unhook it.',
  ],
  'smith_machine/bent_over_row': [
    'Hook the bar just below knee height.',
    'Stand close to the bar, feet hip width apart, and bend at the hips with a flat back until your torso is close to parallel with the floor. Knees slightly bent.',
    'Overhand grip at shoulder width or a little wider, then roll the bar to unhook it.',
  ],
  'smith_machine/upright_row': ['Hook the bar at mid-thigh height.', 'Stand close to the bar, feet hip width apart.', 'Overhand grip with your hands slightly closer than shoulder width. Stand up straight and unhook the bar.'],
  'smith_machine/stiff_leg_deadlift': ['Hook the bar at mid-thigh height.', 'Stand with your shins close to the bar, feet hip width apart, knees slightly bent.', 'Overhand grip at shoulder width. Stand tall and unhook the bar.'],

  /* ---------- Leg machines ---------- */
  'leg_extension/one_leg': ['Use half the weight you use with both legs, or less.', 'Hook one shin behind the roller. The other foot rests on the floor or the frame.'],
  'calf_raise/calf_machine_shoulder_shrug': instead(
    'Stand on the floor or the low step under the shoulder pads, feet hip width apart, the whole foot flat.',
    'Pads on your shoulders, arms hanging by your sides, knees straight.',
    'Stand up to lift the weight. Only the shoulders move during the set.'
  ),
  'calf_raise/calf_press': instead(
    'This is done on a seated calf press machine: set the seat so your legs are almost straight with the balls of your feet on the foot plate.',
    'Heels hang off the lower edge of the plate.',
    'Hold the side handles and keep a slight bend in the knees.'
  ),
  'calf_raise/donkey_calf_raises': instead(
    'This needs a donkey calf raise machine: stand with the balls of your feet on the step and bend forward until your lower back and hips are under the pad.',
    'Rest your forearms on the front pad and hold the handles.',
    'Legs straight with soft knees, heels hanging off the step.'
  ),

  /* ---------- Arm machines ---------- */
  'preacher_curl_machine/curl_machine': instead(
    'Set the seat so your upper arms rest on the pads level with your shoulders, elbows in line with the machine pivot.',
    'Sit upright against the back pad.',
    'Grip the handles with your palms up, arms almost straight.'
  ),

  /* ---------- Triceps pushdown and other triceps work on a cable ---------- */
  'triceps_pushdown/straight_bar': ['Clip on a short straight bar or an angled bar.', 'Overhand grip, hands at shoulder width or a little closer.'],
  'triceps_pushdown/rope': ['Clip on the rope.', 'Hold one end in each hand, palms facing each other, thumbs against the stoppers.'],
  'triceps_pushdown/v_bar': ['Clip on the V-bar, shaped like an upside-down V.', 'Overhand grip on the two angled sides, palms facing down and slightly in.'],
  'triceps_pushdown/reverse_grip': ['Clip on an EZ bar or a short straight bar.', 'Underhand grip (palms up) at shoulder width. Use less weight than you would overhand.'],
  'triceps_pushdown/one_arm': ['Clip on a single handle.', 'Underhand grip (palm up) with one hand, standing square or turned slightly so the cable lines up with your arm.', 'Free hand on your hip.'],
  'triceps_pushdown/cable_incline_triceps_extension': instead(
    'Set an incline bench (about 45 degrees) a step in front of a high pulley, facing away from it, and attach a straight bar.',
    'Lie back and reach overhead for the bar, or have someone hand it to you.',
    'Overhand grip narrower than your shoulders, elbows tucked in, hands behind your head.'
  ),
  'triceps_pushdown/cable_lying_triceps_extension': instead(
    'Place a flat bench with its head end toward a low pulley and attach a straight bar.',
    'Lie on the bench with your head nearest the pulley and have the bar handed to you. Narrow overhand grip.',
    'Arms straight up, at a right angle to your body. That is the start.'
  ),
  'triceps_pushdown/cable_rope_overhead_triceps_extension': instead(
    'Set the pulley at the bottom and attach the rope.',
    'Hold the rope with both hands, turn to face away from the stack and bring your hands overhead, palms facing each other.',
    'Arms straight above your head, elbows close to your ears. Stagger your feet for balance.'
  ),
  'triceps_pushdown/kneeling_cable_triceps_extension': instead(
    'Place a flat bench sideways in front of a high pulley and attach a straight bar.',
    'Hold the bar above your head with your hands about 6 inches apart, palms down, then face away from the machine and kneel in front of the bench.',
    'Lean forward and rest your elbows on the bench, your head between your arms and the bar behind your head.'
  ),
  'triceps_pushdown/low_cable_triceps_extension': instead(
    'Use a seated row station (a low pulley) with the rope attached.',
    'Lie on your back on its bench with your head toward the pulley.',
    'Reach back and hold the rope ends, palms facing each other.',
    'Upper arms upright, elbows bent to 90 degrees and tucked in.'
  ),
  'triceps_pushdown/standing_low_pulley_one_arm_triceps_extension': instead(
    'Set the pulley at the bottom and attach a single handle.',
    'Take the handle in one hand, turn away from the machine and raise that arm until it is straight overhead. Use the other hand to help it up.',
    'Upper arm close to your head, elbow pointing at the ceiling.'
  ),
  'triceps_pushdown/triceps_overhead_extension_with_rope': instead(
    'Set the pulley at the bottom and attach the rope.',
    'Hold the rope with both hands, face away from the stack and bring your hands behind your head, elbows pointing straight up.',
    'Stagger your feet and lean gently away from the machine.'
  ),
  'triceps_pushdown/cable_incline_pushdown': instead(
    'Set an incline bench a step in front of a high pulley, facing away from it, and attach a straight bar.',
    'Lie back and take the bar overhead with an overhand grip at shoulder width.',
    'Bring the bar forward with straight arms until it is about 2 inches above your thighs. That is the start.'
  ),

  /* ---------- Cable crossover ---------- */
  'cable_crossover/high_pulleys': [
    'Pulleys at the top, above head height.',
    'Take one handle, then the other, and step forward to the middle with one foot in front of the other.',
    'Lean forward slightly from the hips. Arms out to your sides, elbows softly bent, hands a little above shoulder height.',
  ],
  'cable_crossover/low_pulleys': [
    'Pulleys at the bottom.',
    'Take a handle in each hand with your palms facing forward and step forward a pace, one foot in front of the other.',
    'Arms down and slightly out from your sides, elbows softly bent, chest up.',
  ],
  'cable_crossover/one_arm': ['Pulleys at the top, above head height.', 'Stand in the middle with a handle in each hand, one foot in front of the other.', 'One arm does the reps while the other holds its handle still in front of your body. Then change.'],
  'cable_crossover/cable_press': [
    'Pulleys at chest height.',
    'Place an upright bench (about 80 degrees) midway between the columns and slightly in front of them, so the cables pull back a little.',
    'Sit down with one handle, then reach for the other. Elbows bent and out to the sides at chest height, palms down.',
  ],
  'cable_crossover/rear_delt_fly': [
    'Pulleys just above shoulder height.',
    'Take the left cable in your right hand and the right cable in your left, so the cables cross in front of you. Hold the handles, or the cable ends with the handles off.',
    'Step back until your arms are straight out in front at shoulder height and the weights are lifted.',
  ],
  'cable_crossover/lateral_raise': [
    'One pulley at the bottom.',
    'Stand side-on to that column and take the handle with the far hand, so the cable runs across the front of your body.',
    'Hold the column with the near hand. The working arm hangs in front of your thigh.',
  ],
  'cable_crossover/cable_iron_cross': [
    'Pulleys at the top.',
    'Stand exactly midway between the columns with a handle in each hand.',
    'Arms straight out to the sides in a T, palms down, head and chest up.',
  ],
  'cable_crossover/flat_bench_cable_flyes': [
    'Pulleys at the bottom.',
    'Place a flat bench midway between the columns, positioned so that when you lie down your chest is in line with the pulleys.',
    'Lie back with your feet flat on the floor. Have someone hand you the handles, or pick them up one at a time before you lie down.',
    'Palms up, arms out to the sides level with your chest, elbows slightly bent. Keep that bend for the whole set.',
  ],
  'cable_crossover/incline_cable_flye': [
    'Pulleys at the bottom.',
    'Set an incline bench to about 45 degrees midway between the columns.',
    'Take a handle in each hand, lie back and bring your hands together at arm length above your face, palms facing each other. That is the start.',
  ],
  'cable_crossover/incline_cable_chest_press': [
    'Pulleys at the bottom.',
    'Set an incline bench to 30 to 45 degrees midway between the columns and slightly in front of them.',
    'Sit back with a handle in each hand, elbows bent to 90 degrees and about 45 degrees out from your sides.',
  ],
  'cable_crossover/standing_cable_chest_press': [
    'Pulleys at chest height.',
    'Take a handle in each hand and step a foot or two forward, one foot in front of the other for balance.',
    'Elbows bent to 90 degrees and out to the sides, shoulder blades together, palms down.',
  ],

  /* ---------- Assisted pull-up and dip ---------- */
  'assisted_pullup/pull_up': ['Take the wide handles overhand, hands wider than your shoulders.'],
  'assisted_pullup/chin_up': ['Take the bar or the inner handles underhand (palms facing you), hands at shoulder width or a little closer.'],
  'assisted_pullup/neutral_grip': ['Take the close parallel handles, palms facing each other.'],
  'assisted_pullup/triceps_dip': instead(
    'Set the pin. The weight is how much the machine lifts for you, so more weight is easier.',
    'Step up on the side steps and take the lower dip handles, palms facing in. If the handles turn, use the narrower setting.',
    'Put your knees on the pad and straighten your arms to hold yourself up.',
    'Body upright, elbows pointing straight back.'
  ),
  'assisted_pullup/chest_dip': instead(
    'Set the pin. The weight is how much the machine lifts for you, so more weight is easier.',
    'Step up on the side steps and take the lower dip handles, palms facing in. If the handles turn, use the wider setting.',
    'Put your knees on the pad and straighten your arms to hold yourself up.',
    'Lean your torso forward about 30 degrees and let your elbows point slightly out.'
  ),
  'back_extension/weighted': ['Hold a weight plate flat against your chest with both arms crossed over it.'],

  /* ---------- Cable machine: shoulders ---------- */
  'cable_station/face_pull': [
    'Pulley between upper-chest and forehead height.',
    'Rope.',
    'Hold one end in each hand, palms facing each other, and step back until your arms are straight and the weight is lifted. One foot in front of the other.',
  ],
  'cable_station/alternating_cable_shoulder_press': [
    'Needs two columns: both pulleys at the bottom, a single handle on each.',
    'Stand midway between them and lift the handles to shoulder height, palms facing forward, elbows under your wrists.',
  ],
  'cable_station/cable_shoulder_press': [
    'Needs two columns: both pulleys at the bottom, a single handle on each.',
    'Stand midway between them and lift the handles to shoulder height, palms facing forward, elbows under your wrists.',
  ],
  'cable_station/seated_cable_shoulder_press': [
    'Needs two columns: both pulleys at the bottom, a single handle on each.',
    'Place an upright bench midway between the columns.',
    'Sit back and lift the handles to shoulder height: upper arms out to the sides, elbows bent to 90 degrees, palms facing forward.',
  ],
  'cable_station/front_cable_raise': ['Pulley at the bottom.', 'Single handle.', 'Take the handle in one hand and face away from the column.', 'Arm straight down in front of your thigh, palm facing the thigh.'],
  'cable_station/cable_seated_lateral_raise': [
    'Needs two columns: both pulleys at the bottom, a single handle on each.',
    'Place a flat bench crossways midway between the columns and sit on its edge, feet in front of your knees.',
    'Bend forward with a flat back until your chest rests on your thighs.',
    'Take the left handle in your right hand and the right handle in your left, the cables crossing under your knees. Arms hang down, palms facing each other, elbows slightly bent.',
  ],
  'cable_station/bent_over_low_pulley_side_lateral': [
    'Pulley at the bottom.',
    'Single handle.',
    'Stand side-on to the column and take the handle with the far hand.',
    'Bend at the hips until your torso is nearly parallel to the floor, knees slightly bent, free hand on your thigh. The working arm hangs straight down.',
  ],
  'cable_station/cable_internal_rotation': [
    'Pulley at the height of your elbow in the position you use: at the bottom if you sit on the floor.',
    'Single handle.',
    'Side-on to the column, take the handle with the hand nearest to it.',
    'Elbow against your side and bent to 90 degrees, forearm pointing toward the pulley.',
  ],
  'cable_station/external_rotation_with_cable': [
    'Pulley at elbow height.',
    'Single handle.',
    'Stand side-on a couple of feet from the column and take the handle with the hand furthest from it.',
    'Elbow pressed to your side (hold a rolled towel there), bent to 90 degrees, hand across your stomach.',
  ],
  'cable_station/cable_rope_rear_delt_rows': instead(
    'Use the low pulley of a seated row station with the rope attached.',
    'Sit as for a seated cable row: feet on the plates, knees slightly bent, back upright.',
    'Overhand grip on the rope, arms straight out level with the floor, elbows turned out.'
  ),
  'cable_station/cable_shrugs': ['Pulley at the bottom.', 'Straight bar.', 'Stand close to the column, facing it, with an overhand grip at shoulder width or slightly wider.', 'Stand tall with straight arms, the bar in front of your thighs.'],
  'cable_station/upright_cable_row': ['Pulley at the bottom.', 'Straight bar.', 'Overhand grip, hands slightly closer than shoulder width.', 'Stand tall close to the column with the bar resting on your thighs.'],

  /* ---------- Cable machine: back ---------- */
  'cable_station/kneeling_high_pulley_row': ['Pulley above head height.', 'Rope.', 'Kneel a couple of feet from the column, facing it, holding the rope with your arms straight.'],
  'cable_station/kneeling_single_arm_high_pulley_row': ['Pulley at the top.', 'Single handle.', 'Kneel facing the column and take the handle in one hand, arm straight, palm facing forward.'],

  /* ---------- Cable machine: arms ---------- */
  'cable_station/cable_hammer_curls_rope_attachment': ['Pulley at the bottom.', 'Rope.', 'Stand facing the column about a foot away.', 'Palms face each other on the rope ends, elbows at your sides.'],
  'cable_station/cable_preacher_curl': [
    'Pulley at the bottom.',
    'Straight bar.',
    'Place a preacher bench about two feet in front of the column, so you sit facing the pulley.',
    'Sit with your armpits over the top of the pad and your upper arms flat on it. Have the bar handed to you. Underhand grip at shoulder width.',
  ],
  'cable_station/high_cable_curls': [
    'Needs two columns: both pulleys above shoulder height, a single handle on each.',
    'Stand midway between them with a handle in each hand, palms up.',
    'Upper arms out to the sides and level with the floor, arms almost straight.',
  ],
  'cable_station/overhead_cable_curl': [
    'Needs two columns: both pulleys set higher than your shoulders, a single handle on each, the same weight on both sides.',
    'Stand midway between them and take the handles underhand (palms up).',
    'Arms straight out to the sides and level with the floor.',
  ],
  'cable_station/lying_cable_curl': [
    'Pulley at the bottom.',
    'Straight bar or EZ bar.',
    'Lie on your back on a mat with your feet flat against the base of the column and your legs straight.',
    'Underhand grip at shoulder width, elbows close to your sides and slightly bent.',
  ],
  'cable_station/lying_close_grip_bar_curl_on_high_pulley': [
    'Pulley at the top (a lat pulldown also works).',
    'Straight bar.',
    'Place a flat bench in front of the column and lie on your back with your head toward the pulley, at the end of the bench.',
    'Underhand grip at about shoulder width, arms straight up toward the pulley.',
  ],
  'cable_station/reverse_cable_curl': ['Pulley at the bottom.', 'Straight bar.', 'Overhand grip (palms down) at shoulder width.', 'Stand tall facing the column, elbows at your sides.'],
  'cable_station/standing_biceps_cable_curl': ['Pulley at the bottom.', 'Straight bar or EZ curl bar.', 'Underhand grip (palms up) at shoulder width.', 'Stand tall facing the column a step back, elbows at your sides.'],
  'cable_station/standing_one_arm_cable_curl': ['Pulley at the bottom.', 'Single handle.', 'Take the handle in one hand, palm facing forward, and stand far enough back that the weight is lifted. Free hand on your hip.', 'Upper arm upright, elbow in.'],
  'cable_station/cable_wrist_curl': [
    'Pulley at the bottom.',
    'Straight bar.',
    'Place a flat bench in front of the column and sit facing it.',
    'Underhand grip, narrow to shoulder width. Rest your forearms on your thighs with your wrists just past your knees, palms up.',
  ],
  'cable_station/seated_two_arm_palms_up_low_pulley_wrist_curl': [
    'Pulley at the bottom.',
    'Straight bar or EZ bar.',
    'Put a bench in front of the column, far enough away that the weight is lifted when the bar is on your thighs.',
    'Sit with your forearms on your thighs, palms up at shoulder width, wrists just past your knees.',
  ],

  /* ---------- Cable machine: hips and legs ---------- */
  'cable_station/cable_deadlifts': [
    'Needs two columns: both pulleys at the bottom, a single handle on each.',
    'Stand midway between them, feet shoulder width apart.',
    'Squat down with a flat back to take a handle in each hand, arms straight by your sides.',
  ],
  'cable_station/cable_hip_adduction': [
    'Pulley at the bottom.',
    'Ankle strap.',
    'Stand side-on to the column and fasten the strap to the ankle nearest it.',
    'Step away sideways into a wide stance and hold the frame for balance.',
  ],
  'cable_station/one_legged_cable_kickback': ['Pulley at the bottom.', 'Ankle strap.', 'Fasten the strap to one ankle, face the column from about two feet away and hold the frame.', 'Knees and hips slightly bent, abs tight.'],
  'cable_station/pull_through': [
    'Pulley at the bottom.',
    'Rope.',
    'Face away from the column, straddle the cable and reach between your legs to hold the rope with both hands.',
    'Walk forward a few feet. Feet wider than your shoulders, knees slightly bent.',
  ],

  /* ---------- Cable machine: abs and trunk ---------- */
  'cable_station/cable_crunch': ['Pulley at the top.', 'Rope.', 'Kneel a foot or two from the column, facing it.', 'Pull the rope down until your hands are beside your face and keep them there. Your hips stay still above your knees.'],
  'cable_station/rope_crunch': ['Pulley at the top.', 'Rope.', 'Kneel 1 to 2 feet in front of the column, facing it.', 'Hold the rope with both hands above your head, torso upright.'],
  'cable_station/kneeling_cable_crunch_with_alternating_oblique_twists': ['Pulley at the top.', 'Rope.', 'Put a mat in front of the column and kneel about two feet back, facing it.', 'Hold the rope behind your head with your hands by your ears.'],
  'cable_station/standing_rope_crunch': ['Pulley at the top.', 'Rope.', 'Stand with your back to the column.', 'Hold the rope with both hands over your shoulders, against your upper chest.'],
  'cable_station/cable_seated_crunch': ['Pulley at the top.', 'Rope.', 'Place a flat bench in front of the column and sit on it with your back to the pulley.', 'Hold the rope ends over your shoulders, palms facing each other.'],
  'cable_station/cable_reverse_crunch': [
    'Pulley at the bottom.',
    'Ankle strap.',
    'Put a mat in front of the column, sit with your feet toward the pulley and fasten the strap round your ankles.',
    'Lie back, lift your legs and bend your knees to 90 degrees. Your shins and the cable should make one line: move the pulley a hole up or down until they do.',
  ],
  'cable_station/bosu_ball_cable_crunch_with_side_bends': [
    'Needs two columns: both pulleys at the lowest setting, a single handle on each.',
    'Place a Bosu ball midway between the columns, dome up.',
    'Lie back over it with the small of your back on the dome and your hips close to the floor without touching it.',
    'Reach back for a handle in each hand, then hold your arms straight out in front between your knees, hands at knee height, feet wide.',
  ],
  'cable_station/cable_russian_twists': [
    'Pulley at mid height.',
    'Single handle.',
    'Lie with your upper back on a stability ball, side-on to the column and about an arm length from it.',
    'Hold the handle in both hands with your arms straight above your chest. Your hands should be level with the pulley: move it up or down until they are.',
  ],
  'cable_station/cable_judo_flip': ['Pulley at the bottom.', 'Rope.', 'Stand side-on to the column in a wide stance and hold the rope with both hands.'],
  'cable_station/one_arm_high_pulley_cable_side_bends': [
    'Pulley at the top.',
    'Single handle.',
    'Stand side-on to the column, reach up with the near hand and take the handle underhand.',
    'Pull it down until your elbow touches your side and the handle is by your shoulder. Hold it there for the whole set.',
  ],
  'cable_station/pallof_press': [
    'Pulley at shoulder height.',
    'Single handle.',
    'Stand side-on to the column, hold the handle in both hands and step away to about an arm length from the pulley, so the weight is lifted.',
    'Feet hip width apart, knees slightly bent, hands at the middle of your chest.',
  ],
  'cable_station/pallof_press_with_rotation': [
    'Pulley at shoulder height.',
    'Single handle.',
    'Stand side-on to the column, take the handle in one hand and step away to about an arm length from the pulley.',
    'Feet hip width apart. Pull the handle to your chest and add the other hand.',
  ],
  'cable_station/standing_cable_lift': [
    'Pulley at the bottom.',
    'Single handle.',
    'Stand side-on to the column, about an arm length away, feet shoulder width apart.',
    'Squat down and hold the handle in both hands with straight arms.',
  ],
  'cable_station/standing_cable_wood_chop': [
    'Pulley at the top.',
    'Single handle.',
    'Stand side-on to the column, about an arm length away, feet shoulder width apart.',
    'Reach up and hold the handle in both hands with straight arms.',
  ],

  /* ---------- Main exercises of the free-weight stations ---------- */
  'bench_press/barbell_bench_press_medium_grip': [
    'Flat bench. Lie with your eyes directly under the bar.',
    'Feet flat on the floor, shoulder blades squeezed together and down, hips on the bench.',
    'Overhand grip a little wider than your shoulders, so your forearms are upright when the bar is on your chest.',
  ],
  'power_rack/barbell_squat': [
    'Duck under the bar and rest it across your upper traps, hands just outside your shoulders.',
    'Stand up to lift it out and take two small steps back.',
    'Feet shoulder width apart, toes turned out slightly.',
  ],
  'dumbbells/dumbbell_bench_press': ['Flat bench.', 'Lie back with the dumbbells beside your chest, palms facing your feet, elbows about 45 degrees out from your sides.', 'Feet flat on the floor, shoulder blades squeezed together.'],
  'pullup_bar/pullups': ['Overhand grip (palms facing away), hands a little wider than your shoulders.'],
  'pullup_bar/chin_up': ['Underhand grip (palms facing you), hands at shoulder width or a little closer.'],
  'pullup_bar/v_bar_pullup': ['Hang a V-handle over the bar, or use the close parallel handles if the bar has them.', 'Palms face each other. Lean back slightly so your chest, not your head, comes up to the handle.'],
  'ez_bar/ez_bar_curl': ['Stand tall with the bar hanging at arm length.', 'Underhand grip on the outer bends of the bar, elbows by your sides.'],
};
