# 5. Black Smoke

**The beat:** four lines of smoke on the horizon, coming straight for the mill. The bell rings, and this time everybody on the farm is glad to hear it.

![Map of Black Smoke](maps/5-black-smoke.svg)

| | |
|---|---|
| **Place** | The long pasture in hard frost, 13 rows deep. The old furrow from campaign 1 still runs across it. Harrow Hill and the mill are behind the squad |
| **Squad** | 1 Boxer, plus 3 picks. Suggested: Tallow, Nettle and Marrow |
| **Enemies** | Three steam tractors, two Navvies and a Chainman, then waves |
| **Win** | All 4 tractors are stopped. Everyone else goes home |
| **Lose** | A tractor is on the bottom row at the end of a round, the fire goes out with a tractor still running, Boxer's Grit reaches 0 in the machine, or every hero on foot is down |
| **Extra goal** | No round ends with Strain above 5 |
| **Reward** | Blinkers, for Boxer |

## Waves

| Round | Arriving at the top |
|---|---|
| 3 | The fourth tractor and a Chainman |
| 4 | A Clerk and three Navvies |

## Part one: rounds 1 and 2

- **The tractors march down the field** at 2 hexes a round. They only stop to attack a hero they can reach.
- The squad can slow one of them, but not three. The bar at the top reads "They're coming for the mill".
- **The bell tolls** at the end of round 2, or at once if a hero goes down.

## Part two: the machine

The Thunderplough works as in section 7 of the bible and in campaign 1's *The Bell*, with these changes.

| | |
|---|---|
| **Boxer's Grit in the harness** | 12, not 14 |
| **The fire** | 4 rounds if the farm shares its light, 5 if it stores it |
| **Strain, if the farm shares** | Falls by 1 at the start of each round |
| **Drive the Furrow** | Takes 6 off a tractor, whatever its Guard, and shoves it aside |
| **Thresh** | Takes 5 off a tractor |
| **Toll** | Does nothing to a tractor |
| **Tractors next to the machine** | They can't hook on chains. They ram it: 2 off Boxer's Grit, or 1 if he used *Stand* |
| **Charges** | It treads them flat |

When the bell tolls, downed heroes stand up with 4 Grit and the others recover 4, as before.

## Scene 1: before the battle

An acted scene, in `src/missions/intros-2.js`. Everyone starts with their back to the player, looking at the smoke. They turn round one by one, and Boxer last. The drumbeat goes on under all of it.

*Dawn, in hard frost. Four straight lines of smoke.*

- **Clarion:** They're in STEP. I didn't know you could teach a kettle to march.
- **Nettle:** It's four kettles. We've done a kettle. We did one last week.
- **Quill:** Each one is the weight of the barn. They'll go through the mill and not notice.
- **Nettle:** *(quietly)* Four big kettles.
- **Clarion:** I could shout at them.
- **Quill:** They haven't any ears.
- **Clarion:** That's never stopped Nettle.
- **Augusta Gilt:** *(quietly)* Then somebody ought to say it. This is what the bell is for.
- **Tallow:** *(quietly)* Boxer. You don't have to.
- **Boxer:** It's all right. I've been down to see it.
- **Boxer:** *(quietly)* It knows my name now.
- **Nettle:** That is not as comforting as you think it is.
- **Boxer:** I told it yours, too.
- **Nettle:** *(shouting)* WHY?
- **Boxer:** *(quietly)* It asked who my friends were.
- **Quill:** They can't be frightened. So we break them, or we slow them until it rings.
- **Tallow:** We'll make it a short one, then. Get him home for his dinner.

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Slate** | *(through a brass speaking-horn)* Good morning! Please move to one side. Thank you! |
| Straight after | **Marrow** | No. |
| Round 2 | **Quill** | They don't scare! There's nothing in there TO scare! |
| The bell tolls | *(no words)* | One deep note. This time the farm cheers. |
| Boxer leaves | **Boxer** | Keep back from the front of it. I can't always feel the front. |
| First furrow through a tractor | **Tractor driver** | IT'S GOT HOOVES! WHY HAS IT GOT HOOVES? |
| Straight after, if Nettle is there | **Nettle** | That's my FRIEND, that is! |
| First chain | **Tallow** | Chains! Get them off him! |
| Strain above 5 | **Boxer** | It's asking for a bit more. I've got a bit. |
| Boxer below 5 Grit | **Tallow** | Boxer! Stand still! Just STAND! |
| The fourth tractor alone | **Quill** | One left! Finish it before the fire does! |
| Win | **Slate** | How interesting. Stop the clock, would you, Mr Penny? How long was that? |
| Lose | **Tallow** | The mill can be built again. Get him out of there. |

## Scene 2: after the battle

*Four dead tractors, steaming. The Thunderplough has stopped halfway up the field. The harness is empty, because Boxer has fallen out of it.*

- **Boxer:** Did everyone get back?
- **Tallow:** Everyone. Look at me. How many of me are there?
- **Boxer:** ...I like both of you.

*On the far wall, a woman in a grey coat has not run. She closes a small notebook and lifts her hat to them. Then she walks away. She doesn't hurry until she is round the corner.*

- **Pockets:** Who's THAT? She wasn't scared. She was shopping.

*Evening. Gilt sits by Boxer's stall. She has been there all day. She has brought her ledger, and hasn't opened it.*

- **Gilt:** He keeps getting up. Twice today he's tried to go down to it.
- **Gilt:** I want to lock the harness away until he's well. I know how that sounds. Tell me I'm wrong.
- **Tallow:** You're not wrong.

*The farm is happy tonight. There is singing. If the farm shares its light, every window glows. If it stores it, one does.*

## Glimpse

> The Thunderplough, new and shining, with garlands on it. A crowd is cheering. The horse in the harness is looking at the ground.

## Notes for building

- This is the big spectacle of the campaign, and the only battle where the machine is pure joy. Let it be. The bill comes afterwards.
- Slate times everything. When she says "how long was that?", the answer on her watch is the player's real number of machine rounds.
- In testing the usual way to lose was running out of fire with one tractor left, so show both "fire: 4" and "tractors: 4" from the start.
- Tell the player on the squad screen: "Tractors shrug off weak hits. Bring Power."
