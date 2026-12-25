# Campaign 2: The Windmill

Status: draft for Will's review. The story, maps and numbers are proposals until this is merged. It builds on the [game bible](../game-bible.md), which wins if the two disagree, and follows on from campaign 1, The Rebellion (`docs/campaign-1/`, in pull request 4).

**The campaign in one line:** the farm builds a machine to give everyone light, fights off the people who want to buy it, and then walks its inventor out of the gate.

## The eight missions

| # | Mission | When | Squad | Goal | New to the player |
|---|---|---|---|---|---|
| 1 | [Stakes in the Hill](1-stakes-in-the-hill.md) | Three weeks after the Deed, before dawn | Quill and 3 picks | Pull 6 survey stakes in 6 rounds | Low Light, Surveyors, Navvies |
| 2 | [The Chalk Quarry](2-chalk-quarry.md) | Four days later | Boxer and 3 picks | Keep the cut stone safe for 6 rounds | Blasters, charges, Clerks |
| 3 | [The Timber Road](3-timber-road.md) | The next week | 4 picks | Bring the wagon home | Escort, Chainmen, the steam tractor |
| 4 | [The Cap](4-the-cap.md) | A windy night | Boxer, Quill and 2 picks | Haul the mill's cap up 10 times | Boxer can't move. The farm's plan |
| 5 | [Black Smoke](5-black-smoke.md) | First frost | Boxer and 3 picks | Stop four tractors | The Thunderplough against machines |
| 6 | [The Company Camp](6-company-camp.md) | Two nights later | Pockets and 2 picks, no Boxer | Four quiet jobs, then out | Sneaking and the alarm |
| 7 | [Ring It Yourself](7-ring-it-yourself.md) | The longest night | Quill and 3 picks, no Boxer | Hold the mill | The player decides when to wake the machine |
| 8 | [The Bill](8-the-bill.md) | The morning after | Quill, Tallow and 2 picks, no Boxer | Make Director Slate leave | A boss who fears costs, not Panic |
| | [The Walk](8-the-bill.md#the-walk) | That evening | Quill, alone | Walk to the gate | An ending the player has to take part in |

Map positions, enemies and waves are in [`maps.json`](maps.json), in the same shape as campaign 1's. `node docs/campaign-2/draw-maps.mjs` redraws the pictures after a change.

**Reading the maps.** Amber discs are the squad's start hexes. Blue discs are humans: `S` Surveyor, `N` Navvy, `C` Chainman, `B` Blaster, `K` Clerk, `TR` steam tractor, `D` Director Slate. Black hexes are walls. Pale hexes are lamplight. Dashed hexes can hold stone the player saved.

## The four threads

**1. Two good plans.** Quill wants the mill's light to go to everyone as it is made. Gilt wants it stored for the night they need it. After mission 3 the player chooses for the farm, and the choice changes how every later battle works. Neither plan is the wrong answer. Write both sides so that the player could lose an argument with either.

**2. Boxer doesn't come all the way back.** The machine takes something each time. The player sees it as a number (his Grit), then as an empty place in the squad, and at last as a choice: how long can you hold on without him?

**3. It is always sixty-four.** Tallow still counts sixty-three animals. Every vote still has sixty-four nails in it, however many are in the room. Campaign 3 can say why.

**4. The Company has been reading the farm's post.** Director Slate knows more about Coldharrow than she should. In mission 6 the squad finds out that somebody wrote to her first. Gilt has a fair explanation, and it may even be true.

### Gilt is still right

As in campaign 1, each mission ends with one sensible suggestion. Never play a sinister note under it.

| Mission | What Gilt suggests | Why it makes sense |
|---|---|---|
| 1 | One animal speaks for the farm when strangers come | Six of them shouted at once last time |
| 2 | Work is written down, so nobody does too much | Boxer stood four watches in a row |
| 3 | The farm picks one plan and keeps to it | Half a mill is no use to anyone |
| 4 | The Latchkeepers guard the mill as well as the gate | Somebody lit a fuse under it |
| 5 | Boxer's harness is locked away until he is well | He keeps going down to it |
| 6 | Letters go through her | One nearly started a panic |
| 7 | There should be an inquiry | The mill is cracked, and people want to know why |
| 8 | She works from the farmhouse, for the paperwork | There is a great deal of paperwork |

## The farm's plan: the choice after mission 3

| | **Share it** (Quill) | **Store it** (Gilt) |
|---|---|---|
| **The idea** | Light goes to every stall as it is made. Nobody has to ask | Light goes into a cistern under the mill, for the worst night |
| **Missions 4 to 8** | Start with 4 Light | Start with 2 Light. Once per battle, **open the store** for 4 more, even above the limit of 6 |
| **The Thunderplough** | Everyone pulls with him: Strain falls by 1 at the start of each round | *Black Smoke:* the fire lasts 5 rounds, not 4. *Ring It Yourself:* Strain starts at 0, not 2 |
| **What it feels like** | Strong at once, steady after | Slow to start, with one big moment |
| **In the art** | Small amber lamps in every window of the farm | One bright window in the mill, a touch paler than amber |

The story reaches the same ending either way, because both plans fail for the same reason: the farm stopped talking to itself. Some lines change, and the pages say which.

## What the player saves

Missions 2, 3 and 4 can each be won with a lot or a little left. What is left is there in missions 7 and 8.

| Saved | Most | What it does in missions 7 and 8 |
|---|---|---|
| **Stone** (mission 2) | 3 stacks | Each stack is a low wall near the mill. It blocks the way but not shots, and shelters a unit behind it |
| **Timber** (mission 3) | 6 beams | Mission 7: every 2 beams give the mill 1 more Soundness (it starts at 4) |
| **Legs** (mission 4) | 3 legs | Each leg still standing holds a lamp: +1 Light at the start, up to the limit of 6 |

Show it on the campaign map: the mill grows from these exact pieces.

## The Improvement Company

They aren't cruel. They are polite, well equipped and paid monthly, which makes them harder to frighten than Thrale's men. They think they are helping.

| Enemy | Nerve | Power | Guard | Stride | Reach | Special |
|---|---|---|---|---|---|---|
| **Surveyor** | 5 | 3 | 0 | 3 | 3 | *Marked:* a hero they hit takes +1 damage from other humans until the end of that enemy turn. Surveyors act first |
| **Navvy** | 7 | 4 | 1 | 3 | 1 | None. The Company's ordinary worker |
| **Chainman** | 8 | 3 | 1 | 2 | 2 | *Hitched:* a hero he hits has 2 less Stride next turn |
| **Blaster** | 5 | 2 | 0 | 3 | 1 | Lays a **charge** instead of attacking |
| **Clerk** | 6 | 3 | 0 | 3 | 2 | *Overtime:* at the start of the enemy turn, every other human within 2 hexes recovers 1 Nerve |
| **Steam tractor** | 14 | 5 | 2 | 2 | 1 | A machine. See below |
| **Director Slate** (boss) | 20 | 5 | 1 | 3 | 3 | See [mission 8](8-the-bill.md) |

**Charges.** A Blaster puts a charge on an empty hex next to him. It goes off at the start of the next enemy turn, so the player always has one turn to answer.

- It hits its own hex and all six around it. Heroes lose 3 Grit and humans lose 3 Nerve, whatever their Guard.
- It breaks a stone stack or a mill leg beside it, and takes 3 Soundness off the mill.
- **Pull the fuse:** a hero on the hex or next to it can use their act to stop it.
- Always show the blast area. It is a great deal of noise, soot and flying hats, and nobody is hurt by it for longer than a battle.

**Steam tractors** have a boiler instead of Nerve, though the number works the same way.

- Panic, *First Light*, *Toll* and *Major's Dream* do nothing to one, and it can't be pushed.
- *Cut the Braces* works on it, and Pockets loves it.
- A tractor breaks a stone stack or a mill leg with 2 hits, and takes 3 Soundness off the mill with each hit.
- When the boiler gives out, the tractor sighs and stops, and its driver climbs down and runs. That counts as a human running, with 1 Light and Panic as usual. Then the tractor is cleared from the hex.

## Who is speaking

Campaign 1's voices carry on. These are new, or have changed.

| Character | Voice |
|---|---|
| **Quill** | The heart of this campaign. Still exact, but now she wants something. She talks faster when she is happy |
| **Augusta Gilt** | Clear, generous, tired. Always has the figures. Starts to say "the farm" when she means herself |
| **Boxer** | Slower. Repeats himself a little. Asks if everyone got back |
| **Hasp** | The senior Latchkeeper, a ferret. Very polite. Never raises his voice and never says who asked him to |
| **Tattle** | Louder, better printed. Has begun to round up |
| **Director Winifred Slate** | Pleasant, brisk, bored by drama. Talks to animals exactly as she talks to people, which is almost kind |
| **The Company's men** | Cheerful professionals with sandwiches. They complain about forms |

**Rules for every line** are campaign 1's: at most 100 characters, no speech needed to understand the goal, every scene can be skipped, and humans are only ever driven off.

## Rules that all missions share

Campaign 1's shared rules still hold (warnings before waves, using a hex, losing, picking squads). These are added.

- **Low Light, missions 1 to 3:** the farm is nearly dry. The squad starts with 0 Light and can hold 4. That rules out *Major's Dream*, which costs 5.
- **Boxer's Grit:** he starts battles with 12, not 14, for the whole campaign.
- **Boxer rests:** after each Thunderplough battle he misses the next mission, as the bible says. He is also too worn to be picked for missions 7 and 8.
- **Several things to protect:** every object the humans can break shows its state on the map, and who can reach it next turn.
- **Objects:** stacks, legs, the wagon and the mill block movement but not shots.

## Rewards

Each first win brings one graft, as before.

| Mission | Graft | Hero, slot | Effect |
|---|---|---|---|
| 1 | Shepherd's Glass | Tallow, sense | Reach 3 instead of 2 |
| 2 | Quarry Shoes | Marrow, limb | Stride 3 instead of 2 |
| 3 | Carter's Bell | Nettle, heart | *Headlong* pushes 3 hexes instead of 2 |
| 4 | Gale Spurs | Clarion, limb | Stride 5 instead of 4 |
| 5 | Blinkers | Boxer, sense | The first hit on him each round does 2 less damage |
| 6 | Burglar's Wrist | Pockets, limb | Power 5 instead of 4 |
| 7 | Long Crook | Tallow, limb | *Warm Light* reaches 3 hexes instead of 2 |
| 8 | Quill's Spanner | The whole squad | Not a graft. Once per battle, any hero can build a *Barricade* for 2 Light |

From mission 5, new grafts glow slightly paler than the old ones. Nobody mentions it.

**Glimpses** carry on from campaign 1: one extra goal in each mission, one short memory of the last farm that asked the Fallow for help. In this campaign they show that it built a mill too.

## Short lines in battle

Pick one at random, never the same twice in a battle.

**A human runs**

- **Surveyor:** I'll put it down as a bog. Nobody checks a bog.
- **Surveyor:** The ground here is unsuitable! For ME!
- **Navvy:** I've dug nine canals and not one of them bit me!
- **Navvy:** I'm owed eleven days' holiday, and they start now!
- **Chainman:** Keep the chain! It's a nice chain!
- **Chainman:** There's no form for this! There isn't a FORM!
- **Blaster:** It wasn't lit! It was never lit! Mostly!
- **Clerk:** I shall be writing a letter about this! From a long way off!
- **Tractor driver:** She's blown a gasket, and so have I!

**Panic spreads**

- **Navvy:** If he's off, I'm off. That's just solidarity.
- **Clerk:** This is now an unscheduled break!

**A charge is laid**

- **Blaster:** Fingers in your ears, please!
- **Blaster:** Stand well back! Further! No, further than that!

**A fuse is pulled**

- **Nettle:** I ate it. Next.
- **Boxer:** That's out, then.
- **Pockets:** I'll keep that. You never know.
- **Marrow:** No.

## What the engine needs

On top of campaign 1's list, in mission order:

| Mission | Needs |
|---|---|
| 1 | Company enemies and their marks, a round limit that loses, a changed Light start and limit |
| 2 | Charges with a blast preview, objects that can break, results carried to later missions |
| 3 | A friendly object that moves when escorted. Tractors |
| 4 | A hero who can't move, a shared count, the plan choice and its effects |
| 5 | The Thunderplough hitting machines, enemies who march for a line |
| 6 | Enemies who stand still until an alarm, lit hexes, an exit |
| 7 | A bell the player rings, a mill with Soundness, the Sluice |
| 8 | Slate's cost rule and her second shift. A walking scene with no enemies |

## Balance check

A throwaway simulation played every battle with every squad the player could pick, using the first campaign's grafts and two saved pieces of each kind. The "careful" player picks its best move each time, and the "sloppy" one often picks a worse one.

| Mission | Plan | Careful wins | Sloppy wins | Heroes down in a win | Rounds |
|---|---|---|---|---|---|
| 1 Stakes in the Hill | | 93% | 85% | 1.1 | 4 |
| 2 The Chalk Quarry | | 100% | 100% | 0.3 | 6 |
| 3 The Timber Road | | 99% | 98% | 0.3 | 9 |
| 4 The Cap | Share | 96% | 93% | 0.8 | 6 |
| | Store | 96% | 93% | 1.1 | 6 |
| 5 Black Smoke | Share | 83% | 62% | 0.9 | 5 |
| | Store | 85% | 74% | 1.1 | 6 |
| 6 The Company Camp | Share | 94% | 87% | 0.0 | 6 |
| | Store | 95% | 87% | 0.1 | 6 |
| 7 Ring It Yourself, rung in round 4 | Share | 98% | 96% | 1.9 | 7 |
| | Store | 96% | 96% | 1.5 | 7 |
| 8 The Bill | Share | 99% | 88% | 1.2 | 4 |
| | Store | 98% | 93% | 1.3 | 4 |

What this does and doesn't show:

- **Every battle can be won with either plan**, and the two plans come out close.
- **Missions 2, 3 and 4 were too easy, so the built game has more men in them.** The table above is from before that. In the game itself, with the grafts found so far, an average player now wins mission 1 about 97% of the time, mission 2 about 93%, mission 3 about 97% and mission 4 about 97% or more. A careless one wins about 93%, 90%, 73% and 97%. Each figure is from 30 simulated battles, so it is only a guide. In mission 4 the squad matters: with Nettle it was won almost every time, and with Tallow and Pockets only 2 times in 10.
- **Campaign 1's grafts make most of this campaign easier.** The average of the four test players, without any grafts and with every one earned by then (60 battles each for missions 1 to 4, 40 for the rest): mission 1, 98% and 99%; mission 2, 86% and 97%; mission 3, 94% and 98%; mission 4, 95% and 98%; mission 5, 88% and 96%; mission 7, 67% and 72%; mission 8, 88% and 97%. Mission 6 goes the wrong way, from 83% to 54%, because Nettle's longer Stride lets the test player reach a man and wake the camp in round 1. A player who heeds the hint has nothing to fear from it.
- **Mission 5 is the hardest**, and squads without Nettle or Marrow struggle most, because little else hurts a tractor. The squad screen should say so.
- **With the grafts on, this campaign had become a walkover, so six missions have more men again.** They are missions 1 to 5 and 8, a few men each, and the pages here have the new numbers. Four test players averaged, with every graft earned by then, 10 to 16 battles each: mission 1, 89%; mission 2, 86%; mission 3, 82%; mission 4, 91%; mission 5, 95%; mission 8, 88%. The pictures of the maps still show the old starts.
- **Saving things matters, up to a point.** In mission 7, one saved piece of each kind instead of two cut careful wins to 64% (Share) and 87% (Store). Saving all three did no better than two, so the third may need a bigger benefit, or a different place for its wall.
- **Not simulated:** the bell tolling early to rescue the squad or the mill, and Quill having to stand by the mill to open the sluice.
- It leaves out *Barricade*, *Lean on Me*, *Headlong*'s push, this campaign's new grafts and the extra goals, and it simplifies how charges and the machine meet.

## New here, not in the bible

Will can cut or change any of these without breaking the missions:

- Hasp's name, and the Company buying Thrale's debts.
- The two plans as a real choice, with effects in battle.
- The player choosing when to ring for Boxer in mission 7.
- The Sluice, and the mill cracking because Quill opens it to save him.
- The letter from "The Farmhouse", and the sixty-four nails in every vote.
- *The Walk*, a last scene with no fighting.

## Keeping it ours

The bible's section 9 applies. This story shares a windmill and a quarrel over it with the book that inspired it, so the parts around them were made different on purpose: the mill is never blown up or knocked flat, Boxer never works the quarry, the inventor is a goose who is walked out by a vote and not chased, the choice of plan is the player's, and the damage is done by a kindness.
