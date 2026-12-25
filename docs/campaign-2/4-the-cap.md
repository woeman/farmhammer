# 4. The Cap

**The beat:** the last great piece of the mill hangs in the air on one rope, in a gale, at night. Boxer is holding the rope. That is when the Company comes.

![Map of The Cap](maps/4-the-cap.svg)

| | |
|---|---|
| **Place** | The half-built mill on Harrow Hill: a stone core, three great timber legs, and an iron-and-glass cap swinging above it. Wind, torn cloud, a huge moon |
| **Squad** | 1 Boxer (on the rope) and 2 Quill, plus 2 picks. Suggested: Tallow and Nettle |
| **Enemies** | Two Navvies and a Blaster, then waves |
| **Win** | 10 hauls |
| **Lose** | Boxer goes down, all 3 legs are broken, or everyone else is down |
| **Extra goal** | All 3 legs are standing at the end |
| **Reward** | Gale Spurs, for Clarion |

## Waves

| Round | Arriving |
|---|---|
| 2 | A Chainman from the left and a Surveyor from the right |
| 3 | A Blaster and two Navvies, from the top |
| 4 | A steam tractor, a Blaster and a Navvy, from the top |
| 5 | A Chainman from the left and a Navvy from the right |

## Special rules

- **Boxer holds the rope and can't move.** He can still attack, use *Lean on Me*, or haul.
- **Haul:** Boxer's act gives 1 haul. Each round, one other hero standing next to him can also use their act to haul 1. So the player is always choosing between hauling and fighting.
- **Legs:** a charge breaks a leg, and a tractor breaks one with 2 hits. Navvies and Chainmen go for the heroes.
- **The farm's plan begins here.** See the [overview](README.md#the-farms-plan-the-choice-after-mission-3).
- **What is saved counts later.** Each leg left gives 1 more Light at the start of missions 7 and 8.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-2.js`. Boxer has the rope over his shoulder all the way through. Hasp is suddenly beside Quill, and nobody saw him come.

*A windy night on the hill. The mill has no hat yet.*

- **Quill:** Ten good pulls, and it's on. Is it too heavy?
- **Boxer:** No. It's nice. I know what it's for.
- **Nettle:** What if your nose itches?
- **Boxer:** It didn't.
- **Boxer:** *(quietly)* It does now.
- **Tallow:** Nettle.
- **Quill:** *(quietly)* I drew this in the dirt with one toe, Boxer. And you just picked it up.
- **Quill:** *(quietly)* You always know what things are for. It's the best thing about you.
- **Boxer:** *(quietly)* I thought it was my height.
- **Tallow:** Lanterns on the slope! They've come up in the dark, the sneaking little weasels–
- **Hasp:** Ferrets, madam. Weasels are a different family.
- **Nettle:** How long have you been there?
- **Hasp:** Since the nose, sir.
- **Nettle:** I'm a she.
- **Hasp:** Eleven men, madam. A box marked Danger. I believe they mean to cut the mill's legs off.
- **Quill:** Its legs! Boxer, let it down! We'll have to...
- **Boxer:** If I let it down, it'll break.
- **Boxer:** *(quietly)* You go. I'll be here.
- **Tallow:** He can't move, so nobody gets near him. And mind those legs.
- **Boxer:** Nettle? It's the left side.
- **Nettle:** After, Boxer!

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Navvy** | Evening! Don't get up! |
| First haul | **Boxer** | That's one. |
| A hero first helps | **Boxer** | That's better. That's a lot better with two. |
| A Blaster goes for a leg | **Quill** | Not the legs! I've only got three! |
| A leg breaks | **Quill** | It'll stand on two. It will. I did the sums for two. |
| One leg left | **Quill** | I did NOT do the sums for one! |
| Boxer below 5 Grit | **Tallow** | Boxer, let go! |
| Straight after | **Boxer** | I can't. It'd come down on you. |
| 7 hauls | **Quill** | Three more! I can see the seat! |
| Win | *(no words)* | A deep iron clank. The wind stops sounding angry and starts sounding useful. |
| Lose, Boxer down | **Tallow** | Get clear! Leave the mill, get BOXER! |

## Scene 2: after the battle

*The cap is on. One bare sail-arm turns, slowly, by itself. A thread of amber light runs down the middle of the mill, and for a moment the entire hill is gold.*

- **Quill:** That's it. That's only one arm. That's with no sails.
- **Marrow:** Pretty.
- **Nettle:** Marrow said PRETTY. Write that down. What's the date?

*Boxer is still holding the rope. Tallow opens his fingers, one at a time.*

- **Boxer:** Did everyone get back?
- **Tallow:** We never went anywhere, love. We're all here.

*Gilt is kneeling by one of the legs. She holds up a burnt end of fuse.*

- **Gilt:** An arm's length further, and it would have come down on forty of us.
- **Gilt:** I want the Latchkeepers up here at night. Hasp has offered. Quill, is that all right?
- **Quill:** I... yes. Of course. As long as I've got a key.
- **Gilt:** You'll have the first one.

## Glimpse

> A mill, finished, on the same hill, all its sails turning. There is a small door at the bottom, and a queue.

## Notes for building

- The cap should be on screen all the time, rising a step with each haul. It is the progress bar.
- Boxer unable to move is the lesson of the mission: this time everyone else has to be the front line.
- "With two" is the campaign in small. The Thunderplough is what happens when he pulls alone.
