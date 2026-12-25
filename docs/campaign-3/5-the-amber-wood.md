# 5. The Amber Wood

**The beat:** in the wood there is a lamp that has been amber for three generations, because nobody has ever kept it. Then the farm comes to bring everyone home.

![Map of The Amber Wood](maps/5-the-amber-wood.svg)

| | |
|---|---|
| **Place** | An old wood at night in the thaw. Fallen trunks, standing stones, and four iron lamp posts with nothing in them. The last farm's road ran through here once |
| **Squad** | 1 Quill, plus 3 picks from Tallow, Nettle, Pockets, Clarion and Marrow. Suggested: Tallow, Nettle and Marrow. Boxer is asleep by the fire |
| **Enemies** | Two Latchkeepers, a Ram and a Crier, then waves |
| **Win** | Light all 4 lamp posts |
| **Lose** | Every hero is down |
| **Extra goal** | All four heroes have carried the lamp |
| **Reward** | Passed Flame, for Quill |

## Waves

| Round | Arriving |
|---|---|
| 2 | A Ram from the left and a Latchkeeper from the right, on row 2 |
| 3 | A Trustee and an Ox, at the top |
| 5 | A Latchkeeper from each side on row 5, and a Ram at the top |

## Handing on

The new rule, and the heart of the campaign. Quill starts with **Damson's lamp**.

- **Hand it on:** once a round, at any time in the squad's turn, the hero with the lamp can pass it to an ally next to them. It is free, and it doesn't use up a move or an act.
- **Warmth:** the first time each hero takes the lamp in a battle, the squad gains **1 Light**.
- **Lighting a post:** the hero with the lamp, next to a post, uses their act.
- **Nobody lights two in a row.** After lighting a post, a hero has to hand the lamp on before the squad can light another. The lamp dims in their hands to show it.
- If the hero with the lamp goes down, it drops on that hex, as the skull does, and the next hero to end a move there picks it up.
- If Tallow is carrying it, *Keeper* works as usual.

A squad that stays close and passes the lamp down the line will be quicker than one hero running.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-3.js`. Damson is blind and never looks at whoever is talking. Boxer is asleep. Tallow walks round to Quill for the last number.

*A hollow in the wood, three nights later.*

- **Nettle:** *(whispering)* There's a hen in his chimney.
- **Tallow:** *(whispering)* It's keeping her warm. Shh. I'm counting.
- **Damson:** You'll be the goat.
- **Nettle:** You can't see! How did you know?
- **Damson:** I've got a nose.
- **Tallow:** *(quietly)* Seventeen. Eighteen.

*She comes to Quill, and stops. She puts a hand on her head, and leaves it there.*

- **Tallow:** *(quietly)* Nineteen.
- **Quill:** *(quietly)* You said I would be.
- **Nettle:** *(quietly)* I'm not crying. It's the hen.
- **Quill:** That lamp should fade. I've measured it for six weeks. It has not faded by one hundredth.
- **Damson:** Nobody's ever had it two nights running.
- **Damson:** Keep it, and it goes cold. Hand it on, and it doesn't. That's all there is to know.
- **Quill:** That's the price! That's the thing it never told us!
- **Damson:** *(quietly)* It isn't a price, girl. It's just what light is like.
- **Quill:** *(quietly)* I had eleven pages of sums.
- **Nettle:** *(whispering)* White lights. In the trees.
- **Tallow:** *(quietly)* They've come to take us home.
- **Damson:** Four posts, on the old road. Light them, and they'll see where they're walking.
- **Nettle:** And I get a turn with the lamp?
- **Damson:** You all do. That's the point of it, goat.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Trustee** | *(far off)* You're all forgiven! Come back and it won't be mentioned! |
| Straight after | **Nettle** | Forgiven for WHAT? |
| The lamp is first handed on | **Quill** | It's brighter. It got brighter when I let go of it. |
| First post lit | **Damson** | That's one. Who's next? |
| The same hero tries again | **Tallow** | It's gone dim on you. Pass it over, quick! |
| Round 3, the Trustee | **Trustee** | Miss Gilt says nothing more will be said! She's put it in writing! |
| An Ox wakes | **Ox** | Is that a fire? Can I sit by it? Only for a bit. |
| Three posts lit | **Clarion** | One more! I can see the whole road! |
| All four have carried it | **Tallow** | There. Now it's everybody's. |
| Win | *(no words)* | The fourth post catches. Light runs down the old road like water, all the way to the gate. |

*Every Wintered animal in the wood stops, and turns to look. One by one, their locks fall open.*

## Scene 2: after the battle

*The hollow is crowded. Woken animals are sitting with strangers, eating soup. Nobody has asked them anything. The lamp is going round.*

- **Quill:** I wanted it to run to everybody. Gilt wanted some put by.
- **Quill:** You've done both. It's one lamp. You keep it, and you never keep it. I should have drawn THAT.
- **Tallow:** What happened to your grandmother's farm?
- **Damson:** We won. Same as you. Drove the masters off, sang about it for a week.
- **Damson:** Then somebody looked after the key.
- **Damson:** He was good at it. He got tired. A Company wrote to him, and he wrote back. "Agreed."
- **Damson:** They took the mill. They took my grandmother's brother, in harness. She buried the machine.
- **Pockets:** And him? The one with the key?
- **Damson:** He stayed in the house. So did his children. They forgot they'd ever been anything else.
- **Tallow:** *(slowly)* Same nose.

*Boxer is awake. Nobody knows how long he has been listening.*

- **Boxer:** Did anybody ever go back for them? The ones inside?
- **Damson:** No. We were frightened, and we had a nice fire.
- **Boxer:** I think we'd better go back.

## Glimpse

> A field with no edges. A line of animals is walking across it with one lamp between them. Far behind, small and plain, there is a boar, taking his turn.

## Notes for building

- When the lamp is handed on, both heroes should light up for a moment. It must feel good every single time.
- Damson isn't a prophet. She is an old woman who has told this story too often, and it still hurts.
- The new rule must be shown in the first turn: start two heroes next to Quill, and have the lamp lean towards them.
- This is the one mission where the light on the board gets warmer as the player wins. By the last post it should look like the first night of campaign 1.
