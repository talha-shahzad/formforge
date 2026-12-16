import type { MuscleId } from '@/data/muscles';

/**
 * The body map's drawing: one half of a standing figure, front and back, in a 160 x 352 box with
 * the midline at x = 80. BodyMap mirrors every path about the midline, so each shape is drawn once.
 *
 * `BASE` is the silhouette. `FRONT` and `BACK` are the muscles laid over it, in drawing order.
 */
export const BOX = { width: 160, height: 352, mid: 80 };

/** Head, as an ellipse: centre x, centre y, x radius, y radius. */
export const HEAD = { cx: 80, cy: 23, rx: 14, ry: 18 };

/** Silhouette, one half: torso with neck, arm with hand, leg with foot. */
export const BASE: string[] = [
  'M79 38 L87 38 L87 50 C94 53 100 55 104 57 L108 94 C107 112 100 134 101 150 C102 162 106 170 107 180 L107 194 L79 194 Z',
  'M104 57 C116 55 126 63 127 77 L129 104 L128 130 C132 140 134 160 133 184 C135 192 134 202 129 206 C125 207 123 202 124 194 L125 184 C122 168 117 150 114 134 C111 120 109 106 108 94 C106 82 105 70 104 57 Z',
  'M79 190 L107 180 C111 200 110 232 104 258 C107 270 107 290 102 310 C100 318 99 324 99 330 L104 340 C104 344 100 346 94 346 L87 346 C85 340 88 334 90 328 C88 310 85 290 87 262 C85 244 82 220 81 198 L79 198 Z',
];

export type MuscleShape = { id: MuscleId; d: string };

const DELT_FRONT = 'M104 58 C109 56 115 58 118 63 C119 74 117 86 113 96 C109 90 106 80 104 70 Z';
const DELT_SIDE = 'M118 63 C123 66 126 72 126 80 C124 88 120 94 113 96 C117 86 119 74 118 63 Z';
const UPPER_ARM = 'M110 98 C114 95 121 96 125 100 C128 110 128 122 126 131 C122 135 117 135 114 132 C111 122 109 108 110 98 Z';
const FOREARM = 'M115 137 C119 139 124 138 128 134 C131 146 133 166 132 183 L126 184 C123 170 118 152 115 137 Z';

export const FRONT: MuscleShape[] = [
  { id: 'traps', d: 'M88 49 C94 52 99 54 103 57 C98 59 93 60 89 60 Z' },
  { id: 'front_delts', d: DELT_FRONT },
  { id: 'side_delts', d: DELT_SIDE },
  { id: 'chest', d: 'M82 62 L102 60 C105 68 106 78 103 90 C98 100 88 104 82 102 Z' },
  { id: 'abs', d: 'M82 107 C86 106 90 106 93 108 C94 130 93 156 90 176 C87 180 84 182 82 183 Z' },
  { id: 'obliques', d: 'M95 109 C100 110 104 112 106 116 C104 132 100 148 102 164 C101 170 97 175 92 176 C95 154 96 130 95 109 Z' },
  { id: 'biceps', d: UPPER_ARM },
  { id: 'forearms', d: FOREARM },
  { id: 'quads', d: 'M92 193 C96 190 100 186 101 182 C103 192 105 202 106 212 C108 228 107 244 103 256 C99 262 92 262 89 257 C90 240 91 216 92 193 Z' },
  { id: 'adductors', d: 'M82 194 C85 192 88 192 91 193 C90 208 90 224 90 240 C86 230 83 214 82 200 Z' },
  { id: 'abductors', d: 'M102 172 C105 173 107 176 108 182 C109 192 108 202 106 210 C103 202 101 190 101 180 Z' },
];

/** The lines across the abdominal wall, drawn over the abs in the gap colour. Not mirrored: they span both halves. */
export const ABS_LINES = 'M69 123 H91 M69 139 H91 M70 155 H90';

export const BACK: MuscleShape[] = [
  { id: 'traps', d: 'M81 44 L87 49 C94 52 99 54 103 57 C98 61 93 66 90 73 C87 86 84 98 81 108 Z' },
  { id: 'rear_delts', d: DELT_FRONT },
  { id: 'side_delts', d: DELT_SIDE },
  { id: 'upper_back', d: 'M91 74 C95 67 100 62 103 60 C105 70 107 82 108 92 C101 95 94 94 87 91 C88 85 89 79 91 74 Z' },
  { id: 'lats', d: 'M87 93 C94 96 101 97 108 94 C107 112 102 132 96 150 C92 155 88 157 85 157 C85 136 86 114 87 93 Z' },
  { id: 'lower_back', d: 'M82 110 C83 106 85 100 86 96 C85 116 85 138 85 158 C89 160 92 165 92 172 C89 176 85 178 82 179 Z' },
  { id: 'triceps', d: UPPER_ARM },
  { id: 'forearms', d: FOREARM },
  { id: 'abductors', d: 'M94 162 C100 162 105 166 107 174 C102 172 97 173 93 176 C93 171 93 166 94 162 Z' },
  { id: 'glutes', d: 'M82 180 C89 175 99 174 106 178 C110 188 109 200 104 207 C97 213 87 213 82 208 Z' },
  { id: 'hamstrings', d: 'M83 214 C90 217 99 214 105 209 C108 226 107 244 103 258 C98 262 91 262 88 258 C85 244 83 230 83 214 Z' },
  { id: 'calves', d: 'M88 266 C93 262 100 263 104 269 C106 283 104 297 100 308 C97 313 93 313 91 308 C88 296 86 280 88 266 Z' },
];
