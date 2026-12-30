# Simple Combat Bar
A Baldur's Gate 3 style turn-order bar for Dungeons & Dragons 5e on Foundry VTT.

The whole fight at a glance across the top of the screen: who's acting now, who's next, and who has
already gone this round. Portraits fill with red as creatures are hurt, your action economy sits on
your card, and players only ever see as much of an enemy as you allow.


![A red dragon fight in Foundry, with the combat bar across the top of the screen](docs/screenshots/gm.webp)

## The Bar

- **Reads like BG3.** The combatant acting now comes first, then everyone still to act this round, a divider for the next round, then those who have already acted.
- **Hangs from the top of the screen**, with the round and an **End Turn** button in a tab beneath it. End Turn shows for whoever owns the combatant acting, and for the GM.
- **Portraits fill with blood** as hit points are lost.
- **Cards or medallions.** Tall portrait cards by default, or round medallions.
- **Fits the window.** Portraits shrink to fit a crowded fight, and the bar scrolls sideways once
  they're as small as they go.


### What Players See

Players see a combat as soon as it exists, so they can roll initiative before it starts.

- **Names** are shown by default. You can have them follow each token's own name setting instead,
  or show players only the names of combatants they own or observe.
- **Hit points.** Players see exact hit points for their own characters. For enemies, the default is
  just how wounded they are (healthy, bloodied, down), taken from D&D 5e's own Bloodied and
  Dead conditions, and the red fill moves in steps rather than showing an exact number.
- **Initiative** can be hidden: for the combatants a player doesn't own or observe, or for all of
  them. A hidden initiative leaves no badge on the portrait.
- **Enemies can be revealed as they act**, so players don't see the whole enemy side in round one.

![The same fight, from a player's view](docs/screenshots/player.webp)

## Turn Tools

### Action Pips
The acting combatant's card shows their **Action** (green circle), **Bonus Action** (orange triangle)
and **Reaction** (magenta sparkle); every other card shows its Reaction, since that one is spent on
other people's turns.

- Using an ability spends the pip it needs, and they all come back at the start of that
  combatant's turn.
- The owner or GM can click a pip to flip it.
- With **midi-qol** active, midi-qol keeps track and the pips follow it.
- With **BG3 Inspired HUD** active (and no midi-qol), the bar marks used Bonus Actions and
  Reactions the way midi-qol does, so the HUD greys them out too.

### Initiative
Owners get a d20 on their card until they've rolled. You choose who gets D&D 5e's roll window.
With **Dice So Nice** holding results back until its dice stop, the bar waits too: the card shows
"…" and keeps its place until the roll lands.

**Alert (2024 rules):** before the combat starts, a character with the Alert feat can swap
initiative with an ally. Right-click their card and choose **Alert: Swap Initiative…**, then the
ally. The ally's player is asked to agree (the GM, if that player isn't connected), unless you turn
**Allies Must Agree to a Swap** off.

**Surprise:** before the combat starts, right-click a card and choose **Mark Surprised**. Under
the 2024 rules that gives its initiative roll Disadvantage, and Surprised comes off once it's
rolled. Under the 2014 rules its card shows every pip spent until its first turn ends, and Surprised
comes off then.

**Pets and summons:** a companion that acts right after its owner (a Beast Master's beast, a Steel
Defender, a familiar) can follow them in the order. Right-click its card and choose **Act on
Owner's Initiative…**. If only one character could be its owner, that's it; otherwise pick who it
acts after. It then keeps its place right after them, even when they re-roll or swap, and its card
shows their initiative and a paw. **Act on Own Initiative** undoes it. Players can do this for
their own creatures; the GM can link anything to anyone. Turn on **Add Summons to Combat** and a
creature summoned with D&D 5e's Summon activity joins the combat after its summoner by itself. A
summon that's already on the map when a fight starts is linked to its summoner once both are in.

### Your Turn and Up Next
A banner drops under the bar when your turn begins, and one turn earlier when you're the next to
act. Each player chooses a small banner, a large one or none, in **My Turn** in the module's
settings. The GM gets one only for a character assigned to them. The bar adds no sound of its own:
for that, choose a Combat Theme in the Combat Tracker's settings.

![The Your Turn banner](docs/screenshots/your-turn.webp)

### On Your Turn
Also in **My Turn**, and off until you turn them on: move the view to your token when your turn
begins, and clear your targets when your turn ends (they can come back on your next turn). The GM
can have the acting creature's token selected as each turn begins.

### Targeting
Right-click a portrait and choose **Target**, or hover it and press Foundry's Target key (**T**).
Hold Shift to add to the targets you already have. Your targets carry a reticle on their portraits,
and you can only target a creature you can see on the map.

![Two enemies targeted from the bar](docs/screenshots/targeting.webp)

### Group Turns
Optional, and off by default. With **Group Turns** set to *Shared frame (group turns)*, allies (or
enemies) next to each other in the initiative order share one turn, as in Baldur's Gate 3:

- Any of them can act, in any order: click your waiting teammate's portrait to act with them now.
- Each ends their own part with End Turn, and the turn moves on once all of them are done.

![Four heroes and a wolf sharing one group turn](docs/screenshots/group-turn.webp)

### Add Event
Put timed events into the initiative order: a collapsing ceiling, reinforcements arriving, a spell
running out. Give it a name, an initiative (19.5 slots it between two combatants), a duration in
rounds, and an image. It counts down on its card and is removed when its time is up, with a
whisper to the GM. Your recent events are kept as one-click presets.

![The Add Event window](docs/screenshots/event-dialog.webp)

### Late Arrivals
Some things join a fight part-way through, like a Death Tyrant bursting out of the canal on
initiative count 0 of round 2. Add it to the combat now, give it its initiative (−0.01 means count 0,
losing ties), then right-click its portrait and choose **Arrives in Round…**.

- Until then its turns are skipped, and players don't see it. You see it greyed out, with the round
  it arrives in.
- When its turn comes up in that round, it and its token are revealed, and you get a whisper to
  read the boxed text.
- **Arrive Now** brings it in early. Events can arrive late too: set **Arrives in round** when you
  add one.


## On Each Card

- **Status effects**, the same icons the token shows on the map, each in a ring that drains as its
  duration runs out. The owner or GM can right-click one to remove it. Exhaustion shows its level,
  and its tooltip says what that level does under the 2024 or 2014 rules, whichever are in play.
- **Legendary actions and resistances** left, on legendary creatures. D&D 5e spends and refills
  them itself; click one to spend it by hand, Shift-click to give it back.
- **A gold star** while a character has Heroic Inspiration (2024 rules) or Inspiration (2014
  rules). Its tooltip says what it does under the rules in play. The owner or GM clicks it to use
  it; the GM gives it from the card's right-click menu.
- **Movement this turn**, on the acting combatant's card: how far its token has moved against its
  speed, as D&D 5e's ruler measures it. Amber past its speed (Dash), red past twice it.
- **A second bar** under the hit points, for any resource with a maximum: legendary actions, spell
  slots, a class resource. Pick it in **Configure Trackers**.

Hover a portrait for the details: hit points, armor class, speed, spell DC, passive Perception,
and every effect with its time left and its description. You choose which values the tooltip shows.

![The hover tooltip](docs/screenshots/tooltip.webp)

## GM Controls

The GM's controls are tabs on either end of the bar, drawn like the D&D 5e character sheet's:
roll for everyone or for NPCs, reset initiative, step back a turn or a round, start and end the
combat, add an event, and open the settings. Right-click a portrait to make it the current turn,
ping or pan to its token, re-roll or clear its initiative, hide it, mark it defeated, or remove it.

Before the fight starts, the **✕** above Start Combat cancels the combat instead.

![Rolling initiative, before the fight starts](docs/screenshots/initiative.webp)

Keyboard: **Shift+M** ends the turn and **Shift+N** goes back one (GM). **Toggle Combat Bar** shows
or hides the bar for you alone; it has no key until you give it one in Configure Controls.

## Settings

Everything is under **Game Settings → Configure Settings → Simple Combat Bar**. The list holds what's
yours alone: showing the bar, the portrait size, what happens when the bar is full, and (for the GM)
**Fewer Buttons** on the side tabs. What the GM sets for the table is in the windows opened from the
buttons above it:

- **Look**: the portrait style and image, the damage fill and HP bar, effect icons and legendary
  badges.
- **What Players See**: names, hit points, initiative, effect descriptions, and whether
  enemies are revealed as they act or removed when defeated.
- **Turns & Initiative**: the initiative roll window, Alert swaps, adding summons, group turns and
  the action pips.
- **Combat Start & End**: the sidebar switching to Chat, a playlist to play while the fight runs
  (what was playing before comes back afterwards), and the XP summary.
- **My Turn**: open to every player, for their own turn banner and the on-your-turn conveniences
  (moving the view, clearing targets; selecting the acting token for the GM).
- **Configure Trackers**: the second bar and the tooltip's values.

![The settings list and its submenus](docs/screenshots/settings.webp)

![The My Turn window](docs/screenshots/my-turn.webp)

![The Configure Trackers window](docs/screenshots/trackers.webp)

Turn on **XP Summary When Combat Ends** and ending a combat whispers the GM a card listing the
defeated enemies and their total XP, with dnd5e's Award button to hand it out (the same as typing
`/award`). The players' own creatures and friendly NPCs aren't counted.

## Support Information

### Supported Versions
| Component | Version |
|------------|------------|
| Foundry VTT | v14 |
| D&D 5e System | 6.0+ |
| Verified On | Foundry 14.371 / D&D 5e 6.1.2 |

### For Developers
Other modules can add portrait styles and read the bar through its API: see
[docs/API.md](docs/API.md). To work on the module itself, see [CONTRIBUTING.md](CONTRIBUTING.md).

### Reporting Issues
When reporting an issue, please fill in the issue form [here](https://github.com/IainFielding/Simple-Combat-Bar/issues).
