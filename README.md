# Farmhammer

Turn-based squad tactics on a farm that has had enough. The animals want the farm. An old dimension has heard them, and sent parts.

Farmhammer runs in the browser and installs to a phone's home screen.

## Run it

There is no build step. Serve the folder and open it:

```
npm start        # http://localhost:8080
npm test
```

Any static host can deploy `main` as it is, from the root of the repository. All paths are relative, so it also works from a sub-folder such as GitHub Pages.

## Install it on a phone

- **iPhone:** open the site in Safari, tap Share, then Add to Home Screen.
- **Android:** open the site in Chrome, then choose Install app from the menu.

## The title and the campaign map

The title leads to the farm map, which shows one campaign's missions. Tap the campaign's name to see the others. The next campaign opens when the one before it is won, or with Skip ahead. Tap a seal to read about a mission, and to play it if it is built. Winning lights that part of the farm for good. Wins and a half-finished battle are kept in the browser's own storage on that device.

- `src/campaign/missions.js` lists the missions. When a battle is ready, set `built: true` there and start it from `play(id)` in `src/main.js`.
- `CAMPAIGNS` in the same file lists the campaigns. Each has its own missions and map pictures. `src/ui/campaign.js` draws them, and `src/campaign/progress.js` keeps the wins, the farm's plan and what the farm has saved.
- A mission opens once every built mission before it is won. Missions that are not built yet hold nobody up.
- The map is a 3D model of the farm, drawn ahead of time so that phones only have to show a picture. `node tools/campaign-map/draw.mjs` redraws both versions, dark and lit, and prints where the seals go. Add `windmill` for campaign 2's map, which also has pictures of the mill going up.

## The first battle

The Tool Yard, from `docs/game-bible.md`: Boxer, Tallow, Nettle and Quill against six of Squire Thrale's men. The rules follow the bible. These details were settled while building it:

- Bales, the cart, the trough and barricades block movement but not shots. A target has cover when the line to it crosses one of them on the hex next to the target.
- The raised step gives +1 to anyone hitting someone lower down.
- Tallow can use Warm Light on herself. Two barricades can stand at once.
- The edge of the board counts as something that blocks Nettle's push.

`node tools/autoplay.js [battles] [mission] [heroes,with,commas]` plays a mission many times and prints how often the squad wins. The squad wears the grafts it would have by then. The top of the file lists the other choices, such as playing without them.

## The missions

To go straight to one, add its id to the address, such as `#ring-it-yourself`. `#the-walk` opens the end of campaign 2, and `#the-door` opens the end of the whole story.

All eight of campaign 1's missions can be played, from The Long Barn to The Deed. All but The Bell have one file in `src/missions/`: the map, who arrives and when, what makes the battle different, and every word of its story. The Tool Yard's file holds only its story, because its map is `src/battle/toolyard.js`.

- **To change the words,** edit `words` in the mission's file. In a scene, a plain string is what we see and a pair is `[who speaks, what they say]`. `lines` are said during the battle, each once, the first time its `on` is true. A line marked `teaches` passes to another hero when its speaker isn't there.
- **To change the map or the men,** edit the drawing at the top, `start` and `waves`. `src/battle/plan.js` explains the letters.
- **Acted scenes:** `before` can be `{ cast, stand, beats }` in place of a list. People then move, look at each other and interrupt, in speech balloons, while the camera cuts between them. The top of `src/ui/play.js` lists what a beat can ask for, and `src/scene/acting.js` holds the poses and gestures. The Tool Yard has its own; the rest are in `src/missions/intros-1.js`, `intros-2.js` and `intros-3.js`, one file for each campaign. The voices are made on the spot by `src/ui/voice.js`.
- **Scenes in another place:** `prologue` and `epilogue` play before `before` and after `after`, in the scenery named by their `place`. `lying` says who is lying down.
- **To teach something,** give a mission `lesson`, `point` and `skip`, explained at the top of `src/battle/missions.js`. The Long Barn is the example: each entry in its `STEPS` is one lesson.
- **To add a mission,** write its file, list it in `src/battle/missions.js`, add its scenery to `SCENERY` in `src/render/lit.js`, set `built: true` in `src/campaign/missions.js`, and add the new files to `sw.js`. The rules a mission can bend are listed at the top of `src/battle/missions.js`.

## The Windmill

Campaign 2's battles follow `docs/campaign-2/`. What is new in them:

- **Charges and things that break** are in `src/battle/company.js` and drawn by `src/scene/props.js`. A charge goes off when the squad ends its turn, unless a hero beside it pulls the fuse.
- **Jobs** are what a hero can do instead of hitting, such as pulling a stake or hauling. Each one gets its own button.
- **The farm's plan** is chosen after The Timber Road, with `choice` in that mission's file. Sharing the light starts later battles with 4 Light. Storing it starts them with 2, and a store of 4 more to open once. The plan stays until the player starts The Windmill again.
- **The bell rope** in Ring It Yourself is the player's: `bell.rope` in a mission is the first round it can be pulled, and `rest` is Boxer's Grit for each round he slept.
- **A sleeping camp** has `quiet(state)`, which hides the danger marks, and `careful(state)`, which warns before a turn that would wake everyone.
- **Scenes** can be functions of how the battle went, and can hold `{ choose, options }` for the player to answer. `epilogue` can be a list of scenes in other places. `{ walk: true }` in it plays The Walk, from `src/ui/walk.js`.
- **Grafts** come from the first win of most missions, and change one hero's numbers. They are listed in `src/battle/grafts.js`, and nothing else needs a list: the map, the squad screen and the end of a battle all read that one. What a player has is worked out from their wins, so an old save has its grafts too.

## The Bell, and the Thunderplough

Campaign 1's seventh mission. The squad holds the pasture against more men than it can beat. When the farm bell tolls, after round 3 or once a hero falls from the end of round 2, the field opens up, Boxer is harnessed to the Thunderplough, and the battle changes:

- Boxer stops taking normal turns. Pull two different levers each round. Drive walks up to 4 hexes and leaves a trench, Thresh clears the ground in front, Toll reaches every man on the map, and Stand eases the Strain and halves the harm.
- Strain above 5 at the end of a round costs Boxer 2 Grit. Above 8 the furnace chokes and the next round has no levers.
- Men chain the machine's legs. Each chain takes 1 hex off Drive until a hero beside the machine cuts it.
- The fire lasts four rounds. Win by driving every man off, or by leaving 3 or fewer when it goes out. Lose if Boxer's Grit runs out.

The machine lives in its own files: `src/battle/machine.js` (levers, chains and Strain), `src/battle/machine-ai.js` (what the men do about it), `src/battle/bell.js` (the mission), `src/scene/plough.js` and `src/ui/machine.css`. Another mission can use it by giving itself a `bell` like the one in `bell.js`.

## The Night Rota

An endless mode, opened from the title or the list of campaigns, or with `#rota` in the address. Each night is a run of hours: every hour is a battle on a new map, and it goes on until the squad falls. Nobody drew these battles. They are dealt from the date, so everybody playing on one day gets the same night with no server, and it all works offline. "Any other night" deals from a random number instead.

- `src/battle/night.js` deals a night: the map, who turns up, the goal, who has the night off and what the barn offers. Each hour becomes an entry in `MISSIONS`, so the rest of the game treats it like any other battle. **If a change there would deal different battles for the same date, add 1 to `DEALT`.** Battles saved half done are then dropped instead of broken.
- `src/battle/twists.js` lists the twists. One lasts all night, and another joins it in hours 4, 8 and 12. To add one, write its entry there; the rules it can bend are the ones at the top of `src/battle/missions.js`.
- `src/scene/places/night.js` dresses a map as one of five kinds of ground, in the night's weather. `src/ui/rota.js` is the page, and `src/campaign/rota.js` keeps the results.
- `node tools/night-watch.js [nights] [first number]` plays whole nights and prints how long three kinds of player last. An average player holds about 4 or 5 hours.

## Signatures and tempers

Every hero has one signature, and each has its own sign, staging, camera and sound. Once a hero wears their first graft, the player can also give them a **temper**: one of two ways for the signature to go. It can be changed between battles, and nobody has to have one.

- `src/battle/tempers.js` lists both tempers of each hero. `fit` lies over the hero's sheet the way a graft's does, and `src/battle/rules.js` reads it. Who can have one is worked out from the wins, so old saves need nothing.
- `src/scene/sigils.js` draws each hero's sign, a rose window in their own colours. `src/scene/feats.js` stages the signatures with it, on top of the camera and effects described below. `src/ui/feat-plate.js` has the name plate and the battle cries.
- `src/ui/tempers.js` is the screen for choosing. The tempers chosen in the story count on the Night Rota too.
- `node tools/autoplay.js 100 gatehouse "" "" 5 "" first` plays a mission with everybody's first temper. `second`, `none` and `boxer=push,quill=fence` work too.

## Watch it play itself

`?watch=1` on the address starts the game playing itself, with no clicks. `&style=war` picks a programme: `war` (the whole story, about 25 minutes), `loud` (signatures first, about 8), `iron` (the transformation films, about 4), `plough` (the Thunderplough, about 10) and `rota` (four nights on the rota, about 7). Without a style it picks one. `&chapter=5` starts part way through. A key or a tap gives the game back, unless `&tv=1` says it is inside the TV channel page, which it talks to by `postMessage`.

- `src/watch/styles.js` lists each programme's chapters. **To add one,** copy a line. The same `seed` always plays the same battle, and `from` is the round it is joined in. If a rule or a mission changes, a battle may go another way, so watch the chapters it touches.
- `src/watch/watch.js` taps the board and presses the buttons as a player would. `eye.js` is its camera, `thinker.js` thinks in a worker, and `player.js` is the player that `tools/autoplay.js` checks the balance with.
- The player's saves are out of its reach. The first script in `index.html` gives such a visit its own storage, in memory, before anything else runs.
- `&fast=8` runs it eight times as fast, for testing.

## Making a hit feel heavy

Everything a blow looks and sounds like is in five files, made to be used again for new moves. None of it touches the rules.

- `src/scene/blows.js` has a list of styles, such as `slam`, `butt` and `gun`. `weigh()` works out how big a moment a blow is, `blows.follow()` sends the camera to watch, and `blows.land()` does the flash, splinters, dust, jolt and pause.
- `src/scene/camerawork.js` moves the camera and holds time still: `cam.shot()`, `cam.knock()`, `cam.freeze()`, `cam.slow()`. A shot always finds its own way back. Nobody who asks their device for less movement gets any of it.
- `src/scene/effects.js` has the pieces: `flash`, `sparks`, `chips`, `smoke`, `streak`, `crack`, `ring`, `bolt` and `lob`. The bigger attacks add `fire`, `gout` (a tongue of flame), `gather` (light drawn in), `trail` (a ribbon behind a weapon), `wave`, `rays`, `slash` and `beam`.
- `src/scene/actors.js` has `BODY`, which is how a body moves for each style, and how people take fright and run. `launch()` throws somebody in the air, turns them over and lands them on their feet, ready to run.
- `src/scene/onslaughts.js` gives each hero an attack of their own. `mightOf()` says how much of the machine they are by now, from 0 to 1, and everything grows with it: dust and muscle at first, fire, shockwaves and beams at the end. A blow that ends something is `epic`, and goes higher and slower.

To give a hero another attack, move them with `a.pose()`, turn a machine part with `a.limb()`, and call `a.hit()` as it lands. Under reduced motion everyone keeps the plain blows.

Heroes' blows bring the camera a little closer, and driving somebody off brings it closer still. Enemies' ordinary blows don't move it, so their turn stays easy to follow. `farmhammer.stage.cam.shot({ x: 0, z: 0, see: 6 })` tries a shot from the browser's console.

## Layout

| Path | What it holds |
| --- | --- |
| `index.html`, `src/main.js` | The app: screens, taps and turn order |
| `src/campaign/` | The mission list, and what has been won |
| `src/missions/` | One file for each mission except The Bell: map, waves, special rules and story |
| `src/battle/` | The rules, the map, the units and the human side's choices. No drawing, so it runs in tests |
| `src/scene/` | The 3D places, the figures and their movement |
| `src/watch/` | The game playing itself, and the player that knows how |
| `src/render/` | Materials, light, the finished picture and how sharp to draw it |
| `src/ui/` | The campaign map, scenes, squad choice, health tags, order card and sound |
| `assets/` | Icons, fonts, 3D models, music and sound effects |
| `vendor/` | three.js, bundled and checked in |
| `tools/` | Scripts that prepare models, sculpt stand-ins, make the music and sounds, and check balance; not needed to play |
| `sw.js` | Offline support. New files must be added to its list |
| `docs/` | The game bible |

## Art

The look is realistic 3D at night. Boxer, the shed, the skull and the war machine (`engine.glb`) were generated with Meshy from our own written designs. Everyone else, the livestock and most of the scenery are free community models, listed with their makers in `assets/models/community/README.md`. The game does not load that folder. It loads smaller copies that `tools/build-cast.mjs` makes:

- `assets/models/cast/` has one file for each figure. The script gives each one six bones (hips, body, head, two legs and the arm that strikes), separates what they carry so they can drop it, and adds our own grafts and tools. Tallow is a farm girl's dress with a sheep's head. Pockets is an otter with a longer face, round ears and a thin tail.
- `assets/models/props.glb` and `livestock.glb` hold several pieces each. Place one in a scene with `pile.put('hay', x, y, z)`.
- `assets/models/standins/` holds the old hand-sculpted figures. Only the script uses them, for the tools and grafts.

`src/scene/actors.js` sets how far each figure strides and swings. `src/scene/models.js` says which files each mission needs, and a test checks that nobody is missing.

The fonts are Grenze and Grenze Gotisch, under the SIL Open Font License.

### The gothic look

Iron, brass and light from inside, for whatever is built, worn or pressed. The farm's burns amber and grew on its heroes. The other side was issued with theirs, and it burns cold blue.

- `src/scene/forge.js` has the shapes: `lancet` arches, `spire`, `pipe`, `chain`, `banner`, `lightWindow`, `share` (a ploughshare) and `furrowArch`, the Fold's emblem. A `Forge` joins them into one mesh, so a richly made thing costs one draw.
- Heroes go from a plain animal to a machine in stages: Boxer 0 to 5 (`src/scene/regalia.js`), the others 0 to 4 (`src/scene/augments.js`), where 1 to 3 follow the grafts they win. Each part has a stage, a name and a bone, and may have a `joint` it turns about.
- `src/scene/wardrobe.js` joins whatever is worn into one mesh on the hero's bones, so it costs one draw. Across the field it is a simpler shape, and every rivet shows when the camera is close. `actor.wear(stage)`, `actor.pieces`, `actor.kindle(k)` and `actor.joints` are for scenes and moves.
- `src/scene/liveries.js` has what each kind of enemy wears, from a few shared pieces fitted by a table of measurements. `src/scene/livery.js` joins it to the body, with one material that draws both, so an enemy still costs one draw. The Squire's men have none until the iron falls (`forms.js`), and the Masters' animals take theirs off when they are freed.
- `src/scene/cathedral.js` is what the Thunderplough carries. It burns cold while the Masters have it.
- `src/scene/places/title.js` is the cathedral behind the title.
- `src/ui/gothic.css` has the colours, the iron plates that panels and buttons are made of, and the lancet seals on the map. `tools/make-iron.py` makes the sheet of iron behind them.
- `tools/make-lettering.py` forges the title's lettering from the game's own font.

### How the iron came

The game starts on a plain farm. `src/battle/forms.js` lists the stages a creature goes through, and the mission each is first seen in, so a mission always shows them as they were at that point in the story and nothing about it is saved. Boxer has six, from a carthorse with a bad arm to the whole machine. The other heroes have five, which follow their grafts.

Three filmed scenes tell it, in `src/scene/films`: `dusk` (the last ordinary evening, before The Long Barn), `fall` (the sky comes open, before Falling Iron) and `graft` (somebody puts the iron on: any hero, any stage). An acted scene hands over to one with a beat such as `{ film: 'graft', id: 'boxer', form: 1 }`. A tap goes to a film's next shot, Skip ends it, and with less movement asked for it plays as still pictures. `src/missions/changes.js` has ten short scenes built round `graft`, each played before a mission: Boxer's four later stages and everybody else's first. The plain farm is `src/scene/places/home.js`, and the torn sky, gates and reliquary are `src/scene/places/thefall.js`.

### Places in close detail

Every battlefield is drawn this way. The files are in `src/scene/places/`, and they share:

- `src/scene/ground.js`: one floor with cobbles, a worn slab for each hex, mud, puddles that show the sky and the fires, and window light thrown across it. The place says where shade, water and mud lie.
- `src/scene/weather.js`: rain, mist, fire, embers, shafts of light and halos. Each is one thing to draw.
- `src/scene/plants.js`: grass, ivy and fallen leaves.
- `air.clouds`, `air.rift` and `air.finish` in `src/render/lit.js`: the sky, and the contrast and colour of the whole picture. A place that sets none of them looks as it always did.
- `src/scene/floors.js` and `places/setting.js`: `layFloor` and `setUp` lay the ground and hang the weather, lights and halos that a place asks for.
- `src/scene/places/gothic.js`: the iron cathedral. `front`, `spire`, `stack`, `rib`, `banner`, `chain` and more build it, and `strew` puts things round the edge of the board, measured from the edge.
- `pile.relic(name, ...)` in `src/scene/yard.js`: ruins, dead trees, graves, wells and lanterns from `relics.glb`. They share one picture, so all of a place's relics are drawn at once.
- `src/scene/life.js`: birds, and farm animals that graze, wander, and run from anyone who comes near and from sparks. A place lists its own in `wild`: `{ herd: ['sheep', 'hen'], birds: { kind: 'rooks', count: 12 }, keep: [[x0, z0, x1, z1]] }`. They are only for looking at, and never touch the rules.
- `ATLASES` in `tools/build-cast.mjs`: makes `relics.glb` and `herd.glb`. To add a piece, list it there and run `node tools/build-cast.mjs relics herd`.
- `assets/surfaces/`: pictures of cobbles, mud and rough stone, made from noise by `tools/make-surfaces.mjs`.

## Speed on phones

- **Heavy models are thinned.** `tools/thin-models.mjs` took Boxer, the war machine, the skull and the tractor down by a tenth to a half, with no difference to see on a phone.
- **Models are squeezed** with whole-number positions and meshopt compression. `tools/build-cast.mjs` and `tools/prepare-models.mjs` do it for you. For any other new model, run `node tools/squeeze-models.mjs <file>`; a test fails if one was missed.
- **Models get lighter when they are small on the screen.** `tools/far-shapes.mjs`, which the squeezing does for you, puts three versions of every big shape in its file: whole, a lighter one for the board, and a very light one for its shadow. They share their points, so a file grows by about a tenth. `src/scene/levels.js` picks one each time a mesh is drawn, and makes light shadows for shapes built in the game. Wrap a new mesh in `thin()` to use it.
- **The page asks for the title's models before the scripts run.** The list in `index.html` must match `NAMES` in `src/scene/models.js`, and a test checks it. Offline saving starts once the title shows, so it doesn't compete with the first download.
- **A slow phone gets a smaller picture.** `src/render/pace.js` times moving frames and draws fewer pixels when they fall behind, and starts near there next time.
- **Whoever is far away is drawn more simply.** `pared` in `src/scene/body.js` thins the iron, the enemies and the Thunderplough when the game starts, and `draw` in `src/scene/stage.js` swaps in the full shapes when the camera comes close.
- **Limits for a battle:** about 13 men on the board at the start, 160,000 triangles and 90 draws for the picture, 8,000 triangles for a new figure, 1 MB of extra download for a mission, and no new lights.

## Music and sound

The music and effects are our own, written as code in `tools/audio/` and rendered by `node tools/make-audio.mjs` (needs ffmpeg). No samples, existing tunes or paid generators are used for them. The farmers' voices are the one exception: see below. One melody, the Furrow Theme, runs through the title, the battle, the war machine and the victory.

Game code only needs `src/ui/sound.js`:

```js
sound.music('thunderplough');  // title, battle, thunderplough, walk, victory, defeat, or null for silence
sound.play('stomp');           // any effect named in src/ui/audio-list.js
```

- `hud.screen()` already picks the music for the title, map and battle screens.
- `sound.music('thunderplough')` plays the 13-second arrival first, with footfalls at 6.7, 8.3, 10, 10.8, 11.7 and 12.5 seconds, then the war machine's theme. Pass `{ arrive: false }` to skip the arrival.
- `sound.play('won')` and `sound.play('lost')` play the endings.
- Any button with `data-sound="all"` or `data-sound="music"` works as a switch.

### The farmers' taunts

The farmers shout as their turn starts, when they land a blow, when they take one, when the player is slow, and as they run. The words are ours. The voices are computer-made (ElevenLabs, through Creative Claw, with paid credits), and every voice has an accent of its own: two from Yorkshire, and Cornish, Scouse, Geordie, Cockney, Scots, Welsh and Brummie. Hired Hands are dealt a different one each battle.

- `src/missions/taunts.js` has every line, when it is said and the gesture that goes with it. `src/scene/gestures.js` has the gestures, and `src/ui/taunter.js` picks who shouts and when. The story's own lines always come first.
- `node tools/make-voices.mjs <folder of recordings>` cuts the recordings into `assets/audio/voices/`, one small file per voice, and writes `src/ui/voice-list.js`. A battle only fetches the voices of the men in it. The recordings are not kept here.
- To add a line: record it, add its times to the tool and its words to `taunts.js` under the same id. A test checks that they match.

## House rules

- `main` only changes by pull request, and only Will merges.
- Humans are driven off the farm, never killed.
- Names, factions, art and rules text are our own.
