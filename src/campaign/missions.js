// The campaigns as the map shows them. The ids match maps.json in docs/campaign-1 and docs/campaign-2,
// and no two missions in the game share one, because the save keeps every win in one list.
// To add a campaign, write it like these, add it to CAMPAIGNS, and draw its pictures into assets/map/.
// When a battle becomes playable, set `built: true` here and teach `play` in src/main.js to start it.
// `pin` is where the seal sits on the map picture, in hundredths: tools/campaign-map/draw.mjs prints these.
export const CAMPAIGN = {
  id: 'rebellion',
  name: 'The Rebellion',
  about: 'An old boar has a dream, and the animals take the farm.',
  land: { held: 'assets/map/held.webp', won: 'assets/map/won.webp' },
  missions: [
    {
      id: 'long-barn', name: 'The Long Barn', when: 'First night, in a dream', pin: [33, 90.4], built: true,
      about: 'Old Major has one story left. Boxer, who is no good at imagining things, walks straight into it.',
      squad: 'Boxer, and a friend later', goal: 'Walk to the light', extra: 'Go back to where Boxer began before you leave',
      extraMet: ({ goal }) => goal.lookedBack,
    },
    {
      id: 'falling-iron', name: 'Falling Iron', when: 'Second night', pin: [74.6, 79.5], built: true,
      about: 'The sky drops pieces of something over the top field. The Squire\'s men have seen it too.',
      squad: 'Boxer and Tallow', goal: 'Reach three grafts first', extra: 'No man ever picks one up',
      extraMet: ({ goal }) => !goal.lifted,
    },
    {
      id: 'tool-yard', name: 'The Tool Yard', when: 'Fifth night', pin: [27.6, 69.5], built: true,
      about: 'Squire Thrale\'s men lock the tools away at night. Tonight, the farm takes them back.',
      squad: 'Boxer, Tallow, Nettle and Quill', goal: 'Make them all run', extra: 'Win with no hero down',
      extraMet: ({ standing }) => standing === 4,
    },
    {
      id: 'market-wagon', name: 'Market Wagon', when: 'Sixth day, sunrise', pin: [74.1, 61.3], built: true,
      about: 'Seven friends are in a wagon on the way to be sold. It is a narrow lane.',
      squad: 'Boxer and 2 you choose', goal: 'Pull the wagon apart', extra: 'Finish before the pony reaches the last three hexes',
      extraMet: ({ goal }) => goal.at + 1 < 6,
    },
    {
      id: 'gatehouse', name: 'The Gatehouse', when: 'That night, until dawn', pin: [35.2, 51.6], built: true,
      about: 'Everyone is home, so Thrale comes for everyone. All you have to do is still be there in the morning.',
      squad: '3 you choose', goal: 'Hold for 7 rounds', extra: 'No man ever stands on the winch',
      extraMet: ({ goal }) => !goal.winchTouched,
    },
    {
      id: 'threshing-floor', name: 'Under the Threshing Floor', when: 'Seventh day', pin: [70.3, 43.6], built: true,
      about: 'A cow has walked in a circle here for eleven years. She says the floor is hollow.',
      squad: 'Boxer and 2 you choose', goal: 'Dig it out', extra: 'The dig never goes backwards',
      extraMet: ({ goal }) => !goal.slipped,
    },
    {
      id: 'the-bell', name: 'The Bell', when: 'Eighth night', pin: [33.9, 35.7],
      about: 'Thrale has hired every man for ten miles. Hold the long pasture until something changes.',
      goal: 'Break Thrale\'s army', extra: 'No round ends with Strain above 5',
      squad: 'Boxer, Tallow, Nettle and Quill', built: true, extraMet: ({ eased }) => eased,
    },
    {
      id: 'the-deed', name: 'The Deed', when: 'Ninth morning', pin: [56.7, 21.4], built: true,
      about: 'At the farmhouse door is one frightened man, with a piece of paper that says he owns you.',
      squad: 'Tallow and 3 you choose, without Boxer', goal: 'Make Thrale run', extra: 'Do it while one of his men still stands by him',
      extraMet: ({ goal }) => goal.withMen,
    },
  ],
};

// `keeps` in a card names what the player saved there, for the card to show: [key in progress.farm, how many there are, what they are].
export const WINDMILL = {
  id: 'windmill',
  name: 'The Windmill',
  about: 'The light is running down. Quill has a plan, and the Company has a permit.',
  land: { held: 'assets/map/windmill-held.webp', won: 'assets/map/windmill-won.webp' },
  /** The mill as it grows, laid over the picture after each of these is won. */
  grows: [['chalk-quarry', 'assets/map/windmill-mill-1.webp'], ['timber-road', 'assets/map/windmill-mill-2.webp'], ['the-cap', 'assets/map/windmill-mill-3.webp']],
  missions: [
    {
      id: 'stakes-in-the-hill', name: 'Stakes in the Hill', when: 'Three weeks on, before dawn', pin: [35.8, 89.8], built: true,
      about: 'The grafts are running down. On the hill behind the barn, very polite people are measuring things.',
      squad: 'Quill and 3 you choose', goal: 'Pull 6 stakes before sunrise', extra: 'Pull all 6 by the end of round 4',
      extraMet: ({ rounds }) => rounds <= 4,
    },
    {
      id: 'chalk-quarry', name: 'The Chalk Quarry', when: 'Four days later', pin: [74.5, 78.8], built: true,
      about: 'A mill needs stone. The Company has leased the quarry, and would sooner close it with a bang than share it.',
      squad: 'Boxer and 3 you choose', goal: 'Keep the stone safe for 6 rounds', extra: 'Save all 3 stacks',
      keeps: ['stone', 3, 'stacks of stone'], extraMet: ({ goal }) => goal.left === 3,
    },
    {
      id: 'timber-road', name: 'The Timber Road', when: 'The next week, in rain', pin: [26.4, 67.9], built: true,
      about: 'The sails need long beams. They are at the far end of a road the Company has parked a machine on.',
      squad: '4 you choose', goal: 'Bring the wagon home', extra: 'Bring all 6 beams home',
      keeps: ['beams', 6, 'beams'], extraMet: ({ goal }) => goal.beams === 6,
    },
    {
      id: 'the-cap', name: 'The Cap', when: 'A windy night', pin: [71.5, 58.9], built: true,
      about: 'The last great piece of the mill hangs on one rope, and Boxer is holding it. That is when the Company comes.',
      squad: 'Boxer, Quill and 2 you choose', goal: 'Haul the cap up 10 times', extra: 'All 3 legs still stand',
      keeps: ['legs', 3, 'legs standing'], extraMet: ({ goal }) => goal.legs === 3,
    },
    {
      id: 'black-smoke', name: 'Black Smoke', when: 'First frost', pin: [30.4, 50.2],
      about: 'Four lines of smoke on the horizon, coming straight for the mill.',
      squad: 'Boxer and 3 you choose', goal: 'Stop four tractors', extra: 'No round ends with Strain above 5',
      extraMet: ({ eased }) => eased, built: true,
    },
    {
      id: 'company-camp', name: 'The Company Camp', when: 'Two nights later', pin: [71.4, 42.4],
      about: 'Boxer is asleep, and the Company is a mile away, getting ready. Three small animals go to ruin its week.',
      squad: 'Pockets and 2 you choose, without Boxer', goal: 'Do four quiet jobs, then get out', extra: 'Never raise the alarm',
      extraMet: ({ goal }) => !goal.alarm, built: true,
    },
    {
      id: 'ring-it-yourself', name: 'Ring It Yourself', when: 'The longest night', pin: [32.8, 35.1],
      about: 'The whole Company comes for the mill. This time the bell does not ring by itself.',
      squad: 'Quill and 3 you choose, without Boxer', goal: 'Hold the mill', extra: 'Let Boxer sleep until round 5',
      extraMet: ({ goal }) => goal.woke >= 5, built: true,
    },
    {
      id: 'the-bill', name: 'The Bill', when: 'The morning after', pin: [56.7, 21.6],
      about: 'The Company has no army left. It has one director, one tractor, and a bill for damages.',
      squad: 'Quill, Tallow and 2 you choose, without Boxer', goal: 'Make Director Slate leave', extra: 'Stop both tractors before she goes',
      extraMet: ({ goal }) => goal.stopped === 2, built: true,
    },
  ],
};

export const THE_NEW_MASTERS = {
  id: 'new-masters',
  name: 'The New Masters',
  about: 'The farm\'s light has gone cold in the hands of a friend. Win your home back, without hurting anyone in it.',
  land: { held: 'assets/map/masters-held.webp', won: 'assets/map/masters-won.webp' },
  missions: [
    {
      id: 'the-lamp-round', name: 'The Lamp Round', when: 'Midwinter, at midnight', pin: [33, 90.4], built: true,
      about: 'Somebody is collecting the lamps from the stalls. They are friends, and they don\'t seem to hear their own names.',
      squad: 'Tallow and 3 you choose, without Boxer', goal: 'Wake them all', extra: 'No lamp is carried off',
      extraMet: ({ goal }) => goal.lamps.every((l) => l.is !== 'gone'),
    },
    {
      id: 'the-treadwheel', name: 'The Treadwheel', when: 'The week the wind drops', pin: [74.6, 79.2], built: true,
      about: 'With no wind, somebody has to walk the mill round. Marrow offered. That was three days ago.',
      squad: 'Tallow, Nettle, Pockets and Clarion', goal: 'Wake Marrow', extra: 'Pull off all 4 belts before she wakes',
      extraMet: ({ goal }) => goal.off === 4,
    },
    {
      id: 'the-count', name: 'The Count', when: 'The same night', pin: [27.7, 68.7], built: true,
      about: 'Boxer\'s stall is empty, and the book will say why. The book is in the farmhouse, underneath a dinner party.',
      squad: 'Pockets, Tallow and 1 you choose', goal: 'Find three things, then get out', extra: 'Leave before the house wakes',
      extraMet: ({ goal }) => !goal.awake,
    },
    {
      id: 'the-low-road', name: 'The Low Road', when: 'Before dawn', pin: [71.6, 59.7], built: true,
      about: 'Strangers are walking the Thunderplough away, with Boxer inside. He isn\'t fighting them. He said he\'d go.',
      squad: 'Tallow and 3 you choose. Someone joins you', goal: 'Undo 8 buckles on his harness', extra: 'Nobody is caught by the machine',
      extraMet: ({ goal }) => !goal.caught,
    },
    {
      id: 'the-amber-wood', name: 'The Amber Wood', when: 'Three nights later', pin: [30.4, 50.2],
      about: 'In the wood there is a lamp that has been amber for three generations, because nobody has ever kept it.',
      squad: 'Quill and 3 you choose, without Boxer', goal: 'Light 4 lamp posts', extra: 'All four heroes carry the lamp',
      extraMet: ({ lamp }) => lamp?.held.length === 4, built: true,
    },
    {
      id: 'the-open-gate', name: 'The Open Gate', when: 'A week later, before dawn', pin: [70.2, 41.9],
      about: 'Last autumn they held this gate against the world. Now they are outside it, and Boxer thinks they should knock.',
      squad: 'Boxer and 3 you choose', goal: 'Open the gate from inside', extra: 'Win with Boxer above 6 Grit',
      extraMet: ({ goal }) => goal.grit > 6, built: true,
    },
    {
      id: 'the-last-furrow', name: 'The Last Furrow', when: 'That night', pin: [32.8, 34.5],
      about: 'Every light on the farm has been drawn into one house. To let it out, somebody has to plough.',
      squad: 'Boxer in the harness, and 3 you choose', goal: 'Drive a furrow through 4 mains', extra: 'No round ends with Strain above 5',
      extraMet: ({ eased }) => eased, built: true,
    },
    {
      id: 'the-farmhouse', name: 'The Farmhouse', when: 'Just before sunrise', pin: [56.7, 21.4],
      about: 'Two people in good grey coats are signing a piece of paper about somewhere neither of them has ever swept.',
      squad: 'Tallow, Boxer and 2 you choose', goal: 'Make both masters leave', extra: 'Take back the lantern first',
      extraMet: ({ goal }) => goal.taken, built: true,
    },
  ],
};

/** Every campaign, in the order they are played. */
export const CAMPAIGNS = [CAMPAIGN, WINDMILL, THE_NEW_MASTERS];
export const campaignOf = (id) => CAMPAIGNS.find((c) => c.missions.some((m) => m.id === id));
export const missionOf = (id) => campaignOf(id)?.missions.find((m) => m.id === id);
