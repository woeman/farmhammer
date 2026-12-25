# Campaign 1: The Rebellion

Status: draft for Will's review. The story, maps and numbers are proposals until this is merged. It builds on the [game bible](../game-bible.md), which wins if the two disagree.

**The campaign in one line:** a dying boar describes a field with no fences, and within nine nights his farm goes looking for it with hammers.

## The eight missions

| # | Mission | When | Squad | Goal | New to the player |
|---|---|---|---|---|---|
| 1 | [The Long Barn](1-long-barn.md) | First night, in a dream | Boxer, then Tallow | Walk to the light | Moving, hitting, Guard, Nerve, Panic, Light |
| 2 | [Falling Iron](2-falling-iron.md) | Second night | Boxer, Tallow | Reach three grafts first | The lantern, Light, healing, Major's Dream |
| 3 | [The Tool Yard](3-tool-yard.md) | Fifth night | Boxer, Tallow, Nettle, Quill | Make them all run | Shoulder to Shoulder, Panic, cover |
| 4 | [Market Wagon](4-market-wagon.md) | Sixth day, morning | Boxer and 2 picks, then Pockets | Pull the wagon apart | A moving target |
| 5 | [The Gatehouse](5-gatehouse.md) | That night, to dawn | 3 picks, then Clarion | Hold for 7 rounds | Defence, waves |
| 6 | [Under the Threshing Floor](6-threshing-floor.md) | Seventh day | Boxer and 2 picks, then Marrow | Dig it out | Two fronts |
| 7 | [The Bell](7-the-bell.md) | Eighth night | Boxer, Tallow, Nettle, Quill | Break Thrale's army | The Thunderplough |
| 8 | [The Deed](8-the-deed.md) | Ninth morning | Tallow and 3 picks, no Boxer | Make Thrale run | A boss, and life without Boxer |

Map positions, starting enemies and waves are in [`maps.json`](maps.json), so the game can load the same data these pages describe. `node docs/campaign-1/draw-maps.mjs` redraws the pictures after a change.

**Reading the maps.** Amber discs are the squad's start hexes, and a dashed `+` is where a new hero joins. Blue discs are humans: `H` Hired Hand, `G` Gateman, `F` Fowler, `M` Foreman, `T` Squire Thrale. In the dream, `s` and `S` are straw figures. Black hexes are walls. Humans start at the top and the squad at the bottom, unless the page says otherwise.

## The three threads

**1. Tallow counts.** She counts the farm every night, because a ewe who loses count loses somebody. It is how the player learns the farm is people, and the last count is the first thing that doesn't add up.

| After mission | Her count |
|---|---|
| 1 | Sixty-two, then sixty-one. Old Major is gone |
| 3 | Fifty-four. Seven were taken while the squad was in the yard |
| 4 | Sixty-one again, and then the rat and the pony: sixty-three |
| 8 | Sixty-three animals, and sixty-four nails in the ballot bucket |

**2. Thrale runs out of money.** His men are paid by the day, and each night costs him more. They are not villains. They are people who would rather be somewhere else, and one by one they notice that they can be.

**3. Gilt is right.** Augusta Gilt is brave, funny and useful all the way through. Each mission ends with one sensible suggestion from her, and nobody has a good reason to say no. Never play a sinister note under these lines: the player should agree with her.

| Mission | What Gilt suggests | Why it makes sense |
|---|---|---|
| 1 | Somebody should decide who sleeps and who watches | Everyone is grieving |
| 2 | Grafts are looked over before anyone wears one | A stranger's gift might hurt |
| 3 | The tools go in one shed, with a list | They were stolen from us once |
| 4 | Names go in a book, so nobody is lost again | Seven nearly were |
| 5 | The ferrets watch the gate at night | They are awake anyway |
| 6 | Only a few are told what is under the floor | Thrale has ears in the barn |
| 7 | Light is saved for the night we need it | We nearly ran dry |
| 8 | She looks after the key | Somebody has to |

## Who is speaking

| Character | Voice |
|---|---|
| **Boxer** | Few words, all of them concrete. Asks where, not why. Never boasts, never complains, and that ought to worry us |
| **Old Major** | Dry, kind, short of breath. Has buried most of his friends |
| **Tallow** | Warm, exact, unimpressed. Counts under her breath |
| **Nettle** | Rude, quick, hungry. Hides worry behind insults |
| **Quill** | Measures things. Says "approximately" and then gives a decimal |
| **Pockets** | Every kindness is a trade, on paper. Forgets to collect |
| **Clarion** | An actor with a guilty secret |
| **Marrow** | Slow, deadpan, immovable. The scariest one here |
| **Augusta Gilt** | Clear, generous, one step ahead. Always speaks last |
| **Tattle** | A town crier who likes a good number more than a true one |
| **Squire Thrale** | Property law shouted across a field. Under it, a frightened man with a loan |
| **Foreman Ruddock** | Tired. Good at his job. Has started to wonder what it is |

**Rules for every line.** At most 100 characters, so it fits two lines on a phone. No speech is needed to understand the goal. Every scene can be skipped, and read again from the barn. Humans are only ever driven off, and no line hints at worse.

## Rules that all missions share

These add to section 6 of the bible.

- **Turn order in a mission:** the squad moves, waves arrive, the humans move. New arrivals wait until the next round to act, so the player always gets a turn to answer them. If a listed hex is taken, they use the nearest free one.
- **Warnings:** the hexes where a wave will arrive are marked with a lantern one round before.
- **Use a hex:** some missions have a hex action (pull a pin, dig, cut a chain). It counts as the hero's one act for the round and costs no Light.
- **Cover:** bales, carts and troughs block the way but not shots, and shelter a unit standing behind them, as in the playable battle.
- **Lines in battle:** a line is skipped if its speaker isn't on the map. If it teaches a rule, another hero says it instead.
- **Losing:** a mission is lost if every hero is down, or for the reason on its page. Downed heroes are back for the next mission. Trying again is free and skips the opening scene.
- **Squads:** where the player picks, the game suggests a squad, and any available hero is allowed. Any hero can carry the lantern if Tallow stays home.

## Rewards

Each first win brings one graft, and the hero wears it in every battle after that, in this campaign and the next ones. They are in `src/battle/grafts.js`. The end of the battle says what was found, **Grafts** on the farm map lists them all, and a player who won battles before there were grafts is given theirs the next time the map opens.

| Mission | Graft | Hero, slot | Effect |
|---|---|---|---|
| 2 | Lambing Lamp | Tallow, heart | *Warm Light* recovers 5 Grit instead of 4 |
| 3 | Drover's Knee | Nettle, limb | Stride 5 instead of 4 |
| 4 | Hinge Wrist | Boxer, limb | His hits ignore 1 Guard |
| 5 | Weathercock Eye | Quill, sense | Reach 5 instead of 4 |
| 6 | Cellar Ear | Pockets, sense | Shots from more than 1 hex away do 1 less damage |
| 7 | Bell Throat | Clarion, heart | *First Light* reaches 4 hexes instead of 3 |
| 8 | Banked Furnace | Boxer, heart | *Lean on Me* costs 1 Light instead of 2 |

**Glimpses.** Each mission also has one extra goal. Meeting it lights the skull in the barn for one short memory. They are optional, they never give instructions, and together they show the last farm that asked the Fallow for help, and some of what is coming.

## Short lines in battle

Pick one at random, never the same twice in a battle.

**A human runs**

- **Hired Hand:** I'm paid by the day, and the day's over!
- **Hired Hand:** That goose has a rivet gun. That goose has a RIVET GUN.
- **Hired Hand:** You can keep the boots!
- **Hired Hand:** My sister said take the post office job. I'm taking it!
- **Gateman:** Hurdle's all yours!
- **Gateman:** I only do gates!
- **Fowler:** Out of salt! Out of patience! Out of here!
- **Foreman:** That's it. Fall back. I'll post you my notice, Squire.

**Panic spreads**

- **Hired Hand:** Where's he going? Should we be going?
- **Hired Hand:** I'll just see that he gets home safe!

**A hero goes down**

- **Boxer:** Set me down a minute. Only a minute.
- **Tallow:** Somebody take the lantern. Somebody count.
- **Nettle:** I'm not hurt. I'm lying down angrily.
- **Quill:** Structural failure. Mine.
- **Pockets:** Put it on my account.
- **Clarion:** And so... he falls. Did everybody see?
- **Marrow:** I'll be in the barn.

**Major's Dream is used**

- **Tallow:** Look at him, all of you. He's still telling it.

## What the engine needs

The first playable battle covers movement, attacks, signatures, Light, Panic and the lantern. In mission order, these are new:

| Mission | Needs |
|---|---|
| 1 | Goals in steps, straw figures, no Light bar |
| 2 | Waves, objects on hexes that both sides can take, squads of two |
| 4 | An object that moves along a path, a hero who joins mid-battle, hex actions, picking a squad. Pockets's kit |
| 5 | A round limit that wins, a hex to defend. Clarion's kit |
| 6 | A shared progress count that can go down, waves from the bottom edge. Marrow's kit |
| 7 | A 13-row board that scrolls, the Thunderplough, levers, Strain, chains |
| 8 | A boss who holds his ground and calls for help |

## Balance check

A throwaway simulation played each battle with every squad the player could pick. The "careful" player picks its best move each time and the "sloppy" one often picks a worse one. As a check, the careful player wins the Tool Yard 98% of the time, and the playable battle's own test player wins it 95%.

| Mission | Careful wins | Sloppy wins | Heroes down in a win | Rounds |
|---|---|---|---|---|
| 2 Falling Iron | 100% | 100% | 0.0 | 5 |
| 3 The Tool Yard | 98% | 97% | 1.6 | 5 |
| 4 Market Wagon | 99% | 98% | 0.7 | 5 |
| 5 The Gatehouse | 99% | 99% | 0.8 | 7 |
| 6 Under the Threshing Floor | 100% | 99% | 0.4 | 8 |
| 8 The Deed | 81% | 85% | 1.5 | 4 |

Mission 7 now has a real build, in pull request 11, so its row is gone from this table. That build's own test players win it 95% of the time when careful and 73% when average, over 40 battles each. Its numbers are waiting for Will's approval.

### The missions that can be played

Missions 2 to 5 were retuned after they were built, so that each is a little harder than the last. These are wins in 100 simulated battles with the suggested squad, from `node tools/autoplay.js 100 <mission>`. The last column is the average of the four players.

| Mission | Careful | Average | Attacks only | Careless | All four, before | All four, now |
|---|---|---|---|---|---|---|
| 1 The Long Barn (can't be lost) | 100% | 100% | 100% | 100% | 100% | 100% |
| 2 Falling Iron | 99% | 98% | 96% | 95% | 99% | 97% |
| 3 The Tool Yard | 99% | 90% | 59% | 77% | 75% | 81% |
| 4 Market Wagon | 95% | 80% | 59% | 74% | 100% | 77% |
| 5 The Gatehouse | 97% | 92% | 19% | 79% | 90% | 72% |
| 6 Under the Threshing Floor | 96% | 78% | 65% | 63% | new | 76% |
| 7 The Bell | 95% | 66% | 40% | 57% | 65% | 65% |
| 8 The Deed | 83% | 88% | 43% | 77% | new | 73% |

That table is without grafts. With the ones a player has earned by then, the average of the four moves like this, again in 100 battles each:

| Mission | Without grafts | With grafts |
|---|---|---|
| 2 Falling Iron | 97% | 97%, none yet |
| 3 The Tool Yard | 81% | 81% |
| 4 Market Wagon | 77% | 71% |
| 5 The Gatehouse | 72% | 70% |
| 6 Under the Threshing Floor | 76% | 79% |
| 7 The Bell | 65% | 67% |
| 8 The Deed | 73% | 90%, and 83% now that Thrale has 24 Nerve instead of 20 |

Up to mission 7 the difference is within what chance could do. In mission 8, Nerve of 26 or 28 brought the suggested squad closer to 73%, but some of the other squads then lost most of their battles, so 24 is the compromise.

The Gatehouse leans on signatures: a player who uses them wins it more often than Market Wagon, and one who never does usually loses. Real players should settle whether that is right.

What the first simulation does and doesn't show:

- **Every mission here can be won**, and the last one is the hardest, as it should be.
- **Mission 6 looked too easy here,** and was harder once built. The table above has the numbers to go by.
- **The squad matters a lot in mission 8.** In the first simulation most squads with Marrow won nearly every time, and Tallow, Quill, Pockets and Clarion won 1 battle in 10. As built, Marrow hits for 4 and a Hired Hand stands where the Gateman did, so that squad's careful player wins about half.
- It leaves out Quill's *Barricade*, the grafts, and the extra goals. Mission 1 was not simulated, because it can't be lost.

## New here, not in the bible

Will can cut or change any of these without breaking the missions:

- Foreman Ruddock's name, and the pony, Thimble.
- Clarion's secret, Marrow's treadwheel, and Tallow's counting.
- The extra nail in the ballot, which campaign 3 could answer.
- An older name scraped off the top of the deed: the last farm that asked for help.
- The rule that Thrale's last three men give up when the Thunderplough's fire goes out.
