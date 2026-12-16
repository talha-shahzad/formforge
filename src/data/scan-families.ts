import type { Family } from '@/lib/scan-score';

/**
 * Stations a photo cannot reliably tell apart. Recognition scores each group as one, names its
 * likeliest member and offers the others beside it.
 *
 * `sameObject` marks a group that is one physical thing under several names: any cable tower does
 * pushdowns, crossovers and everything else on the cable machine, so a gym scan that sees one adds
 * all of them. The other groups are different equipment that only looks similar.
 *
 * A group's score is the sum of its members'. These groups were compared with narrower ones
 * (rows without the T-bar, leg curls without the leg extension, and so on) on 30 real gym photos
 * and 126 of the app's own: these named the right group first more often on both (57% against 53%,
 * and 62% against 60%). Measure with scripts/scan-eval.mjs before changing them.
 */
export const SCAN_FAMILIES: Family[] = [
  { ids: ['cable_station', 'cable_crossover', 'triceps_pushdown'], sameObject: true },
  { ids: ['seated_row', 'row_machine', 'tbar_row'] },
  { ids: ['lat_pulldown', 'high_row_machine'] },
  { ids: ['smith_machine', 'power_rack', 'bench_press'] },
  { ids: ['chest_press', 'incline_press'] },
  { ids: ['pec_deck', 'rear_delt_fly'] },
  { ids: ['hip_abduction', 'hip_adduction'] },
  { ids: ['seated_leg_curl', 'lying_leg_curl', 'standing_leg_curl', 'leg_extension'] },
  { ids: ['calf_raise', 'seated_calf_raise'] },
  { ids: ['stationary_bike', 'recumbent_bike'] },
  { ids: ['barbell', 'lifting_platform'] },
  { ids: ['back_extension', 'ghd', 'reverse_hyper'] },
  { ids: ['preacher_curl_machine', 'ez_bar', 'triceps_machine'] },
];
