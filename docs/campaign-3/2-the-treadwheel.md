# 2. The Treadwheel

**The beat:** the wind has dropped, so somebody has to walk the mill round. Marrow offered. That was three days ago, and she hasn't stopped.

![Map of The Treadwheel](maps/2-the-treadwheel.svg)

| | |
|---|---|
| **Place** | The round floor of the mill at dusk. A great wooden wheel fills the middle, with Marrow in it. Four drive belts run to the walls. White light drips from the ceiling like water |
| **Squad** | Tallow, Nettle, Pockets and Clarion. There is nobody else left to ask |
| **Enemies** | Marrow, two Latchkeepers and a Trustee, then waves |
| **Win** | Marrow wakes. The others stop when she does |
| **Lose** | Every hero is down |
| **Extra goal** | All four belts are off before she wakes |
| **Reward** | Quiet Heart, for Marrow |

## Waves

| Round | Arriving at the top |
|---|---|
| 2 | A Ram |
| 3 | Another Ram |
| 4 | Two Latchkeepers |

## Marrow

| Hold | Guard | Stride |
|---|---|---|
| 36 | 2 | 0 |

- **She walks and never moves.** The wheel turns under her. She can't be pushed, and Waking around her does nothing.
- **Curdle, one turn late.** At the end of each enemy turn she marks a hex, and the six around it, where she can catch the most heroes. At the start of the next enemy turn it lands: 4 Grit from each hero there, whatever their Guard, and 2 less Stride next turn. The player always has a full turn to walk out.
- **The belts:** a hero on a belt's hex or next to it can use their act to pull it off. Each belt takes **3 Hold** off her, whatever her Guard.
- She has the most Hold of anyone in the game. Spreading out for the belts and closing in for Shoulder to Shoulder both work.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-3.js`. Marrow is walking in the picture all the way through, and her tread goes on under the talk. The Trustee has a gold button until Pockets stands next to him.

*The mill. No wind for a week. Something heavy is walking.*

- **Tallow:** She said she'd do an hour. That was Monday.
- **Pockets:** It's Thursday.
- **Nettle:** She hates that wheel. Eleven years she walked one. Why would she offer?
- **Tallow:** *(quietly)* Because Gilt asked who could. And everybody looked at the floor.
- **Clarion:** *(whispering)* We're doing it again.
- **Pockets:** *(quietly)* I looked at the ceiling. I've felt sick about it since Monday.
- **Clarion:** *(shouting)* MARROW! IT'S US! YOU CAN GET DOWN NOW!
- **Trustee:** She's doing marvellously. We'd rather she wasn't distracted.
- **Pockets:** That's a beautiful button.
- **Trustee:** Isn't it? Miss Gilt gave it to me herself. It means I'm trusted.
- **Tallow:** When did she last sit down?
- **Trustee:** Sitting isn't on the form. There's "walking" and there's "finished".
- **Tallow:** *(quietly)* And who says when it's finished?
- **Trustee:** Do you know, nobody's ever asked.
- **Trustee:** Now, if you'll excuse... where's my button?
- **Pockets:** What button?
- **Nettle:** He's not trusted any more! Can I hit him?
- **Tallow:** Belts first. The wheel drags her round, and the belts drag the wheel.
- **Tallow:** And nobody looks at the floor.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Marrow** | *(flat)* Round. |
| Straight after | **Tallow** | Marrow. You can stop. Nobody's cross. |
| First Curdle is marked | **Pockets** | She's aiming! She's never missed! MOVE! |
| First Curdle misses | **Clarion** | She gave us time. She never gives anybody time. She's in there! |
| First belt off | **Pockets** | One belt! Listen, the wheel's lighter! |
| Marrow first loses Hold | **Marrow** | *(flat)* Round. ...Round. |
| Below 24 Hold | **Nettle** | You kicked a man through a hedge once! It was the best day of my LIFE! |
| Below 12 Hold | **Marrow** | Every step sounds like... |
| Straight after | **Tallow** | Like wood. All but one. Come on. You were the one I could hear. |
| Win | **Marrow** | That one. |
| Lose | **Tallow** | We'll come back. Tell her we're coming back. She'll hear. |

## Scene 2: after the battle

*The wheel creaks to a stop. It is the quietest the farm has been for weeks. Marrow stands in it with her head down. The light on her graft goes amber, slowly, from the edges.*

- **Marrow:** How long?
- **Tallow:** Three days.
- **Marrow:** It said round. So I went round.
- **Marrow:** It was easier than Thrale. That's what was wrong with it.

*Nobody knows what to say. Nettle leans on her. It is the only thing she can think of. Marrow lets her.*

*Pockets has gone up the ladder. He looks into the place where the light is kept.*

| If the farm shares its light | If the farm stores its light |
|---|---|
| **Pockets:** All the pipes are shut. All but one. It goes to the farmhouse. | **Pockets:** The cistern's full. It's brimming. And it's white right to the bottom. |

- **Pockets:** We've been freezing for six weeks. There's a year of light up here.

*Gilt is waiting outside, with a blanket.*

- **Gilt:** She could have hurt you all. She ought to rest somewhere we can keep an eye on her.
- **Marrow:** No.
- **Gilt:** Marrow, I only...
- **Marrow:** I'll rest where I like.

*They walk home. Tallow goes to tell Boxer about it, because he likes to hear that people are all right. His stall is swept. His collar isn't on the hook.*

## Glimpse

> The inside of a mill. A cow, a horse and two goats are walking the wheel together, on a day with no wind. They are telling each other a joke. It isn't a very good one.

## Notes for building

- Her tread is the music. One heavy step on each beat. It slows as she wakes, and the last sound in the battle is a single step on the one loose board.
- Mark the blast clearly, with an outline and a shape as well as a colour. She must feel terrifying and fair.
- Her lines get shorter all through this campaign. Don't let anybody comment on it.
- Boxer's empty stall is held for two seconds. No music.
