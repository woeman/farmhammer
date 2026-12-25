# 4. The Low Road

**The beat:** the Thunderplough is walking away from the farm in the dark, with strangers pulling its levers and Boxer inside. He isn't fighting them. He said he'd go.

![Map of The Low Road](maps/4-the-low-road.svg)

| | |
|---|---|
| **Place** | The low road before dawn, 13 rows deep, in thaw and mud. Woods on both sides. The machine fills the road, lit white from inside |
| **Squad** | 1 Tallow, plus 3 picks from Nettle, Pockets, Clarion and Marrow. Suggested: Nettle, Clarion and Marrow. **Quill joins in round 3** |
| **Enemies** | Two Navvies, two Chainmen and a Latchkeeper, then waves. And the Thunderplough |
| **Win** | Undo all 8 buckles on Boxer's harness |
| **Lose** | The machine reaches the top of the map, in round 7, or every hero is down |
| **Extra goal** | No hero is caught by *Furrow* or *Thresh* |
| **Reward** | Long Road Boots, for Quill |

## Waves

| Round | Arriving |
|---|---|
| 2 | A Navvy from each side, on row 4, and a Chainman from the left |
| 3 | A Navvy from each side and a Surveyor. **Quill** joins the squad, at the `+` |
| 4 | A steam tractor and a Chainman, at the top |

## The machine is on the wrong side

Mr Penny and his men have rigged ropes to the levers. They pull one lever each enemy turn, before anyone else moves, always in this order:

| Round | Lever | What it does here |
|---|---|---|
| 1, 3, 5, 7 | **Furrow** | It walks 2 hexes up the road. Heroes in the way are shoved aside and lose 3 Grit |
| 2, 6 | **Thresh** | Heroes within 3 hexes in front of it lose 3 Grit |
| 4 | **Toll** | Every human on the map recovers 2 Nerve |

- **The next lever is always shown**, with the exact hexes it will hit. The story reason is Boxer: he looks where it is about to go.
- **"In front" is up the map.** Behind it and beside it are always safe from the machine.
- **Buckles:** a hero next to the machine can use their act to undo one. More than one hero can do it in a round.
- **It can't be attacked.** There is only a friend in there.
- It fills 7 hexes, as before, and starts on the hex marked Plough.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-3.js`. Boxer is only a voice from inside the machine. Mr Penny walks beside it with his book.

*The low road, before dawn. The Thunderplough goes by.*

- **Mr Penny:** Comfortable in there, sir? There's a good... I'm so sorry. I don't know what one says.
- **Boxer:** It's all right. Mind the ditch on your left.
- **Mr Penny:** Oh! Thank you. I'd have gone straight in.
- **Nettle:** *(whispering)* He's giving them DIRECTIONS!
- **Boxer:** There's a bolt loose by my knee. I'd tighten that, if I were you.
- **Nettle:** *(whispering)* He's MENDING it! They're stealing him, and he's MENDING it!
- **Mr Penny:** There's a form, sir. "Is the engine satisfied with its treatment?" You're the, um. The engine.
- **Boxer:** *(quietly)* Put yes. I don't want you getting into trouble.
- **Mr Penny:** *(quietly)* Everybody's so much nicer than it says in the file.
- **Pockets:** *(whispering)* He got in by himself, Tallow. He signed. What if he won't come out?
- **Tallow:** *(quietly)* There are eight buckles on that harness. I've done them up every time.
- **Tallow:** *(quietly)* He always says thank you. Every buckle. Eight times.
- **Nettle:** *(quietly)* So what's the plan?
- **Tallow:** We undo them. And he can say it eight times more.
- **Pockets:** *(whispering)* And the enormous feet?
- **Tallow:** Never stand in front of a horse, Pockets.
- **Boxer:** Is somebody up on that bank?
- **Boxer:** They'll catch their death. Somebody ought to tell them.
- **Nettle:** I'm going to rescue him, and then I'm going to kick him.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Tallow** | BOXER! |
| Straight after | **Boxer** | Tallow? You shouldn't be out. It's cold. |
| The first lever is shown | **Boxer** | It's going to go forward. Get out from the front. Please. |
| First buckle | **Boxer** | What are you doing? I said I'd go. |
| Straight after | **Tallow** | I know what you said! |
| Round 2 | **Mr Penny** | Could everyone stand back? It's rather large, and I'm rather new. |
| Round 3, Quill lands | **Quill** | Left rear leg, top strap! It sticks! Hit it with something! |
| Straight after | **Nettle** | QUILL! You're ALIVE! You're THIN! |
| Straight after | **Quill** | I am approximately both. Hit the strap! |
| Round 4, the Toll | **Boxer** | They're ringing it. They shouldn't ring it. It isn't theirs. |
| Four buckles | **Boxer** | Tallow, if I get out, who pays? |
| Six buckles | **Tallow** | Nobody! Nobody PAYS! You're not a price! |
| Round 6 | **Clarion** | That's the bridge up ahead! We're running out of road! |
| Win | *(no words)* | The last buckle falls. The white light goes out. The stable door swings open. |
| Lose, the bridge | **Boxer** | It's all right. Go home. It's all right. |

If the player loses, the retry starts straight away, with no scene. Nobody should have to sit with that line for long.

## Scene 2: after the battle

*The Company's men have gone up the road, at speed. Mr Penny is last. He takes off his hat to the machine, puts it on again, and runs. Boxer is still in the harness, with every strap undone. He hasn't moved.*

- **Boxer:** Did everyone get back?

*Tallow climbs up to the door. She is shaking.*

- **Tallow:** No.
- **Boxer:** Who's missing?
- **Tallow:** You are. You great lump. YOU are. I had fifty-eight, and I went round again, and it was you.
- **Tallow:** You always ask. Nobody ever told you that you were in it.

*He thinks about that for a long time.*

- **Boxer:** Oh.

*He climbs out. It takes a while. When he is standing in the road, he sees who is holding the lamp.*

- **Boxer:** Quill. They said you were away on the farm's business.
- **Quill:** I was, in a way. Hello, Boxer. I missed you by exactly a lot.

*From the farm, on the still air, comes Tattle's voice. It is early, and it is already the news.*

- **Tattle:** Shut the gate! Five of ours have gone over to the Company! Shut the gate!
- **Nettle:** Gone over to the... We just CHASED them down the...
- **Marrow:** Shut.

*They hear it close. Behind Quill, between the trees, there are other lamps. Every one is amber.*

- **Quill:** Come and meet some people. It isn't far. Bring him slowly.

## Glimpse

> The same road, long ago. A big horse in harness, walking away beside a man in a good coat. An old mare stands at the gate. She isn't waving. She is counting.

## Notes for building

- "You are" is the line the whole story has been walking towards since campaign 1. Give it all the time it wants.
- The machine as an obstacle should be awful to see and fair to play. The marked hexes never lie.
- Mr Penny is a decent man in a bad job. He is where the Company starts to come apart.
- The machine is left standing at the edge of the wood with its door open. The game shows it there on the campaign map.
- Quill's spanner, which has sat in her empty squad slot, goes back into her hand on this screen.
