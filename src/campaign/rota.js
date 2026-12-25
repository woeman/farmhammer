// What the player has done on the Night Rota. Nothing here touches the page, so it runs in tests.
import { BOONS, DEALT, HEROES, dateOf, dealHour, hourWon, keyOf, readNight, startNight, takeBoon } from '../battle/night.js';
import { sheet, sideOf } from '../battle/units.js';

const VERSION = 1, KEPT = 60; // How many nights to remember.
/**
 * nights: a date's key -> the most hours held on it
 * best:   the most hours ever held, on any night
 * run:    the watch the squad is on now, or null. See startNight in battle/night.js
 */
export const freshRota = () => ({ version: VERSION, nights: {}, best: 0, run: null });

const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

/** Turns whatever was saved into something safe to use. A watch that this version would deal differently is let go. */
export function restoreRota(saved) {
  if (saved?.version !== VERSION || !saved.nights || typeof saved.nights !== 'object') return freshRota();
  const { run } = saved;
  const sound = run && run.dealt === DEALT && /^\w+$/.test(run.key) && Number.isInteger(run.hour) && run.hour > 0 && Array.isArray(run.squad) && run.squad.length === 4 && run.squad.every((h) => HEROES.includes(h)) && Array.isArray(run.boons) && run.boons.every((b) => BOONS[b]) && run.hurt && typeof run.hurt === 'object';
  return { version: VERSION, nights: Object.fromEntries(Object.entries(saved.nights).filter(([key]) => dateOf(key)).map(([key, n]) => [key, whole(n)])), best: whole(saved.best), run: sound ? run : null };
}

/** Goes on watch, letting go of any other. */
export const goOn = (rota, key, squad) => ({ ...rota, run: { ...startNight(key, squad), dealt: DEALT, sent: 0 } });

/** After an hour's battle: `held` counts even if the player never comes back to this night. A lost hour ends the watch. */
export function hourOver(rota, end, won) {
  const { run } = rota, held = won ? run.hour : run.hour - 1, sent = run.sent + end.units.filter((u) => u.out && sideOf(u) === 'humans').length;
  const nights = dateOf(run.key) ? { ...rota.nights, [run.key]: Math.max(rota.nights[run.key] ?? 0, held) } : rota.nights;
  const kept = Object.fromEntries(Object.entries(nights).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, KEPT));
  return { ...rota, nights: kept, best: Math.max(rota.best, held), run: won ? { ...hourWon(run, end), sent } : null, last: won ? null : { key: run.key, held, sent, squad: run.squad } };
}
export const take = (rota, boon) => ({ ...rota, run: takeBoon(rota.run, boon) });

/** The battle a watch is in the middle of, if the save still fits it. */
export function carriesOn(run, battle, version) {
  const at = battle && battle.version === version && !battle.over ? readNight(battle.mission) : null;
  if (!run || run.choosing || !at || at.key !== run.key || at.hour !== run.hour) return null;
  dealHour(run.key, run.hour);
  return battle;
}

const dayBefore = (date, n = 1) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - n);

/** Nights in a row with at least one hour held, up to today. Today doesn't break it until it is over. */
export function streak(rota, today) {
  let count = 0, date = rota.nights[keyOf(today)] ? today : dayBefore(today);
  while (rota.nights[keyOf(date)]) { count++; date = dayBefore(date); }
  return count;
}
/** The last week, oldest first: [{ key, date, held }]. `held` is null for a night the squad never went out. */
export const week = (rota, today) => Array.from({ length: 7 }, (_, i) => dayBefore(today, 6 - i)).map((date) => ({ key: keyOf(date), date, held: rota.nights[keyOf(date)] ?? null }));

/** How the squad is after its rest, for the start of the next hour: [[name, Grit, most]]. */
export const shape = (run, end) => end.units.filter((u) => run.squad.includes(u.kind)).map((u) => [sheet(u).name, sheet(u).hp - (run.hurt[u.kind] ?? 0), sheet(u).hp]);
