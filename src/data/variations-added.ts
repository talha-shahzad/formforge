import type { Variation } from './variation-types';

/**
 * Grips for the machines whose only exercise comes from the database (generated-variations.ts).
 * These are listed after the database's exercise, so that one stays the machine's main exercise.
 * Photos are the main exercise's, and each entry says how its grip differs from them.
 */
export const ADDED_VARIATIONS: Record<string, Variation[]> = {
  row_machine: [
    {
      id: 'overhand',
      name: 'Overhand grip',
      title: 'Overhand Machine Row',
      source: 'Leverage_Iso_Row',
      photoNote: 'The photos show the vertical handles. This variation uses the horizontal handles, palms down.',
      equipment: 'Row machine, horizontal handles',
      focus: 'Palms face down on the horizontal handles, which sends the elbows out to the sides: more upper back and rear delts, less lats.',
      steps: [
        'Sit with your chest on the pad and take the horizontal handles with your palms down, arms straight.',
        'Pull both handles back with your elbows travelling out to the sides, level with your hands.',
        'Squeeze your shoulder blades together for one second with your chest still on the pad.',
        'Let your arms straighten slowly and your shoulder blades spread apart.',
      ],
      primary: ['upper_back', 'rear_delts'],
      secondary: ['lats', 'biceps', 'traps'],
      rig: { motion: 'none' },
    },
    {
      id: 'one_arm',
      name: 'One arm',
      title: 'One-Arm Machine Row',
      source: 'Leverage_Iso_Row',
      photoNote: 'The photos show both arms working. Here one arm rows while the other hand holds the frame.',
      equipment: 'Row machine, one handle',
      focus: 'One arm rows at a time, which allows a longer pull and stops the stronger side from doing the work for the weaker one.',
      steps: [
        'Sit with your chest on the pad, one hand on its handle with the arm straight, the other hand holding the frame or the chest pad.',
        'Pull the handle back until your elbow passes your side, without turning your chest away from the pad.',
        'Squeeze for one second, then let the arm straighten slowly.',
        'Finish the reps, then change arms.',
      ],
      primary: ['upper_back', 'lats'],
      secondary: ['biceps', 'rear_delts'],
      rig: { motion: 'none' },
    },
  ],
  high_row_machine: [
    {
      id: 'underhand',
      name: 'Underhand grip',
      title: 'Underhand Machine High Row',
      source: 'Leverage_High_Row',
      photoNote: 'The photos show an overhand grip. Here the palms face you.',
      equipment: 'High row machine, palms facing you',
      focus: 'Palms face you, which keeps the elbows tight to the ribs and gives the lats and biceps a larger share of the work.',
      steps: [
        'Sit with your thighs under the pad and take the handles from below, palms facing you, arms straight.',
        'Pull the handles down toward the sides of your chest, elbows brushing your ribs.',
        'Squeeze for one second with your chest up.',
        'Let your arms rise slowly until they are straight and your lats are stretched.',
      ],
      primary: ['lats'],
      secondary: ['biceps', 'upper_back', 'rear_delts'],
      rig: { motion: 'none' },
    },
    {
      id: 'one_arm',
      name: 'One arm',
      title: 'One-Arm Machine High Row',
      source: 'Leverage_High_Row',
      photoNote: 'The photos show both arms working. Here one arm pulls while the other hand holds the frame.',
      equipment: 'High row machine, one handle',
      focus: 'One arm pulls at a time, which lets the elbow travel further down and back and evens out the two sides.',
      steps: [
        'Sit with your thighs under the pad, one hand on its handle with the arm straight, the other hand holding the frame.',
        'Pull the handle down and back until your elbow reaches your ribs, without twisting your trunk.',
        'Squeeze for one second, then let the arm rise slowly until it is straight.',
        'Finish the reps, then change arms.',
      ],
      primary: ['lats'],
      secondary: ['biceps', 'upper_back', 'rear_delts'],
      rig: { motion: 'none' },
    },
  ],
};
