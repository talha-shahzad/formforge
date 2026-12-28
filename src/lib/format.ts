export function formatDate(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric' });
}

export function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** "today", "yesterday", "3 days ago": counted in calendar days, so a set logged late last night is yesterday's. */
export function relativeDays(ts: number, now = Date.now()) {
  const days = Math.round((startOfDay(now) - startOfDay(ts)) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  return formatDate(ts);
}

export function kg(w: number) {
  return `${Number.isInteger(w) ? w : w.toFixed(1)} kg`;
}

/**
 * One logged set as text: minutes for cardio, reps alone when no weight was used (a body-weight
 * exercise with nothing added), otherwise weight and reps. `bare` drops the unit, for a row of sets.
 */
export function setText(set: { weight: number; reps: number }, cardio: boolean, bare = false) {
  if (cardio) return `${set.reps} min`;
  if (!set.weight) return `${set.reps} reps`;
  return `${bare ? set.weight : kg(set.weight)} × ${set.reps}`;
}

export function hours(h: number) {
  if (h <= 0) return 'now';
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  const rem = h % 24;
  return rem ? `${d} d ${rem} h` : `${d} d`;
}

/** 4120 -> "4,120". Written out by hand so it does not depend on the phone's locale data. */
export function thousands(n: number) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Whole minutes since a moment. In a component, pass `now` from state: the React Compiler caches a
 * call whose arguments have not changed, so the default would be read once and never again.
 */
export function minutesSince(ts: number, now = Date.now()) {
  return Math.max(0, Math.round((now - ts) / 60000));
}

/** "knees", "knees and shoulders", "knees, shoulders and lower back". */
export function listOf(words: string[]) {
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
