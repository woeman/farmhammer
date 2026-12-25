# 8. The Deed

**The beat:** Boxer can't stand up. The hired men have gone home. At the farmhouse door is one frightened man with a piece of paper that says he owns them.

![Map of The Deed](maps/8-the-deed.svg)

| | |
|---|---|
| **Place** | The farmhouse garden in the early morning: clipped hedges, crates of unsold furniture, a wide porch with a white door |
| **Squad** | 1 Tallow, plus 3 picks. Suggested: Nettle, Quill and Marrow. Boxer is not available |
| **Enemies** | Squire Thrale on the porch, a Hired Hand and two Fowlers. Two Hired Hands come when he calls |
| **Win** | Make Thrale run. Anyone still with him goes too |
| **Lose** | Every hero is down |
| **Extra goal** | Make Thrale run while at least one of his men is still there |
| **Reward** | Banked Furnace, for Boxer, and the end of campaign 1 |

## Special rules

- **Thrale holds the porch** until the first time he loses Nerve. Then he comes down shouting and goes for the nearest hero.
- **"To me!"** The first time he falls below 10 Nerve, two Hired Hands step out, one on each side of the porch.
- Panic works on Thrale like anyone else, so breaking his men first wears him down too.
- **There is no Boxer.** Nobody has 14 Grit or 2 Guard, so the player has to use cover, range and healing. That is the point of the mission.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-1.js`. Two places. In the barn, Boxer tries to stand and can't. At the farmhouse, Thrale is on his porch and Nettle takes one step.

*The barn, the morning after.*

- **Boxer:** *(quietly)* I'll be up in a minute.
- **Tallow:** You'll be up on Thursday.
- **Boxer:** *(quietly)* What's today?
- **Tallow:** Friday.
- **Boxer:** *(quietly)* Who'll stand at the front?
- **Tallow:** *(quietly)* We'll take turns. It turns out there's a lot of front. We never noticed.
- **Boxer:** I could stand near it.
- **Tallow:** *(quietly)* You could lie near it. You're doing that beautifully.
- **Boxer:** *(quietly)* Tallow? Don't be hard on him. He'll be frightened.

*The farmhouse. The last door on the farm.*

- **Squire Thrale:** *(shouting)* NOT ONE STEP FURTHER!
- **Squire Thrale:** I have it in writing!
- **Squire Thrale:** That was a step! I saw that!
- **Nettle:** What, this one?
- **Squire Thrale:** Stop it! I own that path! I own those hooves! I own the noise they make!
- **Marrow:** Moo.
- **Squire Thrale:** *(shouting)* And THAT!
- **Quill:** I should like to see the paperwork.
- **Tallow:** We were asked not to be hard on you. Boxer asked.
- **Squire Thrale:** Boxer? Which one's Boxer?
- **Tallow:** *(quietly)* He carried your coal for nine winters. You never learned his name.
- **Nettle:** Now can I be hard on him?
- **Tallow:** Yes, love. Off that porch, and off this farm.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Thrale** | Four hundred acres and all fixtures! You are FIXTURES! |
| Straight after | **Marrow** | Say that again, but closer. |
| A Hired Hand runs | **Hired Hand** | You owe me for March! |
| His Fowler runs | **Fowler** | You owe me for the SALT! |
| Thrale is first hurt | **Thrale** | My grandfather owned your grandfather! |
| Straight after, if Nettle is there | **Nettle** | My grandfather ate your grandfather's hat. |
| "To me!" | **Thrale** | To me! Anyone! There's a clock in it for you! |
| Straight after | **Hired Hand** | Is it a good clock? |
| Thrale below 5 Nerve | **Thrale** | What am I supposed to do now? What do I DO? |
| Win | **Tallow** | You could start by saying good morning. |

**Thrale runs.** He gets as far as the garden wall, stops, looks at the house, and takes off his hat to it. Then he climbs over and goes. The deed is lying on the path.

## Scene 2: the deed

*Quill unrolls it on the porch steps. The others look over her shoulder.*

- **Quill:** One house. Six barns. Sixty-two head of livestock, with fittings.
- **Nettle:** Fittings.
- **Quill:** There's a name under his. It's been scraped off with a knife. It's very old.
- **Pockets:** Can you read it?
- **Quill:** No. But that isn't a person's mark. That's a hoof.

## Scene 3: the vote

*Evening, in the long barn. Boxer is on his feet, leaning on a bale. An empty bucket stands on the floor. Each animal has a nail.*

- **Tattle:** The question! What's to be done with the farmhouse? A nail in the bucket to lock it up!
- **Nettle:** I say we eat the curtains.
- **Tallow:** I don't want to live in it. I don't want anyone to live in it. It makes people strange.
- **Boxer:** Lock it. Leave it empty. The barn's warm.

*One at a time, they walk past the bucket. The nails ring as they fall.*

- **Tattle:** Sixty-four nails! Every one for locking up! Nobody against!
- **Tallow:** Sixty-three.
- **Tattle:** Sixty-four! I counted them twice!
- **Tallow:** I counted us.
- **Pockets:** Somebody dropped two. It's dark. It's a party. Have some turnip.

*Boxer turns the key in the white door. It is a big iron key and it looks small in his hand. He doesn't seem to know what to do with it.*

- **Gilt:** I'll look after that, if you like. Somebody ought to know where it is.
- **Boxer:** That's kind of you.

*He gives it to her. Behind them, the farm is singing something with no words yet. In its lantern, the skull burns steady amber. For one second, it flickers.*

**END OF CAMPAIGN 1**

## Glimpse

> A sow reads by a good lamp in a chair that is a little too small for her. The door is locked. The key is on the inside. The lamp is not amber.

## Notes for building

- The gap where Boxer should be is the difficulty. Leave his start hex empty in the squad screen, with his collar hanging on it.
- Tallow is always in this squad, because the last scenes need her and her lantern.
- The tune in the last scene must be our own, and stays wordless in this campaign.
- Built. Marrow's Power is 4, not 5, because every squad with her won. A Hired Hand and a second Fowler stand in the garden instead of a Gateman, whose Guard shut out squads without Marrow. The map picture still shows him. The squad screen says to take someone who can stand at the front.
- The flicker is a single frame of cold white. Players who miss it should be able to argue about it with players who didn't.
