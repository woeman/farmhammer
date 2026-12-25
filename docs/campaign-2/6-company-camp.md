# 6. The Company Camp

**The beat:** Boxer is asleep and the Company is only a mile away, getting ready. Three small animals go to ruin its week.

![Map of The Company Camp](maps/6-company-camp.svg)

| | |
|---|---|
| **Place** | Neat rows of grey tents at night. Pools of lamplight. A tea urn as big as a cow, hissing gently |
| **Squad** | 1 Pockets, plus 2 picks. Suggested: Tallow and Nettle. Boxer is not available |
| **Enemies** | Two Navvies, a Surveyor, a Chainman and a Clerk, standing watch. More if the alarm goes up |
| **Win** | Do all 4 jobs, then have every standing hero in the bottom two rows |
| **Lose** | Every hero is down |
| **Extra goal** | Win without raising the alarm |
| **Reward** | Burglar's Wrist, for Pockets |

## The four jobs

Each takes one act from a hero next to it, in any order.

| Job | What happens |
|---|---|
| **Powder** | Wet it. The Blasters blame each other |
| **Boiler** | Loosen one nut. Pockets keeps the nut |
| **Plans** | Take the big folder from the Director's table |
| **Tea** | Let the urn run dry. This turns out to be the worst of the four |

## Sneaking

- **Until the alarm, the humans don't move or attack.** They are bored, and looking the other way.
- **The alarm goes up** if a hero ends the squad's turn in lamplight (the pale hexes), or if a hero attacks a man and he doesn't run from that one hit. Moving through lamplight is safe.
- **A man who runs before the alarm** goes home quietly. He was looking for a reason.
- **After the alarm** everyone wakes and fights as normal. Two Navvies come from the top that same round, again 2 rounds later, and again 2 rounds after that.
- The alarm isn't a loss. The mission becomes a fighting retreat, and it can still be won.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-2.js`. All of it is whispered, except by Nettle.

*A ditch by the Company's camp. Nobody makes a sound.*

- **Pockets:** *(whispering)* Two locks, four lamps, and a tea urn. Lovely. Just the three of us, then.
- **Hasp:** *(whispering)* Good evening.
- **Nettle:** *(shouting)* How does he DO that?
- **Tallow:** *(whispering)* That was a shout, love.
- **Nettle:** *(shouting)* That was my whisper!
- **Hasp:** *(whispering)* Miss Gilt thought you might like some company. In case of doors.
- **Pockets:** *(whispering)* I have never needed help with a door in my life.
- **Hasp:** *(whispering)* No, sir. I expect that's why she thought of it.
- **Pockets:** *(whispering)* What does that mean?
- **Tallow:** *(whispering)* Eyes front. Powder, boiler, plans, tea. Four things, then out. Nobody plays the hero.
- **Nettle:** *(whispering)* What if there's a really good opportunity to play the hero?
- **Tallow:** *(whispering)* Nettle.
- **Nettle:** *(whispering)* I'm only asking what the size of it would have to be.
- **Tallow:** *(quietly)* Boxer's lying on his side in that barn. He can't lift his head.
- **Tallow:** *(quietly)* So we'll do it the small way. Tonight, small is what he needs.
- **Nettle:** *(whispering)* I can do small.
- **Hasp:** *(whispering)* Mind the lamps. Walk through one if you must. Never stop in one.
- **Pockets:** *(whispering)* I was about to say that.
- **Nettle:** *(whispering)* Can we steal the urn?
- **Pockets:** *(whispering)* Nettle, my old love, we can do something much worse to it.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Pockets** | *(whispering)* Stay out of the lamps. Walk where it's rude to walk. |
| A man runs before the alarm | **Navvy** | *(whispering)* I'm not even going to ask. Good night. |
| Powder | **Pockets** | One bucket. Very sad. No more bangs. |
| Boiler | **Pockets** | A nut for my collection. |
| Tea | **Navvy** | *(far off)* The urn's empty. Lads? The URN. It's EMPTY. |
| Plans | **Pockets** | Got the folder. There's a letter in it. That's odd. That's one of our envelopes. |
| The alarm | **Clerk** | ANIMALS! In the CAMP! Without an APPOINTMENT! |
| Straight after | **Nettle** | Oh no. An opportunity. |
| All jobs done | **Tallow** | That's four. Out, out, out. |
| Win, no alarm | **Hasp** | Beautifully done, sir. I hardly heard you. I did hear you. |
| Win, after the alarm | **Tallow** | One, two, three. That's all of us. Next time, quieter. |

## Scene 2: the letter

*The ditch again. Pockets holds the letter up to Tallow's lantern.*

- **Pockets:** "To The Farmhouse, Coldharrow. Thank you for your enquiry about our terms."
- **Tallow:** The farmhouse is locked. There's nobody in the farmhouse.
- **Pockets:** "We look forward to doing business. W. Slate, Director." It's dated the week of the vote.
- **Hasp:** May I take care of that for you, sir?
- **Pockets:** No. You may not.

*The barn, before dawn. Gilt reads the letter twice. She isn't angry. She sits down.*

- **Gilt:** Yes. I wrote to them. I asked what they'd want for leaving us alone.
- **Gilt:** I'd ask anybody. I'd ask the devil, if it kept Boxer out of that machine.
- **Tallow:** You could have told us.
- **Gilt:** I should have. I didn't want to frighten anyone. That was wrong of me, and I'm sorry.
- **Pockets:** What did they want?
- **Gilt:** The hill.

*Nobody says anything. Up on the hill, there is a light on in the mill, and somebody hammering.*

- **Gilt:** Let the post come to me first from now on. Then at least it's only one of us who worries.

## Glimpse

> A letter on a kitchen table, folded in three. The seal is a hoof mark. Somebody has written on the outside, very neatly: "Agreed."

## Notes for building

- Gilt's apology must be real, and played straight. A player who believes her should feel right to, and so should one who doesn't.
- Keep the camp homely: socks drying, a half-played game of draughts. These are people, and they want their tea.
- Show lit hexes clearly, with a pattern as well as a colour. Warn before a move that would raise the alarm.
- The jobs are for the story. They don't change the numbers in mission 7.
