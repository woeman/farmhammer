# 6. The Open Gate

**The beat:** last autumn they held this gate against the world. Now they are on the wrong side of it, and Boxer thinks they should knock.

![Map of The Open Gate](maps/6-the-open-gate.svg)

| | |
|---|---|
| **Place** | The gatehouse from campaign 1, seen from the road, in the hour before dawn. The gate is mended, painted and shut. The wall is broken at both ends, where the snow has brought it down |
| **Squad** | 1 Boxer, who stays at the gate, plus 3 picks. Suggested: Nettle, Clarion and Marrow |
| **Enemies** | An Ox, two Latchkeepers and a Crier, then waves |
| **Win** | Turn the winch 3 times, or everyone is awake once the last wave has arrived |
| **Lose** | Boxer goes down, or all three of the others do |
| **Extra goal** | Win with Boxer above 6 Grit |
| **Reward** | True Hour, for Clarion |

## Waves

| Round | Arriving at the top |
|---|---|
| 2 | A Trustee and a Latchkeeper |
| 4 | A Ram and a Crier |

A player with 12 or more grafts also meets two Rams in round 1 and a second Trustee in round 2.

## Special rules

- **Boxer knocks.** He stands on hex `[3,5]`, right in front of the gate. He can't move, and he doesn't act. At the start of every squad turn he knocks, and **every enemy on the map loses 1 Hold or Nerve**, whatever their Guard, even Trustees and those beside them. They know that knock. He has been knocking on their doors every morning for years, to see if they needed anything.
- **He has 12 Grit and 2 Guard**, and he can be attacked like anyone else.
- **The gate** blocks movement and shots until the end. The ways in are the rough hexes at the two ends of the wall.
- **The winch:** a hero on its hex or next to it can use their act to turn it. Three turns opens the gate. More than one hero can turn it in a round, and nobody can turn it back.
- **The lamp:** the squad brings Damson's lamp, and *Hand it on* works as in [mission 5](5-the-amber-wood.md). Boxer starts with it.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-3.js`. They talk with their backs to a gate that they all have plans for.

*The front gate, still dark. It has a lock as big as a loaf.*

- **Nettle:** We go over it. Or through it. Or we set it on FIRE.
- **Pockets:** I could have that lock off before you'd finished being angry.
- **Nettle:** *(shouting)* I'm never finished being angry!
- **Pockets:** Then there's no rush.
- **Boxer:** I'd like to knock.
- **Nettle:** To KNOCK?
- **Boxer:** It's their gate as well. If we break it, they'll be frightened.
- **Boxer:** *(quietly)* If we knock, they can open it.
- **Nettle:** And what do you say when they shout "Who's there?"
- **Boxer:** I've been thinking about that. All the way down the road.
- **Pockets:** And?
- **Boxer:** *(quietly)* I'm going to say, "It's us."
- **Nettle:** *(quietly)* That's good. I hate that it's good.
- **Tallow:** *(quietly)* And if they don't open it?
- **Boxer:** Then I'll knock again.
- **Clarion:** *(quietly)* I crowed early for Thrale once. Right here. I got you lot up in the dark.
- **Tallow:** *(quietly)* We know, love. We were there.
- **Clarion:** So this time I'll be on time. Not a minute before. Nobody nudge me.
- **Nettle:** And if they come out hitting?
- **Tallow:** Then we mind the horse, and he minds the gate.
- **Boxer:** I've wiped my hoof.

## In the battle

| When | Who | Line |
|---|---|---|
| First knock | **Boxer** | Morning. It's only me. |
| Straight after | **Latchkeeper** | *(flat)* The gate is closed. The gate is... I know that knock. |
| Round 2 | **Boxer** | It's Boxer. Is everyone all right in there? |
| Round 2, the Trustee | **Trustee** | He's working for the Company! It was on the NEWS! |
| Round 3 | **Boxer** | I'm not cross. I'd just like to come home. |
| First turn of the winch | **Quill** | It turns! Somebody's OILED it! Somebody was LISTENING! |
| Boxer is hit | **Boxer** | That's all right. You're not yourself. |
| Boxer below 5 Grit | **Tallow** | Boxer, come AWAY from there! |
| Straight after | **Boxer** | One more. I think somebody's coming. |
| Gilt, from the wall, round 4 | **Gilt** | Please. One quiet night, and then we'll have a proper meeting. All of us. |
| Straight after | **Marrow** | Had those. |
| Win | *(no words)* | The gate opens inwards. A calf is holding the other side of it. |

A line is given to another hero if its speaker stayed outside with the others.

**When the gate opens,** Clarion breathes in and crows. The sun comes up behind him, exactly on time. Every lock on the map falls open.

## Scene 2: after the battle

*Sunrise. The whole farm is in the yard, on two sides of an open gate. Nobody has crossed the line yet. Gilt stands on the wall with three Trustees. Tattle is on the gatepost with a sheet of paper. It is shaking.*

- **Gilt:** Read it, Tattle. Go on.
- **Tattle:** Good... good morning, Coldharrow. All sixty-three of us are well.

*He looks at the crowd outside the gate. He looks at the paper.*

- **Tattle:** I got it wrong.
- **Tattle:** The first vote. I was so excited. I said sixty-four, and it was sixty-three, and everybody CHEERED.
- **Tattle:** You can't take a number back when they've cheered it. So I dropped one in, to make it true.
- **Tattle:** And when it was Quill, there were three missing. So I put in three. I put them all in one side.
- **Quill:** Why that side?
- **Tattle:** It made it a tie. I thought a tie was kind.

*Nobody shouts at him. It would be easier if they did.*

- **Tallow:** Gilt. Did you know?
- **Gilt:** Not that night. The day after. I counted the bags.
- **Gilt:** By then she'd gone, and it was quiet, and people were warm. I thought, leave it. Leave it be.

*Boxer is still standing where the gate was. He holds out his hand to the calf, and the calf takes it, and walks him in. Then everybody is crossing at once, in both directions.*

- **Tallow:** Seventy. Seventy-one. Seventy-two. Hold STILL, I've only got one pair of...
- **Tallow:** Seventy-two. That's everyone. That's more than everyone.

*When she looks up at the wall, Gilt has gone. The farmhouse door is shut. All over the farm, one after another, the lamps are going out.*

## Glimpse

> The gate from the inside, on a wet night. Somebody is knocking. A small animal in a big coat has a hand on the bolt. This time, it draws it back.

## Notes for building

- The knock is three slow beats and a pause, the same each round. By the third, the player should be waiting for it.
- This is *The Gatehouse* turned round, so use the same camera, the same wall and the same dawn.
- The end is the answer to campaign 1's fifth glimpse and campaign 2's last walk. Row by row, the same animals who watched Quill leave are the first to reach her.
- Tattle's confession is his own idea. Nobody makes him do it, and nobody punishes him.
- The Crier on this map is a jackdaw, not Tattle. Tattle never fights.
