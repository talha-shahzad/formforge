export type MuscleId =
  | 'chest'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'lats'
  | 'upper_back'
  | 'traps'
  | 'lower_back'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves'
  | 'adductors'
  | 'abductors'
  | 'cardio';

export type MuscleInfo = {
  id: MuscleId;
  name: string;
  /** Hours for accumulated fatigue to halve. Bigger muscles recover slower. */
  halfLifeHours: number;
};

export const MUSCLES: Record<MuscleId, MuscleInfo> = {
  chest: { id: 'chest', name: 'Chest', halfLifeHours: 28 },
  front_delts: { id: 'front_delts', name: 'Front delts', halfLifeHours: 20 },
  side_delts: { id: 'side_delts', name: 'Side delts', halfLifeHours: 18 },
  rear_delts: { id: 'rear_delts', name: 'Rear delts', halfLifeHours: 18 },
  biceps: { id: 'biceps', name: 'Biceps', halfLifeHours: 20 },
  triceps: { id: 'triceps', name: 'Triceps', halfLifeHours: 20 },
  forearms: { id: 'forearms', name: 'Forearms', halfLifeHours: 16 },
  lats: { id: 'lats', name: 'Lats', halfLifeHours: 28 },
  upper_back: { id: 'upper_back', name: 'Upper back', halfLifeHours: 26 },
  traps: { id: 'traps', name: 'Traps', halfLifeHours: 22 },
  lower_back: { id: 'lower_back', name: 'Lower back', halfLifeHours: 32 },
  abs: { id: 'abs', name: 'Abs', halfLifeHours: 16 },
  obliques: { id: 'obliques', name: 'Obliques', halfLifeHours: 16 },
  glutes: { id: 'glutes', name: 'Glutes', halfLifeHours: 30 },
  quads: { id: 'quads', name: 'Quads', halfLifeHours: 32 },
  hamstrings: { id: 'hamstrings', name: 'Hamstrings', halfLifeHours: 32 },
  calves: { id: 'calves', name: 'Calves', halfLifeHours: 18 },
  adductors: { id: 'adductors', name: 'Adductors', halfLifeHours: 26 },
  abductors: { id: 'abductors', name: 'Abductors', halfLifeHours: 24 },
  cardio: { id: 'cardio', name: 'Cardio', halfLifeHours: 12 },
};

export const MUSCLE_LIST = Object.values(MUSCLES).filter((m) => m.id !== 'cardio');
