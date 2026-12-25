# 1. The Lamp Round

**The beat:** the lamps are being collected from the stalls, for cleaning. It is midnight, and the ones collecting them are friends who don't seem to hear their own names.

![Map of The Lamp Round](maps/1-the-lamp-round.svg)

| | |
|---|---|
| **Place** | The lower yard at midnight, in old snow. Stable doors along the top, two troughs, three amber lamps still burning in the middle |
| **Squad** | 1 Tallow, plus 3 picks from Nettle, Pockets, Clarion and Marrow. Suggested: Nettle, Clarion and Marrow |
| **Enemies** | Three Latchkeepers and three Rams, one of them Deacon, then waves |
| **Win** | Everyone is awake, once the last wave has arrived |
| **Lose** | Every hero is down |
| **Extra goal** | No lamp is carried off |
| **Reward** | Lamplighter's Eye, for Nettle |

## Waves

| Round | Arriving at the top |
|---|---|
| 2 | Two Latchkeepers, a Crier and a Ram |
| 3 | A Ram, two Latchkeepers and a Crier |

## Special rules

- **The lamps:** a Latchkeeper who ends his move on a lamp picks it up, and then heads for the top row. If he gets there, he and the lamp are gone. If he wakes first, he puts it down where he is.
- **Waking** is taught with the first Ram. Stop the action, show the closed lock on his graft, and say: "Hit the iron, not the ram. He's in there."
- **Levy** is taught the first time a Latchkeeper hits a hero.
- Rations are in force: see the [README](README.md#rules-that-all-missions-share).

## Scene 1: before the battle

An acted scene, in `src/missions/intros-3.js`. Tattle is practising the morning news at midnight. Deacon walks across the back with the lamp and never turns his head.

*Midnight in the yard. Six weeks since Quill left.*

- **Tattle:** *(shouting)* Good morning, Coldharrow! Light is up a tenth! Warmth is up a fifth!
- **Nettle:** It's midnight.
- **Tattle:** I'm practising for the morning. Night is up a half!
- **Nettle:** I've got ice in my beard!
- **Tattle:** Ice is up a third! We've never had so much!
- **Tattle:** And brave Augusta Gilt faced Squire Thrale on his own front steps!
- **Marrow:** That was us.
- **Tattle:** *(quietly)* It's been a very good story for us.
- **Tallow:** *(quietly)* Fifty-seven. Fifty-eight. Fifty-nine.
- **Tattle:** And all sixty-three are well!
- **Tallow:** I've got to fifty-nine.
- **Tattle:** *(whispering)* Then fifty-nine is up to sixty-three!
- **Tallow:** Thimble's stall is empty. And Bramble's. And little Pip's. Where have they–
- **Hasp:** Moved, madam. To somewhere more suitable.
- **Tallow:** Nobody told me.
- **Hasp:** *(quietly)* No, madam. It's in the book.
- **Tallow:** *(quietly)* I've said good night to every one of them since they were born. I don't need a book.

*Across the yard, a lamp goes out. A big ram is carrying it away.*

- **Nettle:** That's Deacon! He once said grace over a puddle. It took ten minutes!
- **Nettle:** *(shouting)* OI! DEACON! PUT THAT DOWN!
- **Nettle:** *(quietly)* Why won't he look round?
- **Marrow:** Iron's got him.
- **Tallow:** Then we wake him up. Gently. That's number eleven, that is.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Deacon** | *(flat, not his own voice)* Lamps are collected for cleaning. Return to your stall. |
| Straight after | **Tallow** | That's not him talking. Deacon, love, it's Tallow. I count you eleventh. |
| First hit on a Ram | **Marrow** | Iron's cold. |
| First Levy | **Pockets** | Did that ferret just TAX me? |
| First animal wakes | **Nettle** | He's back! You just have to knock! |
| Straight after | **Tallow** | Gently! They're ours! Every one of them is ours! |
| Deacon wakes | **Deacon** | For what we are about to receive... Oh. Hello. Why am I holding a lamp? |
| Waking spreads | **Clarion** | They can hear each other! Wake one and the next one stirs! |
| Round 2, the Crier | **Crier** | Tallow's lost count! She's been wrong for weeks! Everybody says so! |
| A lamp is carried off | **Tallow** | That was the calves' lamp. They don't like the dark. |
| Win | **Deacon** | I could hear you. It was like being at the bottom of a well, being told to walk. |

## Scene 2: after the battle

*The yard is full of animals sitting in the snow, rubbing their eyes. Gilt comes down from the farmhouse in a long grey coat. She has run. She hasn't stopped to do it up.*

- **Gilt:** Is anybody hurt? Deacon? Oh, thank goodness.
- **Gilt:** It's the grafts. They get cold and they get... strict. I'm having them looked at.
- **Tallow:** What are you having them told to do?
- **Gilt:** To keep us alive until spring. I'm doing sums every night, Tallow. They don't come out.

*The skull in Tallow's lantern has turned to look at Gilt. Everyone sees it. So does Gilt.*

- **Gilt:** It does that. It's spoken to me. I didn't like to say.
- **Tallow:** It doesn't speak. It never has.
- **Gilt:** Not to you. Let me keep it by me for a while. If it has any advice, I need it more than anyone.

*Tallow looks round at the faces. They are cold, and they want it to be true. She unties the lantern.*

- **Gilt:** And Clarion. If you could crow an hour earlier. Only until the thaw.

*A very long silence.*

- **Clarion:** No.
- **Gilt:** It's just an hour.
- **Clarion:** It always was.

## Glimpse

> A row of stalls with a lamp in each. Someone is walking along the row, collecting them, and thanking everybody by name.

## Notes for building

- The hardest thing to get right is that hitting friends must feel like helping. Sparks, bolts and frost come off the iron. The animal under it should look *relieved*.
- Show a woken animal's walk home. Never just fade them out.
- Taking the lantern should be felt on the screen: remove the skull from the Light bar, and leave the hook.
- Gilt really is losing sleep over the sums. They would come out if the light was shared.
