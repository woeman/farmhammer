# 1. The Long Barn

**The beat:** Old Major tells the farm what he dreamed, and Boxer, who is no good at imagining things, walks straight into it.

![Map of The Long Barn](maps/1-long-barn.svg)

| | |
|---|---|
| **Place** | The long barn as the Fallow remembers it: pillars like a chapel, no roof, a harvest moon where the end wall was |
| **Squad** | Boxer, and Tallow from step 7. In the dream his ruined right arm is whole and made of amber light |
| **Win** | Do each step below, then walk through the door |
| **Lose** | You can't. At 1 Grit, Boxer stops losing it |
| **Light** | Hidden until step 7, when Tallow dreams herself in with a lantern. Major is alive, so there is no Major's Dream |
| **Extra goal** | Before leaving, walk back to the hex where Boxer began |
| **Reward** | None. The next mission brings the first grafts |

## Straw figures

They are made of straw and nothing else, so there is nobody in them to frighten. They ignore Panic and fall into a heap.

| Figure | Stuffing | Power | Guard | Stride | Reach |
|---|---|---|---|---|---|
| Straw figure | 5 | 3 | 0 | 2 | 1 |
| Tall straw figure, in a landlord's hat | 8 | 4 | 1 | 2 | 1 |

## Scene 1: before the battle

An acted scene, in `src/missions/intros-1.js`. Old Major is where the camera is, so the player sees the barn from where he lies. Everyone looks at him, and nobody lets him finish. The barn has a low beam, and Boxer finds it.

*The long barn, late. Rain on the roof.*

- **Old Major:** *(quietly)* Come in where you can hear. I've one story left, and not much wind to tell it.
- **Boxer:** *(quietly)* Sorry. That was the beam.
- **Nettle:** That was your head.
- **Boxer:** *(quietly)* Sorry, beam.
- **Old Major:** I was born in this barn. So was the debt on it. Only one of us was ever fed properly.
- **Nettle:** Is this the story?
- **Old Major:** This is me getting comfortable, Nettle.
- **Quill:** How long is it? Approximately?
- **Old Major:** Longer every time somebody asks.
- **Tallow:** Hush, all of you. Sixty-two under one roof, and nobody talking. Let me enjoy it.
- **Nettle:** I'm not talking! Who's talking? Quill's the one who–
- **Tallow:** Sixty-two.
- **Old Major:** *(quietly)* Last night I got up and walked out, and there was no wall. No hedge. No far side.
- **Old Major:** *(quietly)* Just a field, resting, under a harvest moon. Nobody had asked it for anything in years.
- **Nettle:** *(whispering)* What was there to eat?
- **Tallow:** *(whispering)* Nettle.
- **Nettle:** *(whispering)* It's a field! It's a fair question!
- **Old Major:** *(quietly)* And it was listening.
- **Quill:** *(whispering)* What did it say?
- **Old Major:** Not a word. That's how I knew it wasn't selling something.
- **Boxer:** Where is it?
- **Old Major:** *(quietly)* There's my lad. Right at the back, where he thought nobody would see him.
- **Old Major:** *(quietly)* Shut your eyes, Boxer. Walk until you can't smell the rain.
- **Boxer:** *(whispering)* I can smell something else.
- **Nettle:** *(whispering)* That's Quill.
- **Quill:** *(shouting)* I BEG YOUR PARDON?
- **Old Major:** *(quietly)* Keep walking, lad. Quickly.

## In the battle

| Step | What the player does | What they are told | Line |
|---|---|---|---|
| 1 | Move to the lit hex | Tap Boxer, then tap a hex | **Old Major:** That's it. One foot, then the other. You've done it all your life. |
| 2 | Hit one straw figure | Tap an enemy to see the damage. Tap again to do it | **Old Major:** There's always something in the way. Look close. It's only straw. |
| 3 | Beat two that hit back | Move, then hit. Two can surround you | **Boxer:** They hit softer than they look. |
| 4 | Beat the tall one | Guard takes 1 off each hit, so this takes two | **Old Major:** That one's got a hat. They're no harder for the hat. |
| 5 | Frighten one man away. He has 5 Nerve and stands still | **Nerve.** At 0 a man drops everything and runs home | **Old Major:** Mind yourself, lad. This one isn't straw. He's got a mother. |
| 6 | Frighten the middle one of three. The others have 1 Nerve left, so one hit clears them all | **Panic.** Every man within 2 hexes of one who runs loses 1 Nerve | **Old Major:** Three more. Each one's only here because the other two are. |
| 7 | Mend Boxer with Warm Light. He is brought down to 8 Grit, and the squad has 2 Light | **Light.** It pays for signatures, and comes from rounds and from men who run | **Tallow:** I only shut my eyes for a minute. Boxer, you look worn out. And whose lantern is this? |
| 8 | Make three ordinary Hired Hands run, who do hit back | A friend beside the target adds 1. Spend Light when there is some | **Old Major:** Here's the rest of them. Stand close, you two. It's the only trick we ever had. |
| 9 | Walk through the door | The way is open | **Boxer:** It's warm. Who left a light on? |

Nerve, Panic and Light each stop the game once, for three short lines and marks on the board. Until each thing has been done once, a sign points at what to tap. **Skip lessons** ends the dream at any time and counts as a win, without the extra goal.

**If the player walks back to the start:** **Old Major:** Checking on us? We're still here. Go on.

## Scene 2: after the battle

*Grey light. The rain has stopped. Boxer is asleep on his feet. Everyone else is waking, except one.*

- **Tallow:** Fifty-nine. Sixty. Sixty-one.
- **Tallow:** I'll do it again.
- **Boxer:** Major?
- **Tallow:** Let him be, Boxer. He's finished his story.
- **Gilt:** Then he'll be buried by us, not by Thrale's men with a cart. Tonight, in the top field.
- **Gilt:** We'll need someone to dig, someone to watch the lane, and someone to sleep. I'll say who.
- **Boxer:** I'll dig.
- **Nettle:** You've got one arm.
- **Boxer:** It's a good one.

## Glimpse

> A young boar with both tusks whole, pulling a plough. There is nobody behind it. He keeps a straight line anyway, because he likes the look of one.

## Notes for building

- This is the tutorial, so take one idea at a time and highlight only what the step needs.
- Use the finished Boxer model, with the right arm in glowing amber and no iron on it.
- Colour starts almost grey and warms with each step.
