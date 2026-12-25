// What the player has won so far. Nothing here touches the page, so it runs in tests.
import { CAMPAIGN } from './missions.js';

const VERSION = 1;
export const fresh = () => ({ version: VERSION, won: {} });

/** Turns whatever was saved into progress that is safe to use. */
export function restore(saved) {
  if (saved?.version !== VERSION || typeof saved.won !== 'object' || !saved.won) return fresh();
  const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : null);
  return {
    version: VERSION,
    won: Object.fromEntries(Object.entries(saved.won).filter(([, r]) => r && typeof r === 'object').map(([id, r]) => [id, { rounds: whole(r.rounds), standing: whole(r.standing), extra: r.extra === true }])),
  };
}

/** `won`, `open` to play, `locked` behind an earlier battle, or `coming` when it isn't built yet. */
export function statusOf(progress, id, missions = CAMPAIGN.missions) {
  const at = missions.findIndex((m) => m.id === id);
  if (progress.won[id]) return 'won';
  if (!missions[at].built) return 'coming';
  // Battles that aren't built yet can't hold anyone up.
  return missions.slice(0, at).every((m) => !m.built || progress.won[m.id]) ? 'open' : 'locked';
}

/** Progress after a win. It keeps the best of each result, since a mission can be played again. */
export function recordWin(progress, id, { rounds, standing, eased = false }, missions = CAMPAIGN.missions) {
  const before = progress.won[id], extra = Boolean(missions.find((m) => m.id === id).extraMet?.({ rounds, standing, eased }));
  const result = before
    ? { rounds: Math.min(before.rounds ?? rounds, rounds), standing: Math.max(before.standing ?? 0, standing), extra: before.extra || extra }
    : { rounds, standing, extra };
  return { ...progress, won: { ...progress.won, [id]: result } };
}

/** The mission to point the player at: the first they can play and haven't won, then the first still to come. */
export function nextUp(progress, missions = CAMPAIGN.missions) {
  const first = (status) => missions.find((m) => statusOf(progress, m.id, missions) === status);
  return (first('open') ?? first('coming') ?? missions.at(-1)).id;
}
