// Campaign 1 as the map shows it. The ids match docs/campaign-1/maps.json.
// When a battle becomes playable, set `built: true` here and teach `play` in src/main.js to start it.
// `pin` is where the seal sits on the map picture, in hundredths: tools/campaign-map/draw.mjs prints these.
export const CAMPAIGN = {
  id: 'rebellion',
  name: 'The Rebellion',
  missions: [
    {
      id: 'long-barn', name: 'The Long Barn', when: 'First night, in a dream', pin: [33, 90.4], built: true,
      about: 'Old Major has one story left. Boxer, who is no good at imagining things, walks straight into it.',
      squad: 'Boxer', goal: 'Walk to the light', extra: 'Go back to where Boxer began before you leave',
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
