# 3. The Tool Yard

**The beat:** they have asked for the fields, the food and the sleep they are owed. Tonight they stop asking and take the tools.

![Map of The Tool Yard](maps/3-tool-yard.svg)

This is the first playable battle. The game's own version of the map and numbers is the one to follow, and this page adds the story around it.

| | |
|---|---|
| **Place** | A walled yard at night: hay bales, a cart, a trough, and a raised step by the tool shed, which is built like a small chapel with a round amber window |
| **Squad** | 1 Boxer, 2 Tallow, 3 Nettle, 4 Quill |
| **Enemies** | Three Hired Hands, a Gateman, a Fowler and Foreman Ruddock |
| **Win** | Make them all run |
| **Lose** | All four heroes are down |
| **Extra goal** | Win with no hero down |
| **Reward** | Drover's Knee, for Nettle |

## Scene 1: before the battle

This scene is acted: people move, react and talk over each other, and the camera cuts between them. The staging is in `src/missions/tool-yard.js`, and `src/ui/play.js` explains how to write one.

*Three nights later. The tool yard. A foreman and two hired hands, under the moon.*

- **Hired Hand:** It's quiet, guv. It's *too* quiet.
- **Foreman:** It's a farm. That's what it's *for.*

*The squad is hiding. Boxer stands behind one hay bale, which covers his knees.*

- **Nettle:** Boxer. Get *down.*
- **Boxer:** I *am* down.
- **Nettle:** You're a carthorse. Behind a *bale.*
- **Boxer:** It's a good bale.
- **Quill:** He is hidden. Approximately. Eleven point four percent of him.
- **Tallow:** Hush. One, two, three, four. All here. Let's keep it that way.

*Quill unrolls the plan. Nobody else can read it.*

- **Quill:** Now. The plan. I have drawn a *diagram.*
- **Quill:** Six men. Forty-one tools. We go in from the north-nor–
- **Nettle:** Is that me? Why am I *round?*
- **Quill:** That is the well. *You* are the angry squiggle.
- **Nettle:** Huh.
- **Nettle:** It's a good squiggle.

*Elsewhere, something crunches.*

- **Boxer:** What's that crunching?

*Nettle, chewing. The plan is gone.*

- **Quill:** Nettle. Where is my diagram?
- **Nettle:** What diagram?
- **Quill:** YOU ATE THE *PLAN?*
- **Foreman:** Oi! Who's *there?*

*The men turn round. The whole squad stops moving, and breathing. A long silence.*

- **Boxer:** ... Moo.
- **Foreman:** Just a cow.
- **Hired Hand:** It's wearing an *apron,* guv.
- **Foreman:** Then it's a *clean* cow. Back to work.

*The men go back to work. Everybody sags.*

- **Nettle:** *Moo?*
- **Boxer:** I panicked.
- **Quill:** They count them, you know. The tools. Every night.
- **Quill:** I have used all forty-one. I have never been allowed to put one *down.*
- **Boxer:** Who counts us?
- **Tallow:** I do, love. Nobody asked me to.
- **Nettle:** Right. *Now* I'm cross. Which one do I hit?
- **Quill:** There *was* a diagram.
- **Tallow:** The one next to Boxer. *Always* the one next to Boxer.
- **Boxer:** Can I stop being a cow now?
- **Tallow:** Yes, love. You can stop being a cow.
- **Boxer:** *Good.*

*Boxer stands up straight.*

- **Hired Hand:** Guv? The cow's got a *hammer.*

## In the battle

| When | Who | Line |
|---|---|---|
| Start | **Foreman** | Steady, lads. It's livestock. It's just... upright livestock. |
| First hit with an ally beside the target | **Boxer** | It's easier with two. Most things are. |
| First man runs | **Nettle** | He ran! They RUN? Nobody told me they run! |
| First Panic | **Quill** | It spreads. Two hexes, approximately. Two hexes exactly. |
| A man beside Ruddock ignores Panic | **Tallow** | That foreman's holding them together. Move him and the rest will go. |
| Ruddock runs | **Foreman** | I told the Squire. I said, one day they'll look at the hammers and then at us. |
| Two men left | **Hired Hand** | Is it just us? Tell me it isn't just us. |
| Win | **Boxer** | Mind the step. Somebody could trip on all these hats. |

## Scene 2: after the battle

*Inside the tool shed. Amber light through the round window. Forty-one tools on forty-one hooks. Boxer takes down a long sledgehammer and stands there holding it.*

- **Tallow:** You've used that one for years.
- **Boxer:** It's lighter.
- **Gilt:** Nobody takes these from us again. So let's not leave them lying about.
- **Gilt:** One shed, one list. You want a spade, you sign for a spade. Then we always know.
- **Quill:** I like a list.
- **Tallow:** Fifty-one, fifty-two... Quiet, please. Fifty-four.
- **Tallow:** We're seven short. While we were in here, somebody was in the barn.

## Glimpse

> A shed wall with tools hung by size, and a chalk outline round each. The largest outline has no tool in it. It is as tall as the wall, and it has four legs.

## Notes for building

- Boxer already has his hammer in this battle. The scene is about whose it is.
- The seven were taken by a second party of Thrale's men, which sets up the next morning.
