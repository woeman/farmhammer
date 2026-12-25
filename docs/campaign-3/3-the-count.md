# 3. The Count

**The beat:** Boxer's stall is empty and the book will say why. The book is in the farmhouse. Dinner is upstairs, and it has several courses.

![Map of The Count](maps/3-the-count.svg)

| | |
|---|---|
| **Place** | The ground floor of the farmhouse at night. Small dark rooms, thick carpets, thin floorboards. Cold white light under the dining room door. Laughter overhead |
| **Squad** | 1 Pockets, 2 Tallow, plus 1 pick from Nettle, Clarion and Marrow. Suggested: Clarion |
| **Enemies** | Four Latchkeepers, a Crier, a Trustee and an Ox, all half asleep. More if the house wakes |
| **Win** | Search the book, the bucket and the desk, then have every standing hero in the bottom two rows |
| **Lose** | Every hero is down |
| **Extra goal** | Leave before the house wakes |
| **Reward** | Honest Weight, for Pockets |

## Noise

This isn't the Company's camp. There are no lamps to avoid. There are floorboards.

- **Until the house wakes, nobody moves or attacks.** They doze.
- **Noise** starts at 0. At **5** the house wakes, at the end of the squad's turn.

| What | Noise |
|---|---|
| Stepping on or through a creaking hex | 1 for each |
| Waking an animal, or making the Trustee run | 1 |
| An attack that doesn't wake its target | The house wakes at once |
| The end of the squad's turn, from round 4 | 1. Upstairs, they are on to the pudding |

- **After the house wakes** it is an ordinary fight. Two Latchkeepers come down the back stairs that round, again 2 rounds later, and again 2 rounds after that.
- As the player plans a move, show the path and how much Noise it will make. The game should prefer the quietest path of any that fit.

## The three things

Each takes one act from a hero next to it, in any order.

| Thing | What is found |
|---|---|
| **The book** | The names of everyone on the farm. Five are crossed out, with "moved" beside them. The ink on the last one is still wet |
| **The bucket** | The nails from Quill's inquiry, still sorted into two bags |
| **The desk** | A bill of sale. "One war engine, with horse." It is dated today |

## Scene 1: before the battle

An acted scene, in `src/missions/intros-3.js`. Nearly all of it is whispered. Hasp comes in by the door that Pockets was about to pick.

*The scullery, that night. Upstairs, glasses clink.*

- **Pockets:** *(whispering)* In. Look. Out. I know every board in this house.
- **Pockets:** *(whispering)* So whatever you do, don't step on the–
- **Tallow:** *(whispering)* That one?
- **Pockets:** *(whispering)* That one.
- **Tallow:** *(whispering)* I'll have to lift my foot up again.
- **Pockets:** *(whispering)* Wait for a toast. They're celebrating. There'll be a toast.
- **Tallow:** *(quietly)* Celebrating what?
- **Tallow:** *(whispering)* He'll be in the book. "If your name's in it, we'll come for you." She said so.
- **Pockets:** *(whispering)* Tallow. What if Boxer's name's crossed out?
- **Tallow:** *(quietly)* Then I'll want to see the handwriting.
- **Pockets:** *(whispering)* Right. The door. Watch this. Six years of practice, one hairpin, and it won't make a sound–
- **Hasp:** *(quietly)* Good evening.
- **Hasp:** *(quietly)* I'm on my rounds. I shall be going the other way.
- **Pockets:** *(whispering)* Why?
- **Hasp:** *(quietly)* He used to say good night to me, sir. The horse.
- **Hasp:** *(quietly)* Nobody else ever has.
- **Tallow:** *(quietly)* Good night, Hasp.
- **Hasp:** *(quietly)* Good night, madam. I didn't see you. I didn't see you on the noisy board, either.
- **Pockets:** *(whispering)* Toast! Go, go, go!

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Pockets** | *(whispering)* Edges of the boards. Never the middle. |
| First creak | **Tallow** | *(whispering)* Sorry. Sorry. |
| Round 4 | *(from upstairs)* | Is that the pudding? Oh, how lovely. |
| The book | **Tallow** | Quill. Thimble. Bramble. Pip. And... no. No, no. |
| The bucket | **Pockets** | Two bags. Somebody's kept them. Why would you keep them? |
| The desk | **Pockets** | It's a receipt. Tallow, it's a RECEIPT. |
| The house wakes | **Crier** | THIEVES! Thieves in the house! Thieves with FAMILIAR FACES! |
| Everything found | **Tallow** | I've got it. Out. I can't be in here any more. |
| Win, still quiet | **Tallow** | Not one of them looked up. They were laughing. |
| Win, after it wakes | **Pockets** | Run now, cry later. That's professional advice. |

## Scene 2: after the battle

*The long hall, on the way out. A row of portraits. Tallow holds up her candle to each one, and they go back in time.*

- **Tallow:** That's Thrale. That's his father. That's a grandfather. Same nose.
- **Pockets:** Who's this one? He's got a lovely coat, but look at his...

*The last portrait is almost black with age. A good coat, a gold chain, a hand resting on a chair. It isn't a hand. It is a hoof.*

- **Tallow:** Same nose.

*Outside, behind the woodpile. Pockets tips the two bags onto the snow and sorts them by touch.*

- **Pockets:** "Stay." Thirty-two. All different. Old ones, bent ones. One's been chewed.
- **Pockets:** "Go." Thirty-two. Twenty-nine are old. And three are brand new, out of the same box.
- **Tallow:** Thirty-two to twenty-nine.
- **Tallow:** She won. Quill won. We walked her to the gate, and she'd WON.

*A door opens, and there is Gilt with a lamp, in her stockings. She sees the paper in Tallow's hand. She doesn't call anybody.*

- **Gilt:** I asked him, Tallow. I sat with him and I told him all of it. The debt, the season, the Company.
- **Gilt:** He said, "Will it keep everyone safe?" And I said yes. And he said, "All right, then."
- **Tallow:** Of COURSE he did!
- **Gilt:** One season. It clears everything. I didn't trick him. I want you to know that I didn't.
- **Tallow:** You knew what he'd say. That's what the trick was.
- **Gilt:** ...They left an hour ago. By the low road.

*She stands there a moment longer. Then she goes in, and shuts the door quietly, so as not to wake anyone.*

## Glimpse

> A painter's studio. The sitter is trying on a coat. It doesn't fit yet. "Leave out the hooves?" asks the painter. "No," says the sitter. "Not this time."

## Notes for building

- Tallow's fury is the turn of the whole campaign. She has never raised her voice at a friend before.
- Gilt tells them where he is. She doesn't know why she does it. Neither should the player.
- The portraits are a joke first, and then they aren't. Let the player walk past them at their own speed.
- The two bags should be sortable by hand: a small, quiet thing to do, three bright nails among the rusty ones.
