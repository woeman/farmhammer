# 2. Falling Iron

**The beat:** they bury Old Major, his skull lights, and the sky starts dropping pieces of something. The Squire's men see it too.

![Map of Falling Iron](maps/2-falling-iron.svg)

| | |
|---|---|
| **Place** | The top field at night: furrows, a low rise, broken hedges. Amber streaks fall far off |
| **Squad** | 1 Boxer, 2 Tallow, who carries the lantern |
| **Enemies** | Two Hired Hands. Two more come in round 2, then two and a Fowler in round 4 |
| **Win** | Pick up all three grafts |
| **Lose** | A man carries a graft off the top edge, or both heroes are down |
| **Extra goal** | No man ever picks up a graft |
| **Reward** | Lambing Lamp, for Tallow |

## Special rules

- **Grafts land in rounds 1, 3 and 5**, on the hexes marked 1, 3 and 5 on the map. The hex glows one round before.
- A hero who ends a move on a graft picks it up for good.
- A man who ends a move on one lifts it and heads for the top edge with 1 less Stride. If he runs, he drops it where he stood.
- Men prefer grafts to fighting. Fowlers prefer fighting.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-1.js`. The farm stands round the grave with bowed heads. The skull and the iron arm arrive while Nettle is asking for a sign.

*Dusk, the top field. They have come to bury Old Major.*

- **Tallow:** *(whispering)* Somebody should say something.
- **Nettle:** *(whispering)* You say something.
- **Tallow:** *(whispering)* I'm counting.
- **Quill:** He weighed three hundred and four pounds.
- **Nettle:** *(whispering)* That's your speech?
- **Quill:** *(quietly)* I had more. It has gone. I liked him very much.
- **Nettle:** He sat on my dinner once. For a day.
- **Nettle:** *(quietly)* I'd let him do it again.
- **Augusta Gilt:** He was the oldest of us, and he never once told us what to do. I found it very annoying.
- **Augusta Gilt:** *(quietly)* I'd give a year's dinners to be annoyed by him tomorrow.
- **Boxer:** *(quietly)* I dug it square. He liked things square.
- **Tallow:** *(quietly)* It's a lovely hole, Boxer.

*Under the earth, a light comes on. Boxer lifts out the skull. Amber burns in its eyes.*

- **Nettle:** *(whispering)* Is he... is that him?
- **Tallow:** *(quietly)* No. That's a lamp somebody left on for us.
- **Nettle:** Well, if you can hear us, Major! Send us a sign! A small one will–

*Something falls out of the sky and hits the field like a dropped anvil. Everyone jumps.*

- **Nettle:** *(shouting)* I SAID SMALL!

*Black iron, brass, amber glass. It unfolds beside Boxer, and waits the way a good dog waits.*

- **Quill:** It is approximately the length of your arm, Boxer.
- **Quill:** *(quietly)* It is exactly the length of your arm.
- **Boxer:** Does it want something?
- **Tallow:** I don't know. It doesn't say.
- **Boxer:** Well. It came all this way.
- **Nettle:** You can't just put on things that fall out of the–
- **Boxer:** It's warm.
- **Tallow:** More of it's coming down. And there are lights in the lane.
- **Boxer:** How many?
- **Tallow:** Fewer than us. More than two.
- **Nettle:** That's three.
- **Tallow:** Then it's three. They'll want whatever falls. So we get to it first.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Tallow** | The skull warms up when we're brave. Each round, a little more. Spend it on each other. |
| First graft picked up | **Tallow** | This one's got a hoof like a goat's. Oh, she'll be unbearable. |
| Round 2, a man arrives | **Hired Hand** | Squire says anything that falls on his land is his! |
| A man lifts a graft | **Boxer** | He's carrying it. Stop him and he'll drop it. |
| Second graft picked up | **Boxer** | It has rivets in. Quill likes rivets. |
| First man runs | **Tallow** | Look at the light! It liked that. |
| Light reaches 5 | **Tallow** | It's full nearly to the brim. I think he's got one more dream in him. |
| Round 4, the Fowler arrives | **Fowler** | It's rock salt, lads! It only stings! Mostly! |
| Third graft picked up | **Tallow** | That's all of them. Home, before he sends the rest. |

Major's Dream is taught here: when Light first reaches 5, highlight the lantern and explain it. Don't force the player to use it.

## Scene 2: after the battle

*The long barn. Two grafts lie on the straw. Nettle and Quill stand in front of them, pretending not to be excited.*

- **Nettle:** It's just a leg. I've got legs.
- **Tallow:** You've got three and a limp.
- **Nettle:** I've got three and a STYLE.

*She puts it on. She jumps over the hay cart. She jumps back over the hay cart.*

- **Quill:** Mine appears to be a rivet gun. I have never wanted anything before. It's very distracting.
- **Gilt:** They're wonderful. They're also from a stranger, and we don't know the price.
- **Gilt:** From now on, let's look each one over before anybody wears it. That's all. Just look.
- **Tallow:** That's fair.
- **Boxer:** It doesn't hurt. If anybody's wondering.

## Glimpse

> A long line of animals crossing a dark field, each with a lantern. One goes out. The two beside it lean in, and nobody stops walking.

## Notes for building

- Tallow's lantern is new here, so the Light bar should appear for the first time as she takes it.
- A graft lands as an amber streak, a thud and a small ring of lit soil. It should feel like a present, not a weapon.
- This is meant to be gentle. The squad has only two heroes and the lesson is where to go, not how to survive.
