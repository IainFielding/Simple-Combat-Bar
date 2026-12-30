# Changelog

All notable changes to Simple Combat Bar.

## 0.10.2

### Changed

- **Smooth turn changes with large art.** The bar shows a small copy of each portrait instead of
  the full-size image, so 4K token and actor art no longer makes a turn change stutter. The original
  shows until its copy is ready. Animated images still play.

### Fixed

- **Effect icons** on the acting creature's card are no longer covered by its movement this turn.
- **Group turns with Fit to Width** show the shared frame behind the whole group, not only behind the
  creature acting.
- **Group turns** keep a companion's paw on its card, and with medallions each initiative number on
  its medallion's edge.

### For developers

- A portrait's `<img>` may show a small copy (a `blob:` URL). In `simpleCombatBar.renderPortrait`,
  `model.img` is still the original's path. If you set the image yourself there, the bar leaves
  yours in place until the creature's art changes.

## 0.10.0

### New

- **Pets and summons act on their owner's initiative.** Right-click a companion's card (a Beast
  Master's beast, a Steel Defender, a summon) and choose **Act on Owner's Initiative…**. It moves to
  right after its owner and stays there when they re-roll, swap with Alert or have their initiative
  changed. If more than one character could be its owner, a window asks who it follows; the
  creature that summoned it, if D&D 5e knows, is offered first. Players can do this for their own
  creatures, and the GM for any. A companion's card has no d20, shows its owner's initiative, and
  wears a small paw; its tooltip says whose it is. **Act on Own Initiative** undoes it, and so does
  its owner leaving the combat.
- **Add Summons to Combat** setting, under Turns & Initiative. Off by default. Turn it on and a
  creature summoned with D&D 5e's Summon activity joins its summoner's combat, right after them.
  A summon already on the map when a new combat starts acts right after its summoner too, once
  both are in the combat, whichever joins first.
- **Inspiration star.** A character's card shows a gold star while they have Heroic Inspiration
  (2024 rules) or Inspiration (2014 rules), for the GM and those who can see the character's sheet.
  Its tooltip says what it does under the rules in play: reroll any die (2024), or advantage on one
  roll (2014). The owner or GM clicks the star to use it, and the GM gives it from the card's
  right-click menu. Turn it off with the **Inspiration Star** setting, under Look.
- **Exhaustion level on the card.** Exhaustion's icon shows its level, and the tooltip says what
  that level does under the rules in play: under the 2024 rules, the total penalty to D20 Tests and
  Speed (in the world's units); under the 2014 rules, every level's effect so far.
- **Mark Surprised.** Before the combat starts, the GM can right-click a card and choose **Mark
  Surprised**. Under the 2024 rules it rolls initiative with Disadvantage (D&D 5e applies that), and
  the bar clears Surprised once that roll is in. Under the 2014 rules its card shows every pip spent
  until its first turn ends, since it can't move, act or react until then, and the bar clears
  Surprised as that turn ends. **Clear Surprised** takes it off by hand.
- **Movement this turn.** The acting combatant's card shows how far its token has moved this turn
  against its speed, for example **20/30 ft**, measured the way D&D 5e's ruler measures it
  (difficult terrain included). It turns amber past its speed (Dash) and red past twice it, and
  starts again each turn. Speed is D&D 5e's own, so Exhaustion, conditions and encumbrance already
  count under either rule set. Shown to the GM and those who can see the creature's sheet; turn it
  off with **Movement This Turn**, under Turns & Initiative.

### Changed

- **No Award button when the world doesn't use XP.** With D&D 5e's leveling mode set to level
  advancement without XP, the XP summary at the end of a combat leaves the Award button off.
- **Verified on Foundry 14.371 and D&D 5e 6.1.2.**

### For developers

- System adapters can name a creature's summoner with a new optional member, `summoner`, and
  `awardCommand` may return null for no Award button. See [docs/API.md](docs/API.md).
- System adapters can show a character's Inspiration with two new optional members, `inspiration`
  and `setInspiration`.
- System adapters can explain a leveled condition's current level in the tooltip with a new
  optional member, `conditionLevelText`.
- System adapters can offer surprise with two new optional members, `surprise` and `setSurprised`.
- System adapters can give a creature's speed for each movement action with a new optional member,
  `movementSpeed`.

## 0.9.0

### New

- **Alert's Initiative Swap.** Under the 2024 rules, a character with the Alert feat can swap
  initiative with an ally before the combat starts. Right-click their card, choose **Alert: Swap
  Initiative…**, then pick the ally. The ally's player is asked to agree, or the GM if that player
  isn't connected. Nobody is asked when you own both characters. You can't swap with an enemy, or
  with anyone who is Incapacitated. The swap is announced in chat.
- **Allies Must Agree to a Swap** setting, under Turns & Initiative. On by default; turn it off and
  a swap goes through straight away.

D&D 5e already adds Alert's bonus to the initiative roll; that hasn't changed.

### For developers

- System adapters can offer initiative swaps with two new optional members, `initiativeSwap` and
  `incapacitated`. See [docs/API.md](docs/API.md).

## 0.8.5

### Changed

- **The bar slides in as soon as there's a combat.** When a combat is created, the calendar slides
  up out of the way and the bar drops in from the top, instead of both changing in a blink. After
  the combat, the calendar slides back down. The drop used to wait for the combat to start, and no
  longer plays a second time when it does. With reduced motion on, both happen instantly.

## 0.8.4

### Fixed

- **Simple D&D Calendar really steps aside now.** In 0.8.3 it could stay on screen during a combat,
  because its own styles won out over the bar's.

## 0.8.3

### Changed

- **Any calendar steps aside.** The bar now hides whichever calendar D&D 5e is showing while it
  shows a combat, so Simple D&D Calendar and other replacements for D&D 5e's calendar get out of
  the way too, not just D&D 5e's own and Ember's.

## 0.8.2

### Changed

- **Lighter in a busy fight.** A change to hit points or an effect redraws just that card, without
  re-measuring the screen. Other modules saving data on actors no longer make the bar redraw: it
  only watches midi-qol's action economy, and only when midi-qol is active.
- **The effect descriptions you keep checking stay quick.** In a long fight, the tooltip keeps the
  descriptions you hover most often ready, rather than the first ones it saw.
- **Screen readers no longer read out every change on the bar.** Hit points, effect icons and
  portraits changing places are left quiet; the Your Turn and Up Next banners are still announced.

### For developers

- [docs/API.md](docs/API.md) now covers the `legendary`, `adjustLegendary`, `xp` and `awardCommand`
  adapter members, and the `pips`, `legendary` and `effects` portrait slots.

## 0.8.1

### New

- **Hide All Initiative From Players.** A new choice in **What Players See**: players get no
  initiative badge on any portrait, their own included. They can still roll, and the order of the
  bar still shows who goes when.

### Changed

- **Observers see initiative.** With *Hide Enemy Initiative* on, a player now sees the initiative of
  any combatant they have Observer permission on, not only the ones they own.
- **A hidden initiative leaves no badge.** Players used to get a badge reading "?" on combatants
  whose initiative was kept from them. Now there's no badge there at all.

## 0.8.0

### New

- **Cancel Combat.** Before the fight starts, a **✕** tab above Start Combat calls the encounter
  off, after asking you to confirm. Once combat has started, End Combat takes its place as before.
- **Put the tooltip's values in your own order.** Each row in Configure Trackers has up and down
  arrows, and the hover tooltip lists its values in that order. The starting order is unchanged.
- **Your Turn and Up Next.** A banner drops under the bar when your turn begins, and one turn
  earlier when you're the next to act. In a group turn, everyone in the group is told at once. Each
  player sets it in the new **My Turn** window: a small banner, a large one, or none, with or without
  the early warning. The GM gets one only for a character assigned to them. For a sound as well,
  choose a Combat Theme in the Combat Tracker's own settings.
- **Target from the bar.** Right-click a portrait and choose **Target** (hold Shift to add to the
  targets you already have), or hover the portrait and press Foundry's Target key, T. Your targets
  carry a reticle on their portraits. Only creatures you can see on the map can be targeted.
- **Turn conveniences, each player's own choice.** In **My Turn**: move the view to your token when
  your turn begins, and clear your targets when your turn ends, with the option of having them back
  on your next turn. The GM can also have the acting creature's token selected as each turn begins.
  All are off until you turn them on.
- **Combat playlist.** Pick a playlist in **Combat Start & End** and starting a combat stops what's
  playing and starts it; ending the combat stops it and brings back what was playing before.
- **Fewer Buttons.** A GM who wants a quieter bar can leave Reset Initiative, Previous Round, Next
  Round and the settings cog off its side tabs. It's in the settings list, and only affects you.
- **The bar drops in when the fight starts.** Pressing Start Combat slides the bar down from the top
  of the screen for everyone, unless their system asks for reduced motion.

### Changed

- **The settings are sorted into groups.** The settings list now holds only what's yours alone
  (showing the bar, portrait size, what happens when it's full). What the GM sets for the table has
  moved into four windows, opened from buttons at the top of the list: **Look**, **What Players
  See**, **Turns & Initiative** and **Combat Start & End**. Nothing you've set has changed.
- Verified on Foundry 14.369 and D&D 5e 6.0.6.

## 0.7.2

### New

- **Waits for Dice So Nice.** When Dice So Nice holds a roll's result back until its dice stop, the
  bar does too: the card shows "…" in place of the initiative and nobody changes place until the
  roll lands, so the new order doesn't give the result away early.

## 0.7.1

### Fixed

- **Ember's calendar steps aside** while the bar shows a combat, as D&D 5e's own calendar does.

## 0.7.0

### Fixed

- **Reset Initiative before combat starts brings the d20s back.** The cards kept their old
  initiative until something else redrew them.

## 0.6.0

### Changed

- **Hidden enemy initiative stays hidden in chat.** With *Hide Enemy Initiative* on, NPC initiative
  rolled from the bar (a card's d20, Roll NPCs or Roll All) goes to the GM only, so the chat log
  doesn't show what the bar masks. A roll mode picked in the initiative roll window still wins.

## 0.5.0

### Changed

- **The sidebar switches to Chat when combat starts**, instead of collapsing. The bar already shows
  the turn order, so the sidebar stays open on the rolls. *Sidebar When Combat Starts* now offers
  *Switch to Chat* or *Leave it as it is*; worlds set to collapse it switch to Chat.
- **New defaults for a fresh install.** Portraits start at 100px and the bar scrolls sideways when
  full, combatant names are always shown, enemy initiative is hidden from players, and the HP bar
  under portraits is off (the red damage fill still shows wounds). Settings you've already changed
  are kept.
- **No more "Badly Wounded".** Players never saw it for enemies (D&D 5e has no condition for it), so
  the health states are now healthy, bloodied and down, and the *Hit Points* setting says so. The HP
  bar turns red only at 0 HP. A system adapter's `healthState` should no longer return `"critical"`.

### Fixed

- **Add Event's fields are spaced apart** like any other Foundry form, instead of sitting flush
  against each other.

## 0.4.0

### New

- **Show or hide the bar from the keyboard.** A new **Toggle Combat Bar** keybinding switches the
  *Show the Combat Bar* setting for you alone. It has no key by default; pick one in Configure
  Controls.

### Fixed

- **The initiative roll window's roll mode is kept.** Choosing *Private GM Roll* (or any other mode)
  in the roll window now posts the roll that way, instead of in the default mode.
- **Reroll Initiative from the right-click menu** opens the roll window too, when the *Initiative
  Roll Window* setting asks for one.
- **Portrait styles from other modules** now appear in the *Portrait Style* setting.
- **A system adapter's default tooltip values are used.** One registered in `simpleCombatBar.init`,
  as docs/API.md says to, was read too late for its `defaultAttributes` to apply.
- **Grouped turns update when a late arrival comes in**, even if the arrival stays hidden.
- **Pressing Enter on a button inside a portrait** presses the button, rather than panning to the
  token.
- **A group turn change that doesn't reach the GM** now tells the player so, instead of silently doing
  nothing.
- **Pan To** is only offered in the right-click menu when it works: for combatants you can observe.
- **Saving Configure Trackers keeps D&D 5e's labels translatable.** An unedited label such as
  *Armor Class* is stored as its translation key again, not as fixed English text.
- **Action pips are spent even when the bar is hidden.** A player who turned the bar off, or a GM
  looking at another encounter in the sidebar, used to stop their abilities spending pips.
- **Cards keep up with item changes.** Levelling up now updates a character's description in the
  tooltip straight away, and adding, removing or equipping an item that carries an effect updates
  the card's effect icons.
- **Arrives in Round… hides the creature's token** until it arrives, so players don't see on the map
  what the bar keeps from them. It's revealed again when it arrives, as before.
- **Shift- or Ctrl-clicking Reroll Initiative** in the right-click menu skips the roll window, like
  the d20 does.
- **Shift+M and Shift+N only act when there's a turn to change.** Outside combat (or, for Shift+M,
  when it isn't your turn) the keys are left for other modules' shortcuts instead of being swallowed.
- **An initiative roll still lands if the bar moves to another encounter** while the roll window is
  open.
- **Screen readers** now name the action pips (and say whether each is spent), the legendary
  counters and the d20.
- The *Fill Portraits With Damage* hint said the fill rises from the top; it rises from the bottom.
- No more Foundry v14 deprecation warnings from the right-click menu.

## 0.3.0

### New

- **XP summary when combat ends.** Turn on *XP Summary When Combat Ends* and ending a combat
  whispers the GM a card listing the defeated enemies and their total XP, with D&D 5e's Award
  button to hand it out (the same as typing `/award`). The players' own creatures and friendly NPCs
  aren't counted. Off by default.

### Changed

- **Observers see names.** A player with Observer permission on a creature now sees its name on the
  bar, whatever the name setting, just as its owner does.

## 0.2.0

### New

- **Late arrivals.** Right-click a portrait and choose **Arrives in Round…** to have a combatant
  join a fight part-way through, such as a monster erupting on count 0 of round 2. Until then its
  turns are skipped and players don't see it. When its turn comes in that round, it and its token are
  revealed, and the GM gets a whisper. Add Event takes an arrival round too.

### Changed

- **D&D 5e's calendar always steps aside** while the bar shows a combat, from rolling initiative
  until the combat ends. It's no longer a setting.

## 0.1.0 — First Release

### New

- **A turn-order bar across the top of the screen**, in the style of Baldur's Gate 3. The combatant
  acting now comes first, then everyone still to act this round, a divider for the next round, and
  then those who have already acted. The bar hangs from the top edge, with the round and an **End
  Turn** button in a tab beneath it.
- **Portrait cards or medallions.** Tall cards by default, or round medallions, chosen in the
  settings. The acting combatant's card is larger, and portraits fill with red from the bottom as
  hit points are lost.
- **What players see.** Players see the bar as soon as a combat exists, so they can roll
  initiative before it starts. Names follow each token's own name setting. Players see exact hit
  points for their own characters; for enemies they see only how wounded they are, taken from
  D&D 5e's Bloodied and Dead conditions, because Foundry doesn't send players an unlinked token's
  hit points. Enemy initiative can be hidden, and enemies can be revealed only once they've acted.
- **Action pips.** The acting combatant's card shows their Action, Bonus Action and Reaction, and
  every other card its Reaction. Using an ability spends the pip it needs, the owner or GM can click
  one to flip it, and they come back at the start of the combatant's turn. midi-qol, when active,
  keeps track instead and the pips follow it; with BG3 Inspired HUD and no midi-qol, used Bonus
  Actions and Reactions are marked the way midi-qol marks them, so the HUD greys them out too.
- **Initiative roll window.** Choose who gets D&D 5e's roll window, with advantage and
  disadvantage, when they press their card's d20: nobody, NPCs, players, or everyone.
- **Group turns.** Optional and off by default: allies or enemies next to each other in the order
  share one turn, as in Baldur's Gate 3. Any of them can act, in any order, by clicking their
  portrait; each ends their own part, and the turn moves on when all of them are done.
- **Add Event.** Put timed events into the initiative order, with a duration in rounds. They count
  down on their card and are removed when their time is up, with a whisper to the GM. Recent events
  are kept as one-click presets.
- **Status effect icons** on each card, the same ones the token shows, each in a ring that drains
  as its duration runs out. The owner or GM can right-click one to remove it.
- **Legendary badges.** Legendary actions and resistances left, on legendary creatures' cards. Click
  to spend one, Shift-click to give it back.
- **Configure Trackers.** A second bar under the hit points for any resource with a maximum, and
  your choice of values in the hover tooltip. D&D 5e worlds start with armor class, speed, spell DC
  and passive Perception.
- **The hover tooltip** shows hit points, the chosen values, and every effect with its time left
  and its description, with links and embedded content shown as they read on the effect's sheet.
- **GM controls** as tabs on either end of the bar, drawn like the D&D 5e sheet's, and a right-click
  menu on every portrait.
- **Keeps out of the way.** The sidebar can collapse when combat starts, and D&D 5e's calendar hides
  while a combat is running. Both are settings.
- **Fits the window.** Portraits shrink to fit a crowded fight, then the bar scrolls sideways.
- **Light over a long session.** One bar for the whole session; portraits are updated rather than
  rebuilt, and nothing is left in memory when a combat ends.

### Requirements

- Foundry VTT v14 and D&D 5e 6.0 or later. Verified on Foundry 14.368 and D&D 5e 6.0.5.
