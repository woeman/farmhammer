// What the player has won so far, in every campaign. Nothing here touches the page, so it runs in tests.
import { GRAFTS, temperable } from '../battle/grafts.js';
import { TEMPERS } from '../battle/tempers.js';
import { CAMPAIGN, CAMPAIGNS, campaignOf } from './missions.js';

const VERSION = 1;
/** What campaign 2 leaves for its later battles, and how much of each there can be. */
const SAVED = { stone: 3, beams: 6, legs: 3 };
const PLANS = ['share', 'store'];
const bare = () => ({ plan: null, stone: null, beams: null, legs: null });
/**
 * won:   mission id -> its best result, for all campaigns together
 * farm:  the farm's plan for the mill's light, and the most the player has saved for the mill
 * ahead: campaigns opened before the one in front was finished
 * at:    the campaign the map shows
 * shown: missions whose graft the player has been told about
 * tempers: hero -> the temper chosen for them. See battle/tempers.js
 * asked: heroes whose temper the player has been asked about, whether or not they chose
 */
export const fresh = () => ({ version: VERSION, won: {}, farm: bare(), ahead: [], at: CAMPAIGN.id, shown: [], tempers: {}, asked: [] });

/** Turns whatever was saved into progress that is safe to use. */
export function restore(saved) {
  if (saved?.version !== VERSION || typeof saved.won !== 'object' || !saved.won) return fresh();
  const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : null), known = (id) => CAMPAIGNS.some((c) => c.id === id);
  return {
    version: VERSION,
    won: Object.fromEntries(Object.entries(saved.won).filter(([, r]) => r && typeof r === 'object').map(([id, r]) => [id, { rounds: whole(r.rounds), standing: whole(r.standing), extra: r.extra === true }])),
    farm: {
      plan: PLANS.includes(saved.farm?.plan) ? saved.farm.plan : null,
      ...Object.fromEntries(Object.entries(SAVED).map(([key, most]) => { const n = whole(saved.farm?.[key]); return [key, n === null ? null : Math.min(most, n)]; })),
    },
    ahead: Array.isArray(saved.ahead) ? saved.ahead.filter(known) : [],
    at: known(saved.at) ? saved.at : CAMPAIGN.id,
    shown: Array.isArray(saved.shown) ? saved.shown.filter((id) => GRAFTS[id]) : [],
    tempers: Object.fromEntries(Object.entries(saved.tempers ?? {}).filter(([hero, id]) => Object.hasOwn(TEMPERS, hero) && Object.hasOwn(TEMPERS[hero], id))),
    asked: Array.isArray(saved.asked) ? saved.asked.filter((hero) => Object.hasOwn(TEMPERS, hero)) : [],
  };
}

const missionsWith = (id) => (campaignOf(id) ?? CAMPAIGN).missions;

/** `won`, `open` to play, `locked` behind an earlier battle, or `coming` when it isn't built yet. */
export function statusOf(progress, id, missions = missionsWith(id)) {
  const at = missions.findIndex((m) => m.id === id);
  if (progress.won[id]) return 'won';
  if (!missions[at].built) return 'coming';
  // Battles that aren't built yet can't hold anyone up.
  return missions.slice(0, at).every((m) => !m.built || progress.won[m.id]) ? 'open' : 'locked';
}

/** Whether every battle that can be played in a campaign is won. */
export const finished = (progress, { missions }) => missions.every((m) => !m.built || progress.won[m.id]);

/** `open` to play, `locked` behind the campaign before it, or `coming` when nothing in it is built. */
export function campaignStatus(progress, campaign, campaigns = CAMPAIGNS) {
  if (!campaign.missions.some((m) => m.built)) return 'coming';
  const before = campaigns[campaigns.indexOf(campaign) - 1];
  const begun = campaign.missions.some((m) => progress.won[m.id]);
  return !before || begun || progress.ahead.includes(campaign.id) || finished(progress, before) ? 'open' : 'locked';
}

/** Progress after a win. It keeps the best of each result, since a mission can be played again. */
export function recordWin(progress, id, battle, missions = missionsWith(id)) {
  const { rounds, standing, kept = {} } = battle, before = progress.won[id], extra = Boolean(missions.find((m) => m.id === id).extraMet?.(battle));
  const result = before
    ? { rounds: Math.min(before.rounds ?? rounds, rounds), standing: Math.max(before.standing ?? 0, standing), extra: before.extra || extra }
    : { rounds, standing, extra };
  const farm = { ...progress.farm };
  for (const [key, n] of Object.entries(kept)) if (key in SAVED) farm[key] = Math.max(farm[key] ?? 0, n);
  return { ...progress, won: { ...progress.won, [id]: result }, farm };
}

/** The farm picks its plan once. It stays until the campaign is started again. */
export const choosePlan = (progress, plan) => (progress.farm.plan || !PLANS.includes(plan) ? progress : { ...progress, farm: { ...progress.farm, plan } });

/** Forgets one campaign, so that it can be played again from the start. */
export function startOver(progress, campaign) {
  const ids = new Set(campaign.missions.map((m) => m.id));
  return { ...progress, won: Object.fromEntries(Object.entries(progress.won).filter(([id]) => !ids.has(id))), farm: ids.has('timber-road') ? bare() : progress.farm, ahead: [...new Set([...progress.ahead, campaign.id])] };
}

/** What the farm brings to a mission, for createBattle: its plan, what was saved, and the grafts found. Campaign 1 comes before the plan, so it only has grafts. */
export function farmFor(progress, id) {
  const grafts = graftsFound(progress), { tempers } = progress;
  if (campaignOf(id) === CAMPAIGN) return { grafts, tempers };
  const known = Object.fromEntries(Object.entries(progress.farm).filter(([, v]) => v !== null));
  return { ...known, grafts, tempers };
}

/** The missions whose graft the squad has, in the order they come. A win from before there were grafts counts too. */
export const graftsFound = (progress) => Object.keys(GRAFTS).filter((mission) => progress.won[mission]);
/** Grafts the player has but was never told about, because they won before there were any. */
export const graftsUntold = (progress) => graftsFound(progress).filter((mission) => !progress.shown.includes(mission));
export const tellGrafts = (progress, missions) => ({ ...progress, shown: [...new Set([...progress.shown, ...missions])] });

/** The heroes who can have a temper now, and those of them the player hasn't been asked about. */
export const heroesReady = (progress) => temperable(graftsFound(progress));
export const heroesUnasked = (progress) => heroesReady(progress).filter((hero) => !progress.asked.includes(hero) && !progress.tempers[hero]);
export const askTempers = (progress, heroes) => ({ ...progress, asked: [...new Set([...progress.asked, ...heroes])] });
/** Gives a hero a temper, or takes it away with null. It can be changed whenever they aren't in a battle. */
export function chooseTemper(progress, hero, id) {
  const { [hero]: _, ...others } = progress.tempers;
  return { ...progress, tempers: id && TEMPERS[hero]?.[id] ? { ...others, [hero]: id } : others };
}

/** The mission to point the player at: the first they can play and haven't won, then the first still to come. */
export function nextUp(progress, missions = CAMPAIGN.missions) {
  const first = (status) => missions.find((m) => statusOf(progress, m.id, missions) === status);
  return (first('open') ?? first('coming') ?? missions.at(-1)).id;
}
