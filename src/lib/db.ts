import type { SQLiteDatabase } from 'expo-sqlite';

export const DB_NAME = 'formforge.db';

export type SessionRow = {
  id: number;
  started_at: number;
  ended_at: number | null;
  title: string | null;
  plan: string | null; // JSON WorkoutPlan, when the session was started from the builder
};

export type SetRow = {
  id: number;
  session_id: number;
  machine_id: string;
  /** Which exercise on the machine. Null on sets logged before exercises were tracked: they count as its main one. */
  variation_id: string | null;
  weight: number; // kg (or assistance kg for assisted machines)
  reps: number;
  rpe: number | null;
  created_at: number;
};

export type GymProfileRow = {
  id: number;
  name: string;
  machine_ids: string; // JSON string[]
  created_at: number;
  is_active: number;
};

export type ReferenceImageRow = {
  id: number;
  machine_id: string;
  embedding: string; // JSON number[]
  created_at: number;
};

export async function migrate(db: SQLiteDatabase) {
  const VERSION = 4;
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= VERSION) return;
  if (current === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY NOT NULL,
        started_at INTEGER NOT NULL,
        ended_at INTEGER,
        title TEXT,
        plan TEXT
      );
      CREATE TABLE IF NOT EXISTS sets (
        id INTEGER PRIMARY KEY NOT NULL,
        session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        machine_id TEXT NOT NULL,
        weight REAL NOT NULL,
        reps INTEGER NOT NULL,
        rpe REAL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sets_machine ON sets(machine_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_sets_session ON sets(session_id);
      CREATE TABLE IF NOT EXISTS gym_profiles (
        id INTEGER PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        machine_ids TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS reference_images (
        id INTEGER PRIMARY KEY NOT NULL,
        machine_id TEXT NOT NULL,
        embedding TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_ref_machine ON reference_images(machine_id);
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
  }
  if (current < 2) {
    const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(sets)');
    if (!columns.some((c) => c.name === 'variation_id')) await db.execAsync('ALTER TABLE sets ADD COLUMN variation_id TEXT');
  }
  if (current > 0 && current < 3) {
    // Version 3 changed the recognition model. Reference photos are stored as that model's numbers,
    // so the ones taught before it mean nothing to the new one and have to be taught again.
    await db.execAsync('DELETE FROM reference_images');
  }
  if (current < 4) {
    // The week planner: one planned workout per calendar date, so one week never leaks into the next.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS day_plans (
        date TEXT PRIMARY KEY NOT NULL,
        plan TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
  }
  await db.execAsync(`PRAGMA user_version = ${VERSION}`);
}

/* ---------- Planned days ---------- */

export type DayPlanRow = { date: string; plan: string; updated_at: number };

/** Planned days from one date to another, both included, as YYYY-MM-DD. */
export async function getDayPlanRows(db: SQLiteDatabase, from: string, to: string) {
  return db.getAllAsync<DayPlanRow>('SELECT * FROM day_plans WHERE date >= ? AND date <= ? ORDER BY date', from, to);
}

export async function putDayPlan(db: SQLiteDatabase, date: string, plan: unknown) {
  await db.runAsync('INSERT INTO day_plans (date, plan, updated_at) VALUES (?, ?, ?) ON CONFLICT(date) DO UPDATE SET plan = excluded.plan, updated_at = excluded.updated_at', date, JSON.stringify(plan), Date.now());
}

export async function deleteDayPlan(db: SQLiteDatabase, date: string) {
  await db.runAsync('DELETE FROM day_plans WHERE date = ?', date);
}

/** Every set logged between two moments, oldest first. */
export async function getSetsBetween(db: SQLiteDatabase, fromMs: number, toMs: number) {
  return db.getAllAsync<SetRow>('SELECT * FROM sets WHERE created_at >= ? AND created_at < ? ORDER BY created_at ASC', fromMs, toMs);
}

/* ---------- Sessions & sets ---------- */

export async function getOpenSession(db: SQLiteDatabase) {
  return db.getFirstAsync<SessionRow>('SELECT * FROM sessions WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1');
}

export async function startSession(db: SQLiteDatabase, title?: string, plan?: unknown) {
  const open = await getOpenSession(db);
  if (open) return open;
  const now = Date.now();
  const res = await db.runAsync('INSERT INTO sessions (started_at, title, plan) VALUES (?, ?, ?)', now, title ?? null, plan ? JSON.stringify(plan) : null);
  return (await db.getFirstAsync<SessionRow>('SELECT * FROM sessions WHERE id = ?', res.lastInsertRowId))!;
}

/** Replaces the plan of a workout in progress, after an exercise in it is swapped. */
export async function setSessionPlan(db: SQLiteDatabase, id: number, plan: unknown) {
  await db.runAsync('UPDATE sessions SET plan = ? WHERE id = ?', JSON.stringify(plan), id);
}

export async function finishSession(db: SQLiteDatabase, id: number) {
  const count = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM sets WHERE session_id = ?', id);
  if (!count || count.c === 0) {
    await db.runAsync('DELETE FROM sessions WHERE id = ?', id);
    return;
  }
  await db.runAsync('UPDATE sessions SET ended_at = ? WHERE id = ?', Date.now(), id);
}

export async function logSet(db: SQLiteDatabase, sessionId: number, machineId: string, weight: number, reps: number, rpe: number | null, variationId: string | null = null) {
  const res = await db.runAsync(
    'INSERT INTO sets (session_id, machine_id, variation_id, weight, reps, rpe, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    sessionId,
    machineId,
    variationId,
    weight,
    reps,
    rpe,
    Date.now()
  );
  return res.lastInsertRowId;
}

export async function deleteSet(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM sets WHERE id = ?', id);
}

export async function getSetsForSession(db: SQLiteDatabase, sessionId: number) {
  return db.getAllAsync<SetRow>('SELECT * FROM sets WHERE session_id = ? ORDER BY created_at ASC', sessionId);
}

export async function getSetsForMachine(db: SQLiteDatabase, machineId: string, limit = 200) {
  return db.getAllAsync<SetRow>('SELECT * FROM sets WHERE machine_id = ? ORDER BY created_at DESC LIMIT ?', machineId, limit);
}

export async function getRecentSets(db: SQLiteDatabase, sinceMs: number) {
  return db.getAllAsync<SetRow>('SELECT * FROM sets WHERE created_at >= ? ORDER BY created_at DESC', sinceMs);
}

export async function getSessions(db: SQLiteDatabase, limit = 60) {
  return db.getAllAsync<SessionRow & { set_count: number; volume: number }>(
    `SELECT s.*, COUNT(t.id) as set_count, COALESCE(SUM(t.weight * t.reps), 0) as volume
     FROM sessions s LEFT JOIN sets t ON t.session_id = s.id
     WHERE s.ended_at IS NOT NULL
     GROUP BY s.id ORDER BY s.started_at DESC LIMIT ?`,
    limit
  );
}

export async function getSession(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<SessionRow>('SELECT * FROM sessions WHERE id = ?', id);
}

export async function deleteSession(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM sets WHERE session_id = ?', id);
  await db.runAsync('DELETE FROM sessions WHERE id = ?', id);
}

export async function getMachineLastTrained(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<{ machine_id: string; last: number }>('SELECT machine_id, MAX(created_at) as last FROM sets GROUP BY machine_id');
  return Object.fromEntries(rows.map((r) => [r.machine_id, r.last])) as Record<string, number>;
}

/* ---------- Gym profiles ---------- */

export async function getGymProfiles(db: SQLiteDatabase) {
  return db.getAllAsync<GymProfileRow>('SELECT * FROM gym_profiles ORDER BY is_active DESC, created_at DESC');
}

export async function getActiveGym(db: SQLiteDatabase) {
  return db.getFirstAsync<GymProfileRow>('SELECT * FROM gym_profiles WHERE is_active = 1 LIMIT 1');
}

export async function saveGymProfile(db: SQLiteDatabase, name: string, machineIds: string[]) {
  await db.runAsync('UPDATE gym_profiles SET is_active = 0');
  const res = await db.runAsync('INSERT INTO gym_profiles (name, machine_ids, created_at, is_active) VALUES (?, ?, ?, 1)', name, JSON.stringify(machineIds), Date.now());
  return res.lastInsertRowId;
}

export async function setActiveGym(db: SQLiteDatabase, id: number) {
  await db.runAsync('UPDATE gym_profiles SET is_active = CASE WHEN id = ? THEN 1 ELSE 0 END', id);
}

export async function deleteGymProfile(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM gym_profiles WHERE id = ?', id);
}

/* ---------- Reference images (teach the recogniser) ---------- */

export async function getReferenceEmbeddings(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<ReferenceImageRow>('SELECT * FROM reference_images');
  return rows.map((r) => ({ machineId: r.machine_id, embedding: JSON.parse(r.embedding) as number[] }));
}

export async function addReferenceEmbedding(db: SQLiteDatabase, machineId: string, embedding: number[]) {
  // Keep at most 8 references per machine; drop the oldest.
  await db.runAsync('INSERT INTO reference_images (machine_id, embedding, created_at) VALUES (?, ?, ?)', machineId, JSON.stringify(embedding), Date.now());
  await db.runAsync(
    `DELETE FROM reference_images WHERE machine_id = ? AND id NOT IN (
       SELECT id FROM reference_images WHERE machine_id = ? ORDER BY created_at DESC LIMIT 8)`,
    machineId,
    machineId
  );
}

/** Forget what was taught for one machine, for when a wrong photo was saved against it. */
export async function deleteReferenceImages(db: SQLiteDatabase, machineId: string) {
  await db.runAsync('DELETE FROM reference_images WHERE machine_id = ?', machineId);
}

export async function countReferenceImages(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<{ machine_id: string; c: number }>('SELECT machine_id, COUNT(*) as c FROM reference_images GROUP BY machine_id');
  return Object.fromEntries(rows.map((r) => [r.machine_id, r.c])) as Record<string, number>;
}

/* ---------- Settings ---------- */

export async function getSetting(db: SQLiteDatabase, key: string) {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string) {
  await db.runAsync('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}
