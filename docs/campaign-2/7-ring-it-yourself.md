# 7. Ring It Yourself

**The beat:** the whole Company comes for the mill on the longest night of the year. Boxer is asleep. This time the bell doesn't ring by itself. The rope is in your hand.

![Map of Ring It Yourself](maps/7-ring-it-yourself.svg)

| | |
|---|---|
| **Place** | Harrow Hill at midnight, 13 rows deep, in snow. The mill stands in the middle, finished, its sails tied down. Below it, everybody's windows |
| **Squad** | 1 Quill, plus 3 picks. Suggested: Tallow, Nettle and Marrow. Boxer is not available |
| **Enemies** | Three Navvies, a Chainman, a Surveyor and a Clerk, then waves |
| **Win** | Every human has run once the last wave has arrived, or 4 or fewer are left when the fire goes out |
| **Lose** | Once the machine is walking: the mill's Soundness reaches 0, Boxer's Grit reaches 0, every hero on foot is down, or 5 or more humans are left when the fire goes out |
| **Extra goal** | Don't ring the bell before round 5 |
| **Reward** | Long Crook, for Tallow |

## Waves

| Round | Arriving at the top |
|---|---|
| 2 | Three Navvies and a Blaster |
| 3 | A steam tractor, a Navvy and a Surveyor |
| 4 | A second tractor, a Chainman and two Navvies |
| 5 | A Clerk and two Navvies |

## The mill

- **Soundness** is 5, plus 1 for every 2 beams saved in mission 3.
- Any human but a Blaster can attack it from the next hex and takes off 1. A tractor takes off 3, and so does a charge.
- **Saved stone** fills the dashed hexes, in this order: `[3,5]`, `[2,5]`, `[4,6]`.
- **Saved legs** give 1 Light each at the start, up to the limit of 6.

## The bell rope

This is the heart of the mission. From round 3, a button reads **Ring for Boxer**. It is free, and it can be used once, at the start of the squad's turn.

- **The longer the player waits, the more Boxer has rested.** His Grit in the harness is 2 times the round number.

| Rung in round | 3 | 4 | 5 | 6 |
|---|---|---|---|---|
| **Boxer's Grit** | 6 | 8 | 10 | 12 |

- When it rings, the machine walks on, downed heroes stand up with 4 Grit and the others recover 4. The machine acts that same turn.
- If nobody has rung it by the end of round 6, or the last hero on foot would go down, or the mill would fall, Boxer wakes by himself and the bell tolls. He then has at least 6 Grit, and the mill at least 2 Soundness.
- If the squad clears the hill before the bell, a last Chainman and two Navvies arrive and it tolls at once. The battle is never won without him.
- **The fire lasts 4 rounds.** Strain starts at 2 if the farm shares its light and at 0 if it stores it. If it shares, Strain also falls by 1 each round.
- The machine can't walk over the mill. Everything else follows [Black Smoke](5-black-smoke.md).

## The Sluice

Once the machine is walking, Quill can **open the sluice** if she is next to the mill. It takes her act and works once.

- Strain drops to 0, and Boxer recovers 6 Grit.
- Every hero recovers 4 Grit, and every human loses 2 Nerve. Tractors don't notice.
- The mill cracks from top to bottom. It keeps its Soundness, and the story remembers.

If the player never uses it, Quill opens it in the scene after the battle. **The mill always cracks, and it is always to save Boxer.**

## Scene 1: before the battle

An acted scene, in `src/missions/intros-2.js`. The mill is behind them, lit. When Nettle asks about Boxer they all turn towards the barn.

*The longest night. Lanterns are coming out of the trees.*

- **Clarion:** I got to two hundred. Then I ran out of numbers.
- **Pockets:** Good news! Their powder's damp, their boilers wobble, and they've had no tea for a week.
- **Clarion:** So they're weaker?
- **Pockets:** So they're FURIOUS.
- **Nettle:** What did you do to that urn?
- **Pockets:** *(quietly)* Soap.
- **Tallow:** A week of it?
- **Pockets:** They're very loyal to that urn.
- **Nettle:** *(quietly)* Do we wake him?

*They all look back at the barn. Boxer is asleep in the doorway, with a hen on him.*

- **Tallow:** *(quietly)* Not yet. Every minute he sleeps is a minute he keeps.
- **Clarion:** *(whispering)* Whose hen is it?
- **Pockets:** *(whispering)* Nobody's asked her.
- **Quill:** I ran the bell rope up here. We decide this time. Not that thing.
- **Nettle:** And who gets to pull it?
- **Quill:** *(quietly)* Whoever can bear to.
- **Tallow:** Then we hold. As long as we can.
- **Tallow:** And then a bit longer.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Slate** | Good evening! We've come about the hill! |
| The mill is first hit | **Quill** | Every one of those is a week's work! Get AWAY from her! |
| Round 3, the rope is ready | **Tallow** | We can ring now. Or we can give him another minute. |
| Round 4 | **Nettle** | I'm all right! I'm fine! Let him sleep! |
| Round 5 | **Marrow** | Still here. |
| A hero goes down before the bell | **Nettle** | Don't you DARE ring it for me. |
| The player rings | **Quill** | I'm sorry, Boxer. I'm sorry. We need you. |
| It tolls by itself | **Tallow** | Nobody touched the rope. He heard us. |
| The machine walks on | **Boxer** | You should have called me. |
| Straight after | **Tallow** | We were trying not to. |
| Strain above 5 | **Quill** | It's drinking him. There's a whole mill of light here, and it's drinking HIM! |
| Quill opens the sluice, light shared | **Quill** | It's everybody's! So everybody's going to hold him up! |
| Quill opens the sluice, light stored | **Quill** | This is the worst night! This is what it's FOR! |
| Straight after | **Boxer** | Oh. That's warm. |
| Win | **Navvy** | That's it. I'm going into canals. |
| Lose, the mill falls | **Quill** | Leave it. Leave it! Is anyone under it? |

## Scene 2: after the battle

*The Company is gone from the hill. Snow is falling through the light. The Thunderplough stands beside the mill like a tired animal beside a tree.*

**If the sluice was not used in the battle:**

- **Tallow:** He's not waking. Quill, he's COLD. The fire's out and he's gone cold with it.
- **Quill:** Stand back from the mill.
- **Hasp:** I can't let you touch that, miss. It's not on the list.
- **Quill:** Then look the other way. It's what you're for.

*She throws the lever. The light of the whole mill goes down the hill at once and into the harness. With a sound like ice on a pond, the mill cracks from top to bottom.*

**Either way:**

- **Boxer:** Did everyone get back?
- **Tallow:** Yes. Yes. Everyone.
- **Boxer:** Oh, Quill. Your mill.
- **Quill:** It's only a mill.

*She looks at it for a while.*

- **Quill:** It's only a mill.

*Animals are coming up the hill with lamps that have gone out. Gilt is with them. She looks at the crack, then at Boxer, then at Quill.*

- **Gilt:** I'd have done the same. I want you to know that.
- **Gilt:** But they'll ask what happened, and they should be told properly. There ought to be an inquiry.

## Glimpse

> A mill with a crack down one side. The door at the bottom has a new lock on it. The queue is still there, in the snow, but it has stopped moving.

## Notes for building

- Never tell the player when to ring. Show Boxer asleep in a corner of the screen, with his Grit creeping up each round. That picture does all the work.
- Waiting is still worth it, and the extra goal says so.
- In testing on the finished build, a careful player who rings in round 3 or in round 5 nearly always wins. One who ignores danger wins about 6 in 10 by ringing early and 7 or 8 in 10 by waiting. The cost of waiting falls on the squad, which is the point.
- Boxer's "You should have called me" is the saddest line in the campaign. Leave a silence after it.
