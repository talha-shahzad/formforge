import { exerciseName, variationsFor } from './catalog';
import { AREAS, GROUP_DEFS, type AreaId } from './generated-groups';
import { MACHINES } from './machines';
import type { MuscleId } from './muscles';
import type { Variation } from './variation-types';

/**
 * The same movement with other equipment.
 *
 * Every exercise belongs to one station (a machine, the dumbbell rack, the floor). Each station is
 * one kind of equipment, and scripts/build-groups.mjs sorts every exercise into a movement such as
 * "Shoulder press". Together those answer: what else can I do this with?
 */

export type GearId = 'bodyweight' | 'dumbbell' | 'barbell' | 'smith' | 'cable' | 'machine' | 'kettlebell' | 'band' | 'bar' | 'kit';

/** `name` labels a filter or a heading; `using` finishes the sentence "Built for ...". */
export const GEAR: Record<GearId, { name: string; using: string }> = {
  bodyweight: { name: 'No equipment', using: 'no equipment' },
  dumbbell: { name: 'Dumbbells', using: 'dumbbells' },
  barbell: { name: 'Barbell', using: 'a barbell' },
  smith: { name: 'Smith machine', using: 'a Smith machine' },
  cable: { name: 'Cables', using: 'cables' },
  machine: { name: 'Machines', using: 'machines' },
  kettlebell: { name: 'Kettlebell', using: 'a kettlebell' },
  band: { name: 'Bands', using: 'bands' },
  bar: { name: 'Pull-up & dip bars', using: 'a pull-up or dip bar' },
  kit: { name: 'Small kit', using: 'small kit' },
};

/** Least equipment first: what you can do at home leads. */
export const GEAR_ORDER: GearId[] = ['bodyweight', 'dumbbell', 'barbell', 'smith', 'cable', 'machine', 'kettlebell', 'band', 'bar', 'kit'];

/** Stations that are not a single-purpose machine. Anything not listed here is a machine. */
const STATION_GEAR: Record<string, GearId> = {
  smith_machine: 'smith',
  lat_pulldown: 'cable',
  seated_row: 'cable',
  triceps_pushdown: 'cable',
  cable_crossover: 'cable',
  cable_station: 'cable',
  bench_press: 'barbell',
  power_rack: 'barbell',
  barbell: 'barbell',
  lifting_platform: 'barbell',
  ez_bar: 'barbell',
  trap_bar: 'barbell',
  tbar_row: 'barbell',
  dumbbells: 'dumbbell',
  kettlebells: 'kettlebell',
  resistance_bands: 'band',
  bodyweight: 'bodyweight',
  pullup_bar: 'bar',
  dip_station: 'bar',
  medicine_ball: 'kit',
  stability_ball: 'kit',
  ab_wheel: 'kit',
  weight_plate: 'kit',
  suspension_trainer: 'kit',
  plyo_box: 'kit',
  jump_rope: 'kit',
  sled: 'kit',
  battle_ropes: 'kit',
};

export const gearOf = (machineId: string): GearId => STATION_GEAR[machineId] ?? 'machine';

/** Machines whose only exercise has no database entry, so the generated groups cannot place it. */
const STATION_GROUP: Record<string, string> = { lateral_raise_machine: 'lateral_raise' };

/** One exercise at one station: a way to do a movement. */
export type Way = {
  /** `station|exercise`, unique across the app. */
  key: string;
  machineId: string;
  variation: Variation;
  name: string;
  /** The name in lower case, for searching. */
  search: string;
  gear: GearId;
  groupId: string | null;
  /** Position within its movement: 0 is the most standard exercise. */
  rank: number;
};

export type Group = {
  id: string;
  name: string;
  area: AreaId;
  /** Most standard first. */
  ways: Way[];
  /** The kinds of equipment it can be done with, in GEAR_ORDER. */
  gears: GearId[];
  /** The one or two muscles most of its exercises work. */
  muscles: MuscleId[];
};

export { AREAS, type AreaId };

export const wayKey = (machineId: string, variationId: string) => `${machineId}|${variationId}`;

type Index = { groups: Group[]; byId: Map<string, Group>; byKey: Map<string, Way> };
let index: Index | null = null;

/** Built on first use, once: a single pass over the catalog. */
function load(): Index {
  if (index) return index;
  const place = new Map<string, { groupId: string; rank: number }>();
  for (const def of GROUP_DEFS) def.members.forEach((source, rank) => place.set(source, { groupId: def.id, rank }));

  const byKey = new Map<string, Way>();
  const waysOf = new Map<string, Way[]>();
  for (const machine of MACHINES) {
    const list = variationsFor(machine.id);
    const gear = gearOf(machine.id);
    // On a single-purpose machine, an exercise the database does not list belongs with the machine's main one.
    const own = machine.multi ? undefined : STATION_GROUP[machine.id] ?? list.map((v) => (v.source ? place.get(v.source)?.groupId : undefined)).find(Boolean);
    for (const variation of list) {
      const placed = variation.source ? place.get(variation.source) : undefined;
      const groupId = placed?.groupId ?? own ?? null;
      const name = exerciseName(variation);
      const way: Way = { key: wayKey(machine.id, variation.id), machineId: machine.id, variation, name, search: name.toLowerCase(), gear, groupId, rank: placed?.rank ?? 0.5 };
      byKey.set(way.key, way);
      if (groupId) waysOf.set(groupId, [...(waysOf.get(groupId) ?? []), way]);
    }
  }

  const groups: Group[] = [];
  for (const def of GROUP_DEFS) {
    const ways = (waysOf.get(def.id) ?? []).sort((a, b) => a.rank - b.rank);
    if (!ways.length) continue;
    const count = new Map<MuscleId, number>();
    for (const w of ways) {
      const main = w.variation.primary[0];
      if (main) count.set(main, (count.get(main) ?? 0) + 1);
    }
    const muscles = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m).slice(0, 2);
    groups.push({ id: def.id, name: def.name, area: def.area, ways, gears: GEAR_ORDER.filter((g) => ways.some((w) => w.gear === g)), muscles });
  }
  index = { groups, byId: new Map(groups.map((g) => [g.id, g])), byKey };
  return index;
}

export const allGroups = (): Group[] => load().groups;
export const groupById = (id: string | null | undefined): Group | undefined => (id ? load().byId.get(id) : undefined);

/** The way a station's exercise is done. With no exercise named, the station's main one. */
export function wayOf(machineId: string, variationId?: string | null): Way | undefined {
  const id = variationId ?? variationsFor(machineId)[0]?.id;
  return id ? load().byKey.get(wayKey(machineId, id)) : undefined;
}

/** The most standard exercise for each kind of equipment, least equipment first. */
export function bestPerGear(ways: Way[], skip?: GearId): Way[] {
  const out: Way[] = [];
  // The same exercise can be filed at two stations (pull-ups on the bar and on the assisted machine): list it once.
  const listed = new Set<string>();
  for (const gear of GEAR_ORDER) {
    if (gear === skip) continue;
    const best = ways.find((w) => w.gear === gear && !listed.has(w.variation.source ?? w.key));
    if (!best) continue;
    listed.add(best.variation.source ?? best.key);
    out.push(best);
  }
  return out;
}

export type Alternatives = {
  /** The movement they share. Null when the exercise belongs to none, or nothing else does it. */
  group: Group | null;
  /** One exercise per other kind of equipment. */
  ways: Way[];
  /** True when the list is the same movement; false when it is other movements for the same main muscle. */
  sameMovement: boolean;
};

/**
 * What to do instead when this station is taken or you do not have it: the same movement with each
 * other kind of equipment. A movement only one kind of equipment can do (a leg extension) falls back
 * to the most standard exercises for the same main muscle.
 */
export function alternativesFor(machineId: string, variationId?: string | null): Alternatives {
  const way = wayOf(machineId, variationId);
  if (!way) return { group: null, ways: [], sameMovement: true };
  const group = groupById(way.groupId);
  const same = group ? bestPerGear(group.ways, way.gear) : [];
  if (same.length) return { group: group ?? null, ways: same, sameMovement: true };

  const muscle = way.variation.primary[0];
  if (!muscle || muscle === 'cardio') return { group: group ?? null, ways: [], sameMovement: true };
  const pool = load()
    .groups.filter((g) => g.id !== way.groupId)
    .flatMap((g) => g.ways.filter((w) => w.variation.primary[0] === muscle))
    .sort((a, b) => a.rank - b.rank);
  return { group: group ?? null, ways: bestPerGear(pool, way.gear), sameMovement: false };
}
