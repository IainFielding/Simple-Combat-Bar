/**
 * The fight in the README's screenshots: four SRD heroes and a wolf against a red dragon and its
 * servants, on a lit battlemap. Runs in the browser, like fixtures.mjs.
 *
 * Every creature is an SRD actor from dnd5e's own compendia. The map (assets/lava-hall.webp) was
 * painted for this repository.
 */

import { FOLDER, MODULE_ID, settle } from "./fixtures.mjs";

const SCENE = "The Ember Hall";
const MAP = `modules/${MODULE_ID}/test-e2e/assets/lava-hall.webp`;
const EFFECT = "SCB Showcase";
const GRID = 100;

/** Who is in the fight, where they stand (grid squares), which way they face, and their initiative. */
const CAST = [
  { key: "zanna", actor: "Zanna", at: [8, 9], facing: 270, initiative: 22 },
  { key: "dragon", actor: "Adult Red Dragon", at: [16, 7], facing: 90, initiative: 17, hp: 0.55 },
  { key: "krusk", actor: "Krusk", at: [10, 8], facing: 270, initiative: 18, hp: 0.62 },
  { key: "hound", actor: "Hell Hound", at: [14, 10], facing: 100, initiative: 16, hp: 0.3 },
  { key: "quillathe", actor: "Quillathe", at: [10, 11], facing: 250, initiative: 15 },
  { key: "wolf", actor: "Wolf", at: [12, 10], facing: 270, initiative: 14.99, ally: true, follows: "quillathe" },
  { key: "veteran", actor: "Half-Red Dragon Veteran", at: [14, 6], facing: 70, initiative: 13 },
  { key: "akra", actor: "Akra", at: [11, 6], facing: 290, initiative: 11, hp: 0.4 },
  { key: "hound2", actor: "Hell Hound", at: [15, 12], facing: 110, initiative: 8 }
];

/** Firelight from the lava, in map pixels. */
const LIGHTS = [[2330, 480, 9], [2150, 780, 7], [1830, 1300, 9], [1750, 1620, 8], [400, 1500, 9], [2500, 120, 6]];

/** The showcase's actors, imported once from the SRD: the fixtures only hold a few of these. */
async function castActor({ actor: name, ally }) {
  const key = ally ? `${name} (ally)` : name;
  const known = game.actors.find(a => a.flags.world?.scbShowcase === key);
  if ( known ) return known;
  for ( const id of ["dnd5e.heroes", "dnd5e.monsters"] ) {
    const pack = game.packs.get(id);
    const entry = (await pack.getIndex()).find(e => e.name.startsWith(name));
    if ( !entry ) continue;
    const data = game.actors.fromCompendium(await pack.getDocument(entry._id));
    const hero = data.type === "character";
    const player = game.users.find(u => !u.isGM);
    data.folder = game.folders.find(f => (f.type === "Actor") && (f.name === FOLDER))?.id ?? null;
    data.flags = { ...data.flags, world: { scbShowcase: key } };
    data.name = hero ? name : data.name;
    if ( hero || ally ) data.ownership = { default: 0, [player.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER };
    data.prototypeToken = { ...data.prototypeToken, name: data.name, actorLink: hero,
      disposition: hero || ally ? 1 : -1, displayName: 0, displayBars: 0, lockRotation: false };
    return Actor.create(data);
  }
  throw new Error(`"${name}" is in neither SRD pack`);
}

/** Delete the showcase's combat, scene and actors. */
export async function teardown() {
  await Combat.deleteDocuments([], { deleteAll: true });
  await game.scenes.getName("SCB Arena")?.activate();
  await game.scenes.getName(SCENE)?.delete();
  await Actor.deleteDocuments(game.actors.filter(a => a.flags.world?.scbShowcase).map(a => a.id));
}

async function buildScene() {
  await game.scenes.getName(SCENE)?.delete();
  const scene = await Scene.create({
    name: SCENE, width: 3000, height: 1800, padding: 0, tokenVision: false, fog: { mode: 0 },
    grid: { type: 1, size: GRID, alpha: 0.12 },
    levels: [{ _id: "defaultLevel0000", name: SCENE, elevation: { bottom: 0, top: 20 },
      background: { src: MAP, color: "#070507" } }],
    environment: { darknessLevel: 0.55, darknessLock: true, globalLight: { enabled: false } },
    lights: [
      ...LIGHTS.map(([x, y, r]) => ({ x, y, config: { dim: r * 4.5, bright: r * 1.5, color: "#ff6a1c", alpha: 0.5,
        luminosity: 0.35, animation: { type: "torch", speed: 2, intensity: 2 } } })),
      // The heroes' own light, so they stand out from the dark end of the hall.
      { x: 1200, y: 900, config: { dim: 42, bright: 18, color: "#ffd9a0", alpha: 0.25, luminosity: 0.45, attenuation: 0.8 } }
    ]
  });
  await scene.activate();
  // Drawn when the canvas says it's on this scene.
  for ( let i = 0; i < 200 && !(canvas.ready && (canvas.scene === scene)); i++ ) await settle(50);
  return scene;
}

/**
 * Build the fight.
 * @param {object} [options]
 * @param {"before"|"fight"|"group"} [options.stage]
 *   before: initiative still being rolled. fight: round 2, Krusk's turn. group: a shared group turn.
 */
export async function build({ stage = "fight" } = {}) {
  if ( game.paused ) await game.togglePause(false, { broadcast: true });
  await Combat.deleteDocuments([], { deleteAll: true });
  await ChatMessage.deleteDocuments([], { deleteAll: true });
  const actors = [];
  for ( const member of CAST ) actors.push(await castActor(member));
  for ( const actor of new Set(actors) ) {
    await actor.deleteEmbeddedDocuments("ActiveEffect", actor.effects.filter(e => e.flags.world?.scbShowcase).map(e => e.id));
    if ( actor.type === "character" ) {
      await actor.update({ "system.attributes.hp.value": actor.system.attributes.hp.max,
        "system.attributes.inspiration": actor.name === "Zanna" });
    }
  }
  const scene = await buildScene();
  const tokenData = [];
  for ( const [i, { key, at, facing }] of CAST.entries() ) {
    const doc = await actors[i].getTokenDocument({ x: at[0] * GRID, y: at[1] * GRID, rotation: facing });
    // Labelled: documents aren't promised back in the order they were sent.
    tokenData.push({ ...doc.toObject(), flags: { world: { scbKey: key } } });
  }
  const tokens = await scene.createEmbeddedDocuments("Token", tokenData);
  const combat = await Combat.create({ scene: scene.id, active: true });
  const made = await combat.createEmbeddedDocuments("Combatant",
    tokens.map(t => ({ tokenId: t.id, sceneId: scene.id, actorId: t.actorId })));
  const cast = Object.fromEntries(made.map(c => [c.token.flags.world.scbKey, c]));

  if ( stage === "before" ) {
    // The GM has rolled for some, and one player has rolled: the rest still show their d20.
    await combat.updateEmbeddedDocuments("Combatant", ["dragon", "krusk", "veteran", "hound"].map(k => (
      { _id: cast[k].id, initiative: CAST.find(m => m.key === k).initiative })));
    await settle(400);
    return;
  }

  // For the group turn the heroes come together at the top of the order.
  const grouped = { zanna: 22, krusk: 21, akra: 20, quillathe: 19, wolf: 18.99, dragon: 17, veteran: 14, hound: 12, hound2: 8 };
  await combat.updateEmbeddedDocuments("Combatant", CAST.map(m => ({ _id: cast[m.key].id,
    initiative: stage === "group" ? grouped[m.key] : m.initiative,
    ...(m.follows ? { [`flags.${MODULE_ID}.follows`]: { id: cast[m.follows].id, since: 1 } } : {}) })));
  await combat.startCombat();
  for ( const m of CAST ) {
    if ( !m.hp ) continue;
    const actor = cast[m.key].actor;
    await actor.update({ "system.attributes.hp.value": Math.round(actor.system.attributes.hp.max * m.hp) });
  }
  await game.modules.get(MODULE_ID).api.bar.addEvent({ name: "Lava Surge",
    img: "icons/magic/fire/projectile-meteor-salvo-strong-red.webp", initiative: stage === "group" ? 13 : 20,
    duration: 3, hidden: false });
  await game.settings.set(MODULE_ID, "recentEvents", [
    { name: "Lava Surge", img: "icons/magic/fire/projectile-meteor-salvo-strong-red.webp", initiative: 20, duration: 3, hidden: false },
    { name: "Reinforcements", img: "icons/environment/people/charge.webp", initiative: 0, duration: 1, hidden: true }]);
  await combat.nextRound();
  await combat.update({ turn: combat.turns.findIndex(c => c === cast.krusk) });

  await effect(cast.krusk.actor, "Bless", "icons/magic/holy/prayer-hands-glowing-yellow.webp", 10, "Bless");
  await effect(cast.krusk.actor, "Shield of Faith", "icons/magic/defensive/shield-barrier-glowing-blue.webp", 5, "Shield of Faith");
  await effect(cast.akra.actor, "Bless", "icons/magic/holy/prayer-hands-glowing-yellow.webp", 10, "Bless");
  await cast.hound.actor.toggleStatusEffect("prone", { active: true });
  await cast.veteran.actor.toggleStatusEffect("restrained", { active: true });
  // Two legendary actions left of three.
  await cast.dragon.actor.update({ "system.resources.legact.spent": 1 });
  // Krusk has spent his Bonus Action; a hound its Reaction.
  await cast.krusk.update({ [`flags.${MODULE_ID}.economy`]: { action: false, bonus: true, reaction: false } });
  await cast.hound.update({ [`flags.${MODULE_ID}.economy`]: { action: false, bonus: false, reaction: true } });
  // Four squares of his movement, walked for real so the ruler's own measurement is on the card.
  const token = cast.krusk.token;
  await token.move([{ x: token.x + (2 * GRID), y: token.y }, { x: token.x + (3 * GRID), y: token.y + GRID }]);
  await settle(1200);

  if ( stage === "group" ) {
    const run = combat.turns.filter(c => c.actor?.hasPlayerOwner);
    // Zanna acts and ends, then Krusk steps in: a turn change, as when it's played.
    await combat.update({ turn: combat.turns.indexOf(cast.zanna) });
    await combat.update({ turn: combat.turns.indexOf(cast.krusk), [`flags.${MODULE_ID}.groupTurn`]:
      { round: combat.round, start: combat.turns.indexOf(run[0]), started: [], ended: [cast.zanna.id] } });
  }
  await settle(400);
}

/** A timed effect with its SRD spell's text, so the tooltip has something real to say. */
async function effect(actor, name, img, rounds, spellName) {
  const pack = game.packs.get("dnd5e.spells");
  const entry = (await pack.getIndex()).find(e => e.name === spellName);
  const spell = entry ? await pack.getDocument(entry._id) : null;
  await actor.createEmbeddedDocuments("ActiveEffect", [{ name, img, duration: { value: rounds, units: "rounds" },
    description: spell?.system.description.value ?? "", flags: { world: { scbShowcase: EFFECT } } }]);
}

/** Point this client's camera at the fight and quieten the rest of the interface. */
export async function frame({ x, y, scale }) {
  ui.sidebar.toggleExpanded(false);
  ui.notifications.clear();
  game.tooltip.deactivate();
  canvas.tokens?.releaseAll();
  await canvas.pan({ x, y, scale });
  await settle(300);
}
