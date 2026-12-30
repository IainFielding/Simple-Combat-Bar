/**
 * Capture the bar on a real, lit battlemap (not pixel-diffed).
 *
 *   node screenshots.mjs                    # into results/shots/ (not tracked)
 *   node screenshots.mjs --docs             # the README's images, into docs/screenshots/ (tracked)
 *   node screenshots.mjs --only=gm,tooltip  # just these
 *   node screenshots.mjs --style=medallion
 *
 * The fight is built by in-world/showcase.mjs. Everything is drawn by the real canvas on the GPU, at
 * 2×, with the module's default settings (but Fit to Width, so every card shows), and saved as WebP.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODULE_ID, PLAYER_USER } from "./config.mjs";
import { startFoundry } from "./lib/server.mjs";
import { Session } from "./lib/session.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split("=")[1] ?? null;
const out = option("out") ?? (process.argv.includes("--docs") ? path.join(here, "..", "docs", "screenshots")
  : path.join(here, "results", "shots"));
fs.mkdirSync(out, { recursive: true });
const only = option("only")?.split(",") ?? null;
const style = option("style") ?? "card";
const want = (...names) => !only || names.some(n => only.includes(n));

const viewport = { width: 1600, height: 900 };
const open = user => Session.open({ viewport, deviceScaleFactor: 2, canvas: true, gpu: true, ...(user ? { user } : {}) });
/** The whole fight, clear of the bar; and closer in, for shots of the top of the screen. */
const WIDE = { x: 1500, y: 800, scale: 0.78 };
const CLOSE = { x: 1420, y: 1010, scale: 0.95 };

const showcase = (session, fn, arg) => session.eval(async ({ id, fn, arg }) => {
  const module = await import(`/modules/${id}/test-e2e/in-world/showcase.mjs`);
  return module[fn](arg);
}, { id: MODULE_ID, fn, arg });

/** Save a capture as WebP, encoded by the browser so there's nothing extra to install. */
async function save(session, name, target, options = {}) {
  await session.eval(() => ui.notifications.clear());
  const png = (await target.screenshot({ animations: "allow", ...options })).toString("base64");
  const webp = await session.eval(async png => {
    const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/webp", quality: 0.88 })).arrayBuffer());
    let text = "";
    for ( let i = 0; i < bytes.length; i += 32768 ) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
  }, png);
  fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(webp, "base64"));
  console.log(`  ${name}.webp  ${Math.round(webp.length * 0.75 / 1024)} KB`);
}

/** The top of the screen: the bar's own width plus a margin, and as far down as `height`. */
async function top(session, name, height, margin = 60) {
  const box = await session.page.locator("#scb-root .scb-bar").boundingBox();
  const left = Math.max(0, Math.floor(box.x - margin));
  const right = Math.min(viewport.width, Math.ceil(box.x + box.width + margin));
  await save(session, name, session.page, { clip: { x: left, y: 0, width: right - left, height } });
}

const park = session => session.page.mouse.move(viewport.width / 2, viewport.height - 200);

const server = await startFoundry("playwright-combat");
const sessions = [];
let gm;
try {
  gm = await open();
  sessions.push(gm);
  await gm.eval(async ({ id, style }) => {
    // The module as a new world has it, whatever the suites left set.
    for ( const [key, setting] of game.settings.settings ) {
      if ( key.startsWith(`${id}.`) && (setting.config || setting.scope === "world") ) {
        await game.settings.set(id, setting.key, setting.default);
      }
    }
    await game.settings.set(id, "portraitStyle", style);
    // The whole fight on the bar at once, rather than scrolled.
    await game.settings.set(id, "overflow", "autofit");
  }, { id: MODULE_ID, style });

  if ( want("initiative") ) {
    await showcase(gm, "build", { stage: "before" });
    await showcase(gm, "frame", CLOSE);
    await park(gm);
    await gm.page.waitForTimeout(1200);
    await top(gm, "initiative", 420);
  }

  await showcase(gm, "build", { stage: "fight" });
  await showcase(gm, "frame", WIDE);
  await park(gm);
  await gm.page.waitForTimeout(1500);
  if ( want("gm") ) await save(gm, "gm", gm.page, { clip: { x: 0, y: 0, width: viewport.width, height: 810 } });

  if ( want("tooltip") ) {
    await showcase(gm, "frame", CLOSE);
    await gm.page.hover("#scb-root .scb-portrait.is-current .scb-img");
    await gm.page.waitForTimeout(1200);
    await top(gm, "tooltip", 620, 170);
    await park(gm);
  }
  if ( want("event-dialog") ) {
    await gm.page.click("#scb-root .scb-tab.addEvent");
    const dialog = gm.page.locator(".scb-event-dialog");
    await dialog.waitFor();
    await gm.page.waitForTimeout(500);
    await save(gm, "event-dialog", dialog);
    await dialog.locator('[data-action="close"]').first().click();
  }
  if ( want("trackers") ) {
    await gm.eval(id => new (game.settings.menus.get(`${id}.trackers`).type)().render({ force: true }), MODULE_ID);
    const trackers = gm.page.locator("#scb-trackers-config");
    await trackers.waitFor();
    await gm.page.mouse.move(5, 880);
    await gm.eval(() => game.tooltip.deactivate());
    await gm.page.waitForTimeout(600);
    await save(gm, "trackers", trackers);
    await trackers.locator('[data-action="close"]').first().click();
  }
  if ( want("settings", "my-turn") ) {
    await gm.eval(id => new foundry.applications.settings.SettingsConfig({ initialCategory: id }).render({ force: true }), MODULE_ID);
    const config = gm.page.locator("#settings-config");
    await config.waitFor();
    await gm.page.mouse.move(5, 880);
    await gm.page.waitForTimeout(600);
    await save(gm, "settings", config);
    await config.locator(`button[data-key="${MODULE_ID}.myTurn"]`).click();
    const myTurn = gm.page.locator("#scb-settings-myTurn");
    await myTurn.waitFor();
    await gm.page.mouse.move(5, 880);
    await gm.page.waitForTimeout(500);
    await save(gm, "my-turn", myTurn);
    await gm.eval(() => {
      for ( const id of ["scb-settings-myTurn", "settings-config"] ) foundry.applications.instances.get(id)?.close();
    });
  }

  let player;
  if ( want("player", "targeting", "your-turn", "group-turn") ) {
    player = await open(PLAYER_USER);
    sessions.push(player);
    await player.eval(id => game.settings.set(id, "overflow", "autofit"), MODULE_ID);
    await showcase(player, "frame", WIDE);
    await park(player);
    await player.page.waitForTimeout(1500);
  }
  if ( want("player") ) {
    await showcase(player, "frame", CLOSE);
    await player.page.waitForTimeout(500);
    await top(player, "player", 420);
  }
  if ( want("targeting") ) {
    await showcase(player, "frame", CLOSE);
    const targeted = await player.eval(() => {
      const enemies = game.combat.turns.filter(c => (c.token?.disposition === -1) && c.token.object?.visible);
      for ( const c of enemies.slice(0, 2) ) c.token.object.setTarget(true, { releaseOthers: false });
      return game.user.targets.size;
    });
    if ( targeted < 2 ) console.warn(`Only ${targeted} target(s) set for the targeting shot.`);
    await player.page.waitForTimeout(700);
    await top(player, "targeting", 620);
    await player.eval(() => game.user.targets.forEach(t => t.setTarget(false)));
  }
  if ( want("your-turn") ) {
    await showcase(player, "frame", CLOSE);
    // Hold the banner where it's fully shown: a capture can take longer than it stays up.
    await player.eval(id => {
      const bar = game.modules.get(id).api.bar;
      bar.announce("yourTurn", [bar.combat.combatant.name], "large");
      for ( const animation of bar.root.querySelector(".scb-notice-card").getAnimations() ) {
        animation.currentTime = 1000;
        animation.pause();
      }
    }, MODULE_ID);
    await top(player, "your-turn", 520);
  }
  if ( want("group-turn") ) {
    await gm.eval(id => game.settings.set(id, "groupTeams", "bg3"), MODULE_ID);
    await showcase(gm, "build", { stage: "group" });
    await player.page.waitForTimeout(2500);
    await showcase(player, "frame", CLOSE);
    await player.page.waitForTimeout(800);
    await top(player, "group-turn", 420);
  }
  console.log(`Saved to ${out}`);
} catch ( err ) {
  if ( gm ) console.error(gm.tail(20));
  throw err;
} finally {
  if ( gm ) {
    await gm.eval(id => game.settings.set(id, "groupTeams", "off"), MODULE_ID).catch(() => {});
    await showcase(gm, "teardown").catch(err => console.warn(`Teardown: ${err.message}`));
  }
  for ( const session of sessions.slice(1) ) await session.close({ shutDownWorld: false });
  await gm?.close();
  await server.stop();
}
