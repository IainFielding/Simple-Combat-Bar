// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULTS } from "../scripts/config.mjs";
import { buildPortraitModel } from "../scripts/model/portrait-model.mjs";
import { portraitStyle } from "../scripts/ui/portrait-styles.mjs";
import { PortraitView } from "../scripts/ui/portrait-view.mjs";
import { Thumbnails, isAnimated } from "../scripts/ui/thumbnails.mjs";

const tick = () => new Promise(resolve => setTimeout(resolve));

/** Files that download at once, and a maker whose copies finish when the test says so. */
function manual() {
  const jobs = [];
  const read = vi.fn(async (src, width, height) => ({ src, width, height, version: "v1" }));
  const make = vi.fn(({ src, width, height }) => new Promise((resolve, reject) => {
    jobs.push({ src, width, height, done: () => resolve(`blob:${src}@${width}`), none: () => resolve(null), reject });
  }));
  return { jobs, read, make };
}

let revoked;
const realRevoke = URL.revokeObjectURL;
beforeEach(() => {
  revoked = [];
  URL.revokeObjectURL = url => revoked.push(url);
});
afterEach(() => { URL.revokeObjectURL = realRevoke; });

describe("Thumbnails", () => {
  it("makes each copy once, however many cards ask", async () => {
    const { jobs, read, make } = manual();
    const t = new Thumbnails({ read, make });
    t.resize(100, 1.5);
    const both = [t.load("a.webp"), t.load("a.webp")];
    expect(t.get("a.webp")).toBeNull();
    await tick();
    jobs[0].done();
    expect(await Promise.all(both)).toEqual(["blob:a.webp@128", "blob:a.webp@128"]);
    expect(t.get("a.webp")).toBe("blob:a.webp@128");
    expect(make).toHaveBeenCalledTimes(1);
    expect(jobs[0].height).toBe(192);
  });

  it("decodes only two images at a time", async () => {
    const { jobs, read, make } = manual();
    const t = new Thumbnails({ read, make });
    t.resize(100, 1);
    for ( const src of ["a", "b", "c"] ) t.load(src);
    await tick();
    expect(jobs).toHaveLength(2);
    jobs[0].done();
    await tick();
    expect(jobs.map(j => j.src)).toEqual(["a", "b", "c"]);
  });

  it("keeps the original, without asking again, when a copy isn't wanted or fails", async () => {
    const { jobs, read, make } = manual();
    const t = new Thumbnails({ read, make });
    t.resize(100, 1);
    const results = [t.load("small.webp"), t.load("cors.webp")];
    await tick();
    jobs[0].none();
    jobs[1].reject(new Error("CORS"));
    expect(await Promise.all(results)).toEqual([null, null]);
    await t.load("cors.webp");
    expect(make).toHaveBeenCalledTimes(2);
  });

  it.each(["icons/x.svg", "a.GIF?v=1", "token.webm", "data:image/png;base64,AA"])("leaves %s alone", async src => {
    const { read, make } = manual();
    const t = new Thumbnails({ read, make });
    t.resize(100, 1);
    expect(await t.load(src)).toBeNull();
    expect(read).not.toHaveBeenCalled();
    expect(make).not.toHaveBeenCalled();
  });

  it("asks for new copies only when the size really changes", () => {
    const t = new Thumbnails(manual());
    expect(t.resize(85, 1.5)).toBe(true);
    expect(t.resize(86, 1.5)).toBe(false);
    expect(t.resize(170, 1.5)).toBe(true);
    expect(t.resize(0, 1.5)).toBe(false);
    expect(t.resize(170, 1)).toBe(true);
    expect(t.resize(400, 1)).toBe(true);
    expect(t.resize(170, 1)).toBe(true);
  });

  // The measured width wavers as the window is resized, 128px (a step's edge) included.
  it.each([118, 128])("keeps its copies while the width wavers around %d", width => {
    const t = new Thumbnails(manual());
    t.resize(width * 1.005, 1.5);
    for ( let i = 0; i < 500; i++ ) expect(t.resize(width * (0.995 + (i / 50_000)), 1.5)).toBe(false);
  });

  it("isn't held up by servers that never answer", async () => {
    const { read, make } = manual();
    const hang = src => src.startsWith("hang") ? new Promise(() => {}) : read(src);
    const t = new Thumbnails({ read: hang, make: async ({ src }) => { make(src); return `blob:${src}`; } });
    t.resize(100, 1);
    for ( const src of ["hang1", "hang2", "hang3"] ) t.load(src);
    expect(await t.load("a")).toBe("blob:a");
  });

  it("makes a copy again after a recheck only if the file has changed", async () => {
    let version = "v1";
    const make = vi.fn(async ({ src, version }) => `blob:${src}@${version}`);
    const check = vi.fn(async () => version);
    const t = new Thumbnails({ read: async src => ({ src, version }), make, version: check });
    t.resize(100, 1);
    await t.load("a");
    await t.load("a");
    expect(check).not.toHaveBeenCalled();
    t.recheck();
    expect(await t.load("a")).toBe("blob:a@v1");
    await t.load("a");
    expect(check).toHaveBeenCalledTimes(1);
    version = "v2";
    t.recheck();
    expect(await t.load("a")).toBe("blob:a@v2");
    expect(revoked).toEqual(["blob:a@v1"]);
    // A server that can't say leaves the copy as it is.
    version = null;
    t.recheck();
    expect(await t.load("a")).toBe("blob:a@v2");
    expect(make).toHaveBeenCalledTimes(2);
  });

  it("drops the least recently used copy past its limit", async () => {
    const t = new Thumbnails({ read: async src => src, make: async src => `blob:${src}`, limit: 2 });
    t.resize(100, 1);
    await t.load("a");
    await t.load("b");
    t.get("a");
    await t.load("c");
    expect(revoked).toEqual(["blob:b"]);
    expect(t.get("a")).toBe("blob:a");
  });

  it("releases every copy on dispose, one still being made included", async () => {
    const { jobs, read, make } = manual();
    const t = new Thumbnails({ read, make });
    t.resize(100, 1);
    t.load("a");
    const late = t.load("b");
    await tick();
    jobs[0].done();
    await tick();
    t.dispose();
    jobs[1].done();
    expect(await late).toBeNull();
    expect(revoked).toEqual(["blob:a@128", "blob:b@128"]);
  });
});

describe("PortraitView art", () => {
  const model = img => buildPortraitModel({
    id: "c1", name: "Goblin", img, side: "enemy", isGM: true, isOwner: true, canObserve: true, isPC: false,
    hidden: false, defeated: false, initiative: 1, tokenDisplayName: 0, hp: null, description: null,
    isEvent: false, eventRoundsLeft: null
  }, { settings: DEFAULTS, current: false, acted: false, run: null });
  const setup = () => {
    const { jobs, read, make } = manual();
    const thumbnails = new Thumbnails({ read, make });
    thumbnails.resize(100, 1);
    const view = new PortraitView("c1", portraitStyle("card"), thumbnails);
    return { jobs, thumbnails, view, src: () => view.element.querySelector(".scb-img").getAttribute("src") };
  };

  it("shows the original until its copy is ready", async () => {
    const { jobs, view, src } = setup();
    view.patch(model("a.webp"));
    expect(src()).toBe("a.webp");
    await tick();
    jobs[0].done();
    await tick();
    expect(src()).toBe("blob:a.webp@128");
  });

  it("ignores a copy of art it no longer shows", async () => {
    const { jobs, view, src } = setup();
    view.patch(model("a.webp"));
    view.patch(model("b.webp"));
    await tick();
    jobs[0].done();
    await tick();
    expect(src()).toBe("b.webp");
  });

  it("ignores a copy at a size no longer wanted", async () => {
    const { jobs, thumbnails, view, src } = setup();
    view.patch(model("a.webp"));
    await tick();
    thumbnails.resize(200, 1);
    view.refreshArt();
    await tick();
    jobs[1].done();
    await tick();
    jobs[0].done();
    await tick();
    expect(src()).toBe("blob:a.webp@256");
  });

  it("keeps the copy it has until one at the new size is ready", async () => {
    const { jobs, thumbnails, view, src } = setup();
    view.patch(model("a.webp"));
    await tick();
    jobs[0].done();
    await tick();
    thumbnails.resize(200, 1);
    view.refreshArt();
    await tick();
    expect(src()).toBe("blob:a.webp@128");
    jobs[1].done();
    await tick();
    expect(src()).toBe("blob:a.webp@256");
  });

  it("goes back to the original when there can't be a copy at the new size", async () => {
    const { jobs, thumbnails, view, src } = setup();
    view.patch(model("a.webp"));
    await tick();
    jobs[0].done();
    await tick();
    thumbnails.resize(200, 1);
    view.refreshArt();
    await tick();
    jobs[1].none();
    await tick();
    expect(src()).toBe("a.webp");
  });

  it("leaves a picture another module put there alone until the art changes", async () => {
    const { jobs, thumbnails, view, src } = setup();
    view.patch(model("a.webp"));
    view.element.querySelector(".scb-img").src = "theirs.webp";
    await tick();
    jobs[0].done();
    await tick();
    expect(src()).toBe("theirs.webp");
    thumbnails.resize(200, 1);
    view.refreshArt();
    await tick();
    jobs[1].done();
    await tick();
    expect(src()).toBe("theirs.webp");
    view.patch(model("b.webp"));
    expect(src()).toBe("b.webp");
  });
});

describe("isAnimated", () => {
  const ascii = text => [...text].map(c => c.charCodeAt(0));
  const chunk = (type, length = 0) => [0, 0, 0, length, ...ascii(type), ...Array(length + 4).fill(0)];
  const webp = flags => new Uint8Array([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBPVP8X"), 10, 0, 0, 0, flags]);
  const png = (...chunks) => new Uint8Array([0x89, ...ascii("PNG"), 13, 10, 26, 10, ...chunks.flat()]);

  it("spots animated WebP, PNG and AVIF", () => {
    expect(isAnimated(webp(0x12))).toBe(true);
    expect(isAnimated(png(chunk("IHDR", 13), chunk("acTL", 8), chunk("IDAT")))).toBe(true);
    expect(isAnimated(new Uint8Array([0, 0, 0, 28, ...ascii("ftypavis")]))).toBe(true);
  });

  it("spots a GIF whatever it's called", () => {
    expect(isAnimated(new Uint8Array(ascii("GIF89a")))).toBe(true);
  });

  it("says when a PNG's answer lies further on", () => {
    const whole = png(chunk("IHDR", 13), chunk("tEXt", 200), chunk("acTL", 8), chunk("IDAT"));
    expect(isAnimated(whole.subarray(0, 100))).toBeNull();
    expect(isAnimated(whole)).toBe(true);
  });

  it("passes still images", () => {
    expect(isAnimated(webp(0x10))).toBe(false);
    expect(isAnimated(png(chunk("IHDR", 13), chunk("IDAT")))).toBe(false);
    expect(isAnimated(new Uint8Array([0xFF, 0xD8, 0xFF]))).toBe(false);
    expect(isAnimated(new Uint8Array())).toBe(false);
  });
});
