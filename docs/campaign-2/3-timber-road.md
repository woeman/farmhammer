# 3. The Timber Road

**The beat:** the sails need long beams, and the only ones are at the far end of a road the Company has parked a machine on.

![Map of The Timber Road](maps/3-timber-road.svg)

| | |
|---|---|
| **Place** | A straight road through black pines, seen from behind the wagon. Rain. Far up the road, one yellow lamp and a slow thumping |
| **Squad** | 4 picks. Suggested: Boxer, Tallow, Nettle and Pockets |
| **Enemies** | Three Chainmen and a Navvy, then waves |
| **Win** | Thimble reaches the top of the road (row 0) with at least 2 beams on the wagon |
| **Lose** | Fewer than 2 beams are left, or every hero is down |
| **Extra goal** | Bring all 6 beams home |
| **Reward** | Carter's Bell, for Nettle |

## Waves

| Round | Arriving |
|---|---|
| 2 | A Navvy from each side of the wood, and a Surveyor from the top |
| 3 | **A steam tractor**, on the road, with two Navvies |
| 4 | A Navvy and a Chainman, one from each side of the wood |
| 5 | A Navvy from each side of the wood, and a Chainman from the top |

## Special rules

- **The wagon fills two hexes:** Thimble in front, the wagon behind. Both block movement. Neither can be hurt.
- **It rolls 1 hex up the road** at the end of the squad's turn if a hero is next to Thimble or the wagon and the hex in front is clear. A hero standing in front is moved aside. A human standing in front stops it.
- **Beams:** a man on foot next to the wagon uses his act to throw 1 beam off. There are 6.
- **Hitched** heroes have 2 less Stride, so a Chainman can leave the wagon with no escort. Break Chainmen early.
- **The tractor** comes straight down the road. It can't be pushed, so the squad has to stop it or draw it away.
- **What is saved counts later.** Every 2 beams make the mill stronger in mission 7.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-2.js`. Thimble and the wagon are in the picture behind the squad. Thimble never turns round.

*The timber road, in the rain. Six beams for a mill.*

- **Thimble:** I want it known that I hate this wagon.
- **Boxer:** You asked to pull it.
- **Thimble:** I want that known as well.
- **Thimble:** *(quietly)* It took my mother to market. Today it's taking a windmill home. I wanted to be the one.
- **Nettle:** *(whispering)* It still says MARKET on the side.
- **Quill:** I painted over that. It says MILL.
- **Nettle:** It says MILLKET.
- **Quill:** It was raining.
- **Pockets:** Well, I put the wheels back on. All eight pins. I gave them all back. It hurt.
- **Boxer:** That was good of you.
- **Pockets:** *(quietly)* It was. Only, I've still got one.
- **Thimble:** *(shouting)* You've got one WHAT?
- **Quill:** Which wheel. Pockets. Which wheel.
- **Pockets:** It might be a spare! Things have spares! I've got four spare spoons!
- **Nettle:** *(whispering)* Shh! What's that thumping?
- **Pockets:** *(whispering)* That's not the wheel. I'd just like that noted.
- **Quill:** It's steam. They've brought an engine up our road.
- **Quill:** I need two beams. I would very much like six.
- **Boxer:** Then we'll walk beside her. All the way.
- **Thimble:** Clear me a road, and don't let them touch my wood. I can't believe I said that.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Chainman** | Road's closed for improvement! |
| Straight after | **Nettle** | So's your face. |
| A hero is first Hitched | **Tallow** | They've got a chain on you! Go slow, we'll come to you! |
| First beam lost | **Thimble** | That's coming out of somebody's sail! |
| Round 3, the tractor | **Boxer** | It's pulling all that by itself. |
| Straight after | **Pockets** | It's got a boiler, big lad. It hasn't got a heart. Watch. |
| The tractor stops | **Tractor driver** | She was on hire! There's a DEPOSIT! |
| Thimble is two hexes from the top | **Thimble** | I can smell the hill! Don't anybody stop! |
| Win, 6 beams | **Quill** | Six. You brought me six. I have to sit down. |
| Win, fewer | **Quill** | It's enough. I'll redraw the sails. Is everyone all right? |

## Scene 2: the argument

*The long barn, at night. The wagon stands inside, dripping. Quill has drawn the mill on the wall in chalk, taller than Boxer. Everyone is there.*

- **Quill:** It will make light every hour the wind blows. A pipe to every stall. Nobody has to ask.
- **Gilt:** And the night the wind drops? We all remember the Bell. We used a month in a night.
- **Gilt:** Put it by. A cistern under the floor. Then when they come, and they will, we're ready.
- **Quill:** A thing you keep in a hole isn't light. It's just something you own.
- **Gilt:** A thing you've used up isn't anything. I've got sixty-three to keep alive, Quill.
- **Quill:** So have I!

*It is the first time anybody has heard her shout. Nobody speaks. They both look at Boxer.*

- **Boxer:** I think you're both right. I don't know what you do when that happens.
- **Tallow:** You vote. And then you help, whichever it is.

## The choice

*An empty bucket. The player holds the last nail.*

> **SHARE IT.** Light for everyone, as it comes.
> *Start battles with 4 Light. The Thunderplough strains less.*
>
> **STORE IT.** Light put by, for the worst night.
> *Start with 2 Light. Open the store once a battle for 4 more. The Thunderplough starts stronger.*

Show both effects in full before the player chooses. The choice can't be changed until the campaign is played again, and the screen should say so.

| | If the farm shares | If the farm stores |
|---|---|---|
| **Tattle** | Thirty-nine for sharing! Twenty-five for storing! The farm has spoken! | Forty for storing! Twenty-four for sharing! The farm has spoken! |
| **The one who lost** | **Gilt:** Then we share it, and I'll make sure it works. Give me the pipe plan. | **Quill:** Then I'll build you the best cistern you ever saw. I'll need more stone. |
| **Gilt, last** | One plan, and everybody behind it. Half a mill is no use to anyone. | One plan, and everybody behind it. Half a mill is no use to anyone. |

*Tallow is still looking into the bucket. Her lips are moving. She starts again from the beginning.*

## Glimpse

> A barn full of animals, and two of them shouting. We can't hear the words. Behind them, on the wall, there is a drawing of a mill. It is very old, and it is very like Quill's.

## Notes for building

- Both sets of votes add up to sixty-four. There are sixty-three animals. Don't point at it.
- The two sides must get equal light, equal time and equally good lines. If testers all choose the same one, rewrite the other.
- The loser helps at once and means it. That is how the farm is supposed to work, and it is the last time it does.
- The tractor is new and should feel heavy: it shakes the puddles two rounds before it appears.
