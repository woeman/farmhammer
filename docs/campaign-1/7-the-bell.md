# 7. The Bell

**The beat:** Thrale spends money he doesn't have on every man for ten miles. The squad can't win. Then, under the threshing floor, something rings.

![Map of The Bell](maps/7-the-bell.svg)

This mission is built in [pull request 11](https://github.com/woeman/farmhammer/pull/11), and this page matches that version. **Will has not approved these numbers yet.** The game's own version wins if the two disagree.

| | |
|---|---|
| **Place** | The long pasture at night. 11 rows deep, and 13 once the bell tolls. Ruined wall stubs, a low mound, frost. The barn's black outline is behind the squad |
| **Squad** | 1 Boxer, 2 Tallow, 3 Nettle, 4 Quill. Fixed for now, because only these four are built. Later: Boxer and 3 picks |
| **Enemies** | Four Hired Hands, two Gatemen, two Fowlers and Foreman Ruddock, then waves. 28 men in all |
| **Win** | Every man has run once the last wave has arrived, or 3 or fewer are left when the fire goes out |
| **Lose** | Every hero on foot is down, Boxer's Grit reaches 0 in the machine, or 4 or more men are left when the fire goes out |
| **Extra goal** | No round ends with Strain above 5 |
| **Reward** | Bell Throat, for Clarion |

## Waves

| Round | Men | Arriving |
|---|---|---|
| 3 | 7 | Three Hired Hands, a Gateman and a Fowler near the top, and a Hired Hand through each side hedge |
| 4 | 6 | Three Hired Hands and a Gateman through the side hedges, and two Fowlers in the middle |
| 5 | 6 | Three Hired Hands and two Gatemen through the side hedges, and a second Foreman in the middle |

The later waves come through the hedges so that they can reach the machine's legs in time. If the bell tolls early, they come early too.

## Part one: rounds 1 to 3

An ordinary battle against far too many men. The player is told to **hold until something changes**, and nothing more.

**The bell tolls** at the end of round 3, or at the end of round 2 if a hero is down by then. The player can't be beaten before it does: if the last hero falls, the bell tolls at once.

When it tolls:

1. Every man on the map stops and looks up.
2. The last two rows light up, and Boxer leaves the board.
3. Downed heroes get back up at the bottom with 4 Grit. The others recover 4.
4. The Thunderplough walks on from the bottom edge, centred on the hex marked Plough. Anyone in its way is moved to the nearest free hex.

## Part two: four rounds of thunder

The levers, Strain and chains follow section 7 of the bible, with two costs changed in play: ***Drive the Furrow* adds 2 Strain** (was 3) and ***Toll* adds 3** (was 2). These details are needed to build it:

- **Each round:** pull two different levers, then move and act with the three heroes on foot, in any order.
- **Boxer's Grit** refills to 14 when he takes the harness. Hits on the machine come off it, less his 2 Guard. *Toll* heals the heroes on foot, not him.
- **Chains:** a man beside the machine with no chain on it hooks one on instead of attacking. If his chain is already on, he attacks. Each chain takes 1 hex off *Drive the Furrow*.
- **Cutting a chain:** a hero beside the machine uses their act. A chain also falls off when its man runs.
- **Drive the Furrow** can go in any of the six directions. It flattens walls, bales, rough ground and the mound, and leaves a trench behind it that shelters the squad but not the men.
- **Heroes are never hurt by the machine.** They are moved aside.
- **After four rounds the fire goes out.** If 3 or fewer men are left, they look at each other, count, and go home.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-1.js`. The squad looks out at the lanterns, then turns to the player. The noise stops for Boxer and Tallow in the middle.

*The long pasture. The whole far hedge is lanterns.*

- **Clarion:** *(shouting)* BEHOLD! A sea of lanterns!
- **Clarion:** A tide of iron! A... how many is it?
- **Quill:** Twenty-eight.
- **Clarion:** *(quietly)* I would like to make it fewer.
- **Pockets:** He's sold the silver to pay them. He's sold the chairs. He's standing up to eat.
- **Nettle:** Good. I hope it's soup.
- **Tallow:** *(quietly)* Boxer. You went down to it again last night.
- **Boxer:** *(quietly)* I tried the harness.
- **Tallow:** *(quietly)* And?
- **Boxer:** *(quietly)* It fits.
- **Tallow:** *(quietly)* You should have said.
- **Boxer:** *(quietly)* You were counting. You'd got to sixty. I didn't want to spoil it.
- **Nettle:** Are you two being sad? There are twenty-eight men over there!
- **Clarion:** Perhaps a speech. I have one prepared. It begins with my childh–
- **Nettle:** *(shouting)* NO!
- **Nettle:** Stand close. Hit whatever's nearest. Nobody goes home in a cart. There. Speech.
- **Clarion:** *(quietly)* ... That was actually quite good.
- **Quill:** *(quietly)* And if it isn't enough?
- **Boxer:** Then we hold on a bit longer.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Thrale** | Double pay for whoever brings me that skull! |
| Round 2 | **Quill** | We can't win this. I have checked it three ways. |
| Straight after | **Boxer** | Then we'll do it a fourth way. Stay close. |
| The bell tolls | *(no words)* | One deep note. The frost jumps off the grass. |
| Straight after | **Foreman** | What was that? |
| Boxer leaves | **Boxer** | It's asking for me. I'll not be long. |
| The machine walks on | **Nettle** | Oh, you BEAUTY. |
| First lever | **Boxer** | It's heavy. It's all right. I know how to pull heavy. |
| First chain | **Tallow** | They're chaining the legs! Get them off him! |
| Strain above 5 | **Tallow** | Boxer, ease off! Boxer! It'll take whatever you give it! |
| Straight after | **Boxer** | I've got a bit more. |
| Strain goes over 8 | **Quill** | It's choked! Give it a round, it needs air! |
| Last round | **Nettle** | The fire's going down! Finish it! |
| Win, some men left | **Hired Hand** | How many of us are there? ...Right. Night, all. |
| Lose, the fire goes out | **Tallow** | He's cold. Everyone to Boxer. We'll come back to this. |

## Scene 2: after the battle

*Dawn. The Thunderplough has stopped in the middle of the pasture with a long straight furrow behind it. The stable door in its chest is open. Boxer is on his knees in the harness.*

- **Nettle:** You did it! You enormous, wonderful... Boxer?
- **Boxer:** Did everyone get back?
- **Tallow:** Everyone. Sixty-three. You can let go now.
- **Boxer:** I can't find the buckle.

*It takes four of them to carry him. Nobody says how light he is.*

- **Quill:** It took its strength from him. I should have measured that first.
- **Gilt:** He saved every one of us. And we spent a month of light in a night.
- **Gilt:** So we save it. A little from everyone, put by, for the night we need him again.
- **Marrow:** Need him.
- **Gilt:** Need it. I meant it.

## Glimpse

> A stall with a big horse asleep in it, and a harness on the wall. A stranger in a good coat is counting his hooves, and writing the number down.

## Notes for building

- The moment the bell tolls is the campaign's best second. Cut the music. Hold for a breath before the machine appears.
- The player can win faster by letting Strain hurt Boxer. Show the cost plainly each time: his Grit, his breathing, his lines. Never tell them off for it.
- The furrow stays on the map in later scenes of the pasture.
- Not built yet: the Glimpse.
- In testing the usual way to lose was running out of rounds, so show "fire: 4 rounds" from the start.
