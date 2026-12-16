/**
 * Gym words, in plain language. Shown on the Gym words screen, and the first few under the set
 * logger in simple mode.
 */
export type Term = { word: string; means: string };

export const GLOSSARY: Term[] = [
  { word: 'Rep', means: 'One full movement: down and up, or out and back. Short for repetition.' },
  { word: 'Set', means: 'A group of reps done without stopping. "3 sets of 12" means 12 reps, a rest, 12 more, a rest, and 12 more.' },
  { word: 'Rest', means: 'The pause between sets, usually one to three minutes. The muscle needs it to do the next set well.' },
  { word: 'Weight stack', means: 'The column of flat plates on a machine. A pin chooses how many of them you lift.' },
  { word: 'Pin', means: 'The metal peg you push into the weight stack. The lower it goes, the heavier the lift.' },
  { word: 'Plate', means: 'A round weight that slides onto a bar or onto the pegs of a machine.' },
  { word: 'Plate loaded', means: 'A machine with no weight stack: you add plates to it yourself.' },
  { word: 'Free weight', means: 'A dumbbell, barbell or kettlebell: a weight nothing guides, so you balance it yourself.' },
  { word: 'Form', means: 'How cleanly you do the movement. Good form means the right muscle does the work and the joints stay in a safe line.' },
  { word: 'Range of motion', means: 'How far the weight travels in one rep, from the start position to the end position.' },
  { word: 'Warm-up set', means: 'An easy set with a light weight before the real ones, to prepare the muscle and the joint.' },
  { word: 'Grip', means: 'How the hands hold the bar. Overhand: knuckles up. Underhand: palms up. Neutral: palms facing each other.' },
  { word: 'Stance', means: 'Where the feet are: how far apart, and how far the toes turn out.' },
  { word: 'Tempo', means: 'How fast you move. "Three seconds down" means lowering the weight to a slow count of three.' },
  { word: 'Effort (RPE)', means: 'How hard a set felt, from 1 to 10. A 10 means you could not have done one more rep; an 8 means you had two left.' },
  { word: 'Failure', means: 'The point where you cannot finish another rep with good form. Beginners do not need to reach it.' },
  { word: 'Compound', means: 'An exercise that moves more than one joint, such as a squat or a row. It works several muscles at once.' },
  { word: 'Isolation', means: 'An exercise that moves one joint, such as a curl. It works mainly one muscle.' },
  { word: 'Progression', means: 'Doing a little more over time: a rep more, then a step more weight. It is what makes you stronger.' },
  { word: 'One-rep max', means: 'The most weight you could lift once. The app estimates it from your sets; you never need to test it.' },
  { word: 'Deload', means: 'A planned step back: about a tenth less weight for a session, after missing your reps twice.' },
  { word: 'Spotter', means: 'A person who stands ready to help with a heavy free-weight lift if you cannot finish it.' },
  { word: 'Superset', means: 'Two different exercises done back to back with no rest between them.' },
];
