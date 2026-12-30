/**
 * One portrait's DOM. Created once per combatant per style, then patched.
 *
 * No listeners are attached here: the bar delegates every event from its root. A patch
 * touches only the fields that changed since the last model, and never re-parses HTML.
 */

import { changedFields } from "../model/portrait-model.mjs";

/** Model fields that map straight onto a CSS class on the portrait. */
const CLASS_FIELDS = Object.freeze({
  current: "is-current",
  acted: "is-acted",
  hidden: "is-hidden",
  defeated: "is-defeated",
  pc: "is-pc",
  owner: "is-owner",
  isEvent: "is-event",
  companion: "is-companion",
  canRoll: "can-roll",
  activeRun: "in-active-run",
  ended: "is-ended",
  canTakeTurn: "can-take-turn"
});

export class PortraitView {

  /** @type {HTMLLIElement} */
  element;
  /** The last model applied. */
  model = null;
  /** @type {Record<string, HTMLElement>} */
  #slots = {};
  /** @type {import("./thumbnails.mjs").Thumbnails|null} */
  #thumbnails;
  /** The original image this portrait shows, whether as itself or as its small copy. */
  #art = null;
  /** The `src` last set here. Anything else on the image was put there by another module. */
  #shown = null;
  /** Counts requests for a copy, so only the latest one's answer is used. */
  #request = 0;

  /**
   * @param {string} id                                   Combatant id.
   * @param {{template: HTMLTemplateElement}} style
   * @param {import("./thumbnails.mjs").Thumbnails|null} [thumbnails]  Small copies of the art.
   */
  constructor(id, style, thumbnails = null) {
    this.#thumbnails = thumbnails;
    const li = document.createElement("li");
    li.className = "scb-portrait";
    li.dataset.combatantId = id;
    li.tabIndex = 0;
    li.append(style.template.content.cloneNode(true));
    this.element = li;
    for ( const el of li.querySelectorAll("[data-slot]") ) this.#slots[el.dataset.slot] = el;
    // Icon-only button: give it a name for screen readers (and core's tooltip).
    const roll = li.querySelector("[data-action=\"rollInitiative\"]");
    if ( roll ) {
      roll.setAttribute("aria-label", game.i18n.localize("COMBAT.InitiativeRoll"));
      roll.dataset.tooltip = "COMBAT.InitiativeRoll";
    }
  }

  /**
   * Apply a model. Returns the list of fields that changed (empty if nothing did).
   * @param {object} model
   * @param {{runPosition?: "first"|"middle"|"last"|null}} [layout]
   * @returns {string[]}
   */
  patch(model, { runPosition = null } = {}) {
    const changed = changedFields(this.model, model);
    const el = this.element;
    if ( el.dataset.runPosition !== (runPosition ?? "") ) {
      if ( runPosition ) el.dataset.runPosition = runPosition;
      else delete el.dataset.runPosition;
    }
    if ( !changed.length ) return changed;

    for ( const field of changed ) {
      if ( field in CLASS_FIELDS ) {
        el.classList.toggle(CLASS_FIELDS[field], !!model[field]);
        continue;
      }
      switch ( field ) {
        case "img":
          this.#art = model.img || "icons/svg/mystery-man.svg";
          this.#show(this.#thumbnails?.get(this.#art) ?? this.#art);
          this.refreshArt();
          break;
        case "name":
          if ( this.#slots.name ) this.#slots.name.textContent = model.name;
          el.setAttribute("aria-label", model.name);
          break;
        case "side":
          el.dataset.side = model.side;
          break;
        case "run":
          if ( model.run ) el.dataset.run = model.run;
          else delete el.dataset.run;
          break;
        case "initiative":
          if ( this.#slots.initiative ) this.#slots.initiative.textContent = model.initiative ?? "";
          el.classList.toggle("has-initiative", model.initiative !== null);
          break;
        case "eventRoundsLeft":
          if ( this.#slots.rounds ) this.#slots.rounds.textContent = model.eventRoundsLeft ?? "";
          el.classList.toggle("has-rounds", model.eventRoundsLeft !== null);
          break;
        case "arrivesRound":
          if ( this.#slots.arrives ) this.#slots.arrives.textContent = model.arrivesRound === null ? ""
            : game.i18n.format("sogrom-simple-combat-bar.arrivals.badge", { round: model.arrivesRound });
          el.classList.toggle("is-waiting", model.arrivesRound !== null);
          break;
        case "hpState":
          el.dataset.hp = model.hpState;
          break;
      }
    }
    if ( changed.some(f => f.startsWith("hp") || (f === "damagePct")) ) this.#patchHP(model);
    if ( changed.includes("secPct") ) this.#patchBar2(model);
    if ( changed.some(f => f.startsWith("pip") || (f === "canTogglePips")) ) this.#patchPips(model);
    if ( changed.some(f => f.startsWith("leg") || (f === "canAdjustLegendary")) ) this.#patchLegendary(model);
    if ( changed.some(f => f.startsWith("effects")) ) this.#patchEffects(model);
    if ( changed.some(f => (f === "inspiration") || (f === "canUseInspiration")) ) this.#patchInspiration(model);
    if ( changed.some(f => f.startsWith("move")) ) this.#patchMovement(model);
    this.model = model;
    return changed;
  }

  /**
   * Change to the art's small copy, at the size now wanted, once there is one. Until then the image
   * stays as it is: the original, or a copy at the last size.
   */
  refreshArt() {
    const src = this.#art;
    if ( !this.#slots.img || !this.#thumbnails || !src ) return;
    const request = ++this.#request;
    this.#thumbnails.load(src).then(url => {
      // The art, or the size wanted, may have changed since; or a renderPortrait listener may have
      // put its own picture here, which is theirs to change.
      if ( (request !== this.#request) || (this.#slots.img.getAttribute("src") !== this.#shown) ) return;
      this.#show(url ?? src);
    });
  }

  #show(url) {
    const img = this.#slots.img;
    if ( !img ) return;
    if ( img.getAttribute("src") !== url ) img.src = url;
    this.#shown = url;
  }

  #patchHP(model) {
    const damage = this.#slots.damage;
    if ( damage ) {
      damage.hidden = model.damagePct === null;
      damage.style.setProperty("--scb-damage-pct", `${model.damagePct ?? 0}%`);
    }
    const bar = this.#slots.hp;
    if ( !bar ) return;
    // A class, not `hidden`: core's `[hidden] { display: none !important }` would collapse the
    // bar's space and drop the card out of line with its neighbours.
    bar.classList.toggle("is-empty", !model.hpBar);
    bar.style.setProperty("--scb-hp-pct", `${model.hpPct ?? 0}%`);
    const tempPct = model.hpTemp && model.hpMax ? Math.min(100, Math.round((model.hpTemp / model.hpMax) * 100)) : 0;
    bar.style.setProperty("--scb-hp-temp-pct", `${tempPct}%`);
  }

  #patchEffects(model) {
    const list = this.#slots.effects;
    if ( !list ) return;
    const icons = JSON.parse(model.effects || "[]");
    const items = icons.map(icon => {
      const li = document.createElement("li");
      li.className = "scb-effect";
      li.dataset.effectUuid = icon.uuid;
      li.setAttribute("aria-label", icon.name);
      if ( icon.pct !== null ) {
        li.classList.add("has-duration");
        li.style.setProperty("--scb-effect-pct", `${icon.pct}%`);
      }
      const img = document.createElement("img");
      img.src = icon.img;
      img.alt = "";
      li.append(img);
      // A leveled condition (Exhaustion) wears its level.
      if ( icon.level ) {
        const level = document.createElement("span");
        level.className = "scb-effect-level";
        level.textContent = icon.level;
        li.append(level);
      }
      return li;
    });
    if ( model.effectsExtra ) {
      const more = document.createElement("li");
      more.className = "scb-effects-more";
      more.textContent = `+${model.effectsExtra}`;
      items.push(more);
    }
    list.replaceChildren(...items);
    list.classList.toggle("is-empty", !items.length);
  }

  #patchInspiration(model) {
    const star = this.#slots.inspiration;
    if ( !star ) return;
    star.hidden = !model.inspiration;
    star.disabled = !model.canUseInspiration;
    if ( !model.inspiration ) {
      star.dataset.tooltip = "";
      star.removeAttribute("aria-label");
      return;
    }
    const key = `sogrom-simple-combat-bar.inspiration.${model.inspiration}`;
    const name = game.i18n.localize(key);
    star.setAttribute("aria-label", name);
    star.dataset.tooltip = model.canUseInspiration
      ? game.i18n.format("sogrom-simple-combat-bar.inspiration.clickToUse", { name }) : name;
  }

  #patchMovement(model) {
    const box = this.#slots.move;
    if ( !box ) return;
    box.hidden = model.moveUsed === null;
    if ( model.moveUsed === null ) {
      delete box.dataset.state;
      box.dataset.tooltip = "";
      return;
    }
    const data = { used: model.moveUsed, speed: model.moveSpeed, units: model.moveUnits };
    box.dataset.state = model.moveState;
    box.querySelector("span").textContent = game.i18n.format("sogrom-simple-combat-bar.movement.card", data);
    box.dataset.tooltip = game.i18n.format(`sogrom-simple-combat-bar.movement.${model.moveState}`, data);
    box.setAttribute("aria-label", box.dataset.tooltip);
  }

  #patchLegendary(model) {
    const box = this.#slots.legendary;
    if ( !box ) return;
    const counters = {
      actions: [model.legActValue, model.legActMax],
      resistances: [model.legResValue, model.legResMax]
    };
    for ( const button of box.querySelectorAll(".scb-leg") ) {
      const [value, max] = counters[button.dataset.kind];
      button.hidden = value === null;
      button.disabled = !model.canAdjustLegendary;
      button.classList.toggle("is-empty", value === 0);
      button.querySelector("span").textContent = value ?? "";
      button.dataset.tooltip = value === null ? "" : game.i18n.format(
        `sogrom-simple-combat-bar.legendary.${button.dataset.kind}Tooltip`, { value, max });
      if ( button.dataset.tooltip ) button.setAttribute("aria-label", button.dataset.tooltip);
      else button.removeAttribute("aria-label");
    }
    box.classList.toggle("is-empty", (model.legActValue === null) && (model.legResValue === null));
  }

  #patchPips(model) {
    const pips = this.#slots.pips;
    if ( !pips ) return;
    const states = { action: model.pipAction, bonus: model.pipBonus, reaction: model.pipReaction };
    for ( const pip of pips.querySelectorAll(".scb-pip") ) {
      const state = states[pip.dataset.pip];
      if ( state ) pip.dataset.state = state;
      else delete pip.dataset.state;
      pip.disabled = !model.canTogglePips;
      pip.dataset.tooltip = state ? `sogrom-simple-combat-bar.economy.${pip.dataset.pip}` : "";
      // A toggle: pressed means spent.
      if ( state ) {
        pip.setAttribute("aria-label", game.i18n.localize(pip.dataset.tooltip));
        pip.setAttribute("aria-pressed", String(state === "spent"));
      }
    }
    pips.classList.toggle("is-empty", !Object.values(states).some(Boolean));
  }

  #patchBar2(model) {
    const bar = this.#slots.bar2;
    if ( !bar ) return;
    bar.classList.toggle("is-empty", model.secPct === null);
    bar.style.setProperty("--scb-bar2-pct", `${model.secPct ?? 0}%`);
  }

  /** Remove from the DOM. The bar drops its reference, so this is all the cleanup there is. */
  destroy() {
    this.#art = null;
    this.#request++;
    this.element.remove();
  }
}
