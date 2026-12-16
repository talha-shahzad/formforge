/**
 * Platform: the app is laid out like a gym floor.
 *
 * Dark rubber is the ground you look around on. One birch platform per screen is where you act:
 * it holds that screen's main action and the numbers that go with it. Zone yellow marks what can be
 * pressed and what is selected. Text is line-white paint. Every component reads its colours and type
 * from here; nothing else in the app hard-codes a colour.
 */
export const colors = {
  // Rubber
  bg: '#17191B',
  /** A mat laid on the rubber: cards and list rows. */
  surface: '#1F2225',
  /** A control sitting on a mat. */
  surface2: '#282C30',
  /** The seam between mats. */
  border: '#2F3438',
  /** The outline of a control you can press. */
  line: '#4A4F55',
  /** Below the floor: the tab bar and the backing of photos. */
  pit: '#101213',

  // Line-white paint
  text: '#F2EFE8',
  muted: '#A7ABB0',
  faint: '#9499A0',

  // Zone yellow: pressable and selected
  accent: '#F5C518',
  accentText: '#17191B',
  accentTint: 'rgba(245,197,24,0.10)',

  // Birch platform and the ink printed on it
  platform: '#DDBE92',
  /** The three plies showing at the platform's front edge, top to bottom. */
  platformPly: ['#C19F6E', '#E9D0AB', '#B08E5E'] as const,
  onPlatform: '#17191B',
  onPlatformMuted: '#4D3F2B',
  onPlatformDanger: '#8E1B16',
  /** A flat patch on the birch, for a tag. */
  platformShade: 'rgba(23,25,27,0.12)',

  // States
  good: '#46C98B',
  /** Orange, kept well away from zone yellow so a caution never reads as a button. */
  warn: '#F28C28',
  warnTint: 'rgba(242,140,40,0.12)',
  danger: '#F0554E',
  onDanger: '#17191B',
  blue: '#7FB2E5',

  /** Muscles doing most of the work, and those assisting. */
  muscleMain: '#F0412B',
  muscleAssist: '#FF8C1A',

  /** Backing behind a photo while it loads, or behind a drawing. */
  well: '#101213',
  /** Label backing laid over a photo or the 3D view. */
  scrim: 'rgba(16,18,19,0.78)',

  /** The body silhouette in the muscle maps: resting muscle and its outline. */
  figure: '#2F3438',
  figureLine: '#4A4F55',

  /** The 3D view: backdrop, floor disc, and the two grid line tones. */
  stage: '#121416',
  stageFloor: '#1B1E21',
  stageGrid: '#3A3F45',
  stageGridFaint: '#272B2F',
  /** The 3D figure: its body, lit like a shop mannequin, and its shorts. */
  mannequin: '#D3D5D9',
  mannequinShorts: '#23272C',
} as const;

/** Floor markings are square. Nothing in the app is a pill. */
export const radius = { sm: 3, md: 4, lg: 6, xl: 8 } as const;
/** A sawn board has square corners; only its top is eased. */
export const board = { top: 6, bottom: 1, ply: 4 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
/** Smallest height of anything you can press: Android asks for 48, iPhone for 44. */
export const touch = 48;

/** Loaded in the root layout from assets/fonts. Each weight is its own family so Android picks the right file. */
export const fonts = { display: 'BarlowCondensed-SemiBold', displayBold: 'BarlowCondensed-Bold' } as const;

const caps = { textTransform: 'uppercase' as const, includeFontPadding: false };
const figures = { fontVariant: ['tabular-nums' as const] };

/**
 * A short ladder: display type in four sizes (40, 26, 20, 15), reading text in two (15, 13).
 * Rank comes from weight and capitals. Headings, buttons, chips and every number are Barlow
 * Condensed; sentences are the phone's own typeface.
 */
export const type = {
  /** The name of a top-level screen. */
  title: { fontFamily: fonts.displayBold, fontSize: 40, lineHeight: 42, letterSpacing: 0.4, color: colors.text, ...caps },
  h1: { fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 28, letterSpacing: 0.3, color: colors.text, ...caps },
  h2: { fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 28, letterSpacing: 0.3, color: colors.text, ...caps },
  /** The title lettered on the platform: larger than any section heading. */
  board: { fontSize: 32, lineHeight: 34 },
  h3: { fontFamily: fonts.display, fontSize: 20, lineHeight: 23, letterSpacing: 0.4, color: colors.text, ...caps },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  small: { fontSize: 13, lineHeight: 18, color: colors.muted },
  /** Names a field or a cell. */
  label: { fontFamily: fonts.display, fontSize: 15, lineHeight: 17, letterSpacing: 1, color: colors.muted, ...caps },
  button: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 23, letterSpacing: 0.8, ...caps },
  /** A weight, a count, a time: always in fixed-width figures so columns hold still. */
  num: { fontFamily: fonts.displayBold, fontSize: 26, lineHeight: 28, letterSpacing: 0.2, color: colors.text, ...caps, ...figures },
  numLarge: { fontFamily: fonts.displayBold, fontSize: 40, lineHeight: 42, color: colors.text, includeFontPadding: false, ...figures },
};
