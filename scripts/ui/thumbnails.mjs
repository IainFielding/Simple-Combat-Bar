/**
 * Small copies of portrait art.
 *
 * Token and actor art is often 2048px or 4096px square, and a card is about 100px wide. Given the
 * original, the browser decodes the whole thing again whenever the card is redrawn at a new size
 * and the decoded copy has been dropped from its cache: 64MB per 4096px image, on every turn change
 * in a big fight. So each image is scaled down once, and the cards show the copy.
 *
 * The original shows until its copy is ready, and stays when there can't be one: SVG and video,
 * animated art (a copy would freeze it), art already small, and art on another server that doesn't
 * allow it to be read (CORS).
 *
 * Downloading and scaling are separate steps. Only the scaling waits its turn, so a server that never
 * answers holds up its own image and nobody else's.
 */

/** Copies kept, across combats. Each is a few KB; the least recently used goes first. */
const LIMIT = 200;
/** Images decoded at once. Each full-size 4096px decode holds 64MB while it is scaled. */
const PARALLEL = 2;
/** Widths are rounded up to this, so a small zoom doesn't redo every copy. */
const STEP = 64;
const QUALITY = 0.9;
/** Not worth a copy unless the original has at least this many times its width and height. */
const WORTHWHILE = 1.5;
/** Bytes read to tell whether an image is animated. */
const HEAD = 65536;

const SKIP = /^data:|\.(svg|gif|webm|mp4|m4v|ogv|ogg)(\?|#|$)/i;

export class Thumbnails {

  /**
   * `url`: undefined while the copy is being made, null if there can't be one. `version`: which
   * version of the file it was made from. `round`: the last {@link recheck} it was checked in.
   * @type {Map<string, {url: string|null|undefined, version: string|null, round: number,
   *   promise: Promise<string|null>}>}
   */
  #entries = new Map();
  #queue = [];
  #running = 0;
  #width = 0;
  #aspect = 0;
  #round = 0;
  #disposed = false;
  #read;
  #make;
  #version;
  #limit;

  /**
   * @param {object} [env]  Injectable, for tests.
   * @param {(src: string, width: number, height: number) => Promise<Original|null>} [env.read]
   * @param {(original: Original) => Promise<string|null>} [env.make]
   * @param {(src: string) => Promise<string|null>} [env.version]
   * @param {number} [env.limit]
   */
  constructor({ read = readOriginal, make = makeThumbnail, version = currentVersion, limit = LIMIT } = {}) {
    this.#read = read;
    this.#make = make;
    this.#version = version;
    this.#limit = limit;
  }

  /**
   * Set the largest size a card is drawn at. The measured width wavers by a fraction of a pixel as
   * the window is resized, so copies a little too big are kept: only a card that outgrows them, or
   * shrinks by two steps or more, asks for new ones.
   * @param {number} width   In device pixels.
   * @param {number} aspect  Height ÷ width.
   * @returns {boolean}  Whether copies are now wanted at a different size.
   */
  resize(width, aspect) {
    if ( !(width > 0) || !(aspect > 0) ) return false;
    if ( (aspect === this.#aspect) && (width <= this.#width) && (width > this.#width - (STEP * 2)) ) return false;
    this.#width = Math.ceil(width / STEP) * STEP;
    this.#aspect = aspect;
    return true;
  }

  /**
   * Check each copy against its file again, the next time it's asked for: art can be replaced under
   * the same name between fights.
   */
  recheck() {
    this.#round++;
  }

  /** The copy to show now, or null for the original (there is no copy, or not yet). */
  get(src) {
    const key = this.#key(src);
    const entry = this.#entries.get(key);
    if ( !entry ) return null;
    // Most recently used last.
    this.#entries.delete(key);
    this.#entries.set(key, entry);
    return entry.url ?? null;
  }

  /**
   * Make the copy, once per image and size. One made before the last {@link recheck} is made again
   * if its file has changed since.
   * @returns {Promise<string|null>}  Never rejects; null means keep the original.
   */
  load(src) {
    if ( this.#disposed || !this.#width || !src || SKIP.test(src) ) return Promise.resolve(null);
    const key = this.#key(src);
    const known = this.#entries.get(key);
    if ( known ) {
      if ( known.url && known.version && (known.round !== this.#round) ) {
        known.round = this.#round;
        known.promise = this.#refresh(key, known, src);
      }
      return known.promise;
    }
    const entry = { url: undefined, version: null, round: this.#round, promise: null };
    this.#entries.set(key, entry);
    entry.promise = this.#create(key, entry, src);
    this.#trim();
    return entry.promise;
  }

  async #create(key, entry, src) {
    // Dropped, or wanted at another size, while it was downloading or waiting its turn.
    const stale = () => (this.#entries.get(key) !== entry) || (this.#key(src) !== key);
    const original = await this.#read(src, this.#width, Math.round(this.#width * this.#aspect)).catch(() => null);
    const url = !original || stale() ? null
      : await this.#turn(() => stale() ? null : this.#make(original)).catch(() => null);
    if ( this.#entries.get(key) !== entry ) {
      if ( url ) URL.revokeObjectURL(url);
      return null;
    }
    if ( !url && stale() ) this.#entries.delete(key);
    else {
      entry.url = url;
      entry.version = original?.version ?? null;
    }
    return url;
  }

  /** The copy there is, or a new one if its file has changed. */
  async #refresh(key, entry, src) {
    const version = await this.#version(src).catch(() => null);
    if ( !version || (version === entry.version) || (this.#entries.get(key) !== entry) ) return this.get(src);
    URL.revokeObjectURL(entry.url);
    this.#entries.delete(key);
    return this.load(src);
  }

  /** Release every copy. Images already on screen keep what they loaded. */
  dispose() {
    this.#disposed = true;
    for ( const entry of this.#entries.values() ) if ( entry.url ) URL.revokeObjectURL(entry.url);
    this.#entries.clear();
  }

  #key(src) {
    return `${this.#width}x${this.#aspect}|${src}`;
  }

  #trim() {
    for ( const [key, entry] of this.#entries ) {
      if ( this.#entries.size <= this.#limit ) return;
      if ( entry.url === undefined ) continue; // Still being made.
      if ( entry.url ) URL.revokeObjectURL(entry.url);
      this.#entries.delete(key);
    }
  }

  /** Run a job once fewer than {@link PARALLEL} others are running. */
  async #turn(job) {
    if ( this.#running >= PARALLEL ) await new Promise(resolve => this.#queue.push(resolve));
    else this.#running++;
    try {
      return await job();
    } finally {
      // The slot goes straight to whoever is next, so nobody can slip in between.
      const next = this.#queue.shift();
      if ( next ) next();
      else this.#running--;
    }
  }
}

/**
 * Whether an image file is animated, from its first bytes: GIF (animated or not: few are worth
 * copying), and animated WebP, PNG and AVIF. Goes by the content, since files are often misnamed.
 * @param {Uint8Array} bytes
 * @returns {boolean|null}  Null for a PNG whose answer lies past these bytes.
 */
export function isAnimated(bytes) {
  const text = (from, to) => String.fromCharCode(...bytes.subarray(from, to));
  if ( text(0, 4) === "GIF8" ) return true;
  if ( (text(0, 4) === "RIFF") && (text(8, 16) === "WEBPVP8X") ) return !!(bytes[20] & 0x02);
  if ( text(1, 4) === "PNG" ) {
    // The animation chunk, if there is one, comes before the first image data.
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for ( let at = 8; at + 8 <= bytes.length; at += view.getUint32(at) + 12 ) {
      const type = text(at + 4, at + 8);
      if ( type === "acTL" ) return true;
      if ( type === "IDAT" ) return false;
    }
    return null;
  }
  return (text(4, 8) === "ftyp") && (text(8, 12) === "avis");
}

/**
 * @typedef {object} Original
 * @property {Blob} blob
 * @property {number} width    Of the copy to make.
 * @property {number} height
 * @property {string|null} version
 */

/**
 * Download an image, if a copy that just covers width × height is worth making.
 * @returns {Promise<Original|null>}  Null if the original should be used.
 */
async function readOriginal(src, width, height) {
  if ( !globalThis.OffscreenCanvas || !globalThis.createImageBitmap ) return null;
  // Loading reads the size without decoding, and shares the card's own request.
  const original = await loadImage(src);
  const { naturalWidth, naturalHeight } = original;
  const scale = Math.max(width / naturalWidth, height / naturalHeight);
  if ( !(scale * WORTHWHILE < 1) ) return null;

  const response = await fetchArt(src);
  if ( !response.ok ) return null;
  const blob = await response.blob();
  // A PNG can carry any amount of text (an image generator's whole workflow) before it says.
  const animated = isAnimated(new Uint8Array(await blob.slice(0, HEAD).arrayBuffer()))
    ?? isAnimated(new Uint8Array(await blob.arrayBuffer()));
  if ( animated ) return null;
  return { blob, version: versionOf(response),
    width: Math.ceil(naturalWidth * scale), height: Math.ceil(naturalHeight * scale) };
}

/**
 * Fetch art, from another server if need be. The card's own `<img>` asks without CORS, and a server
 * that only sends CORS headers when asked (Amazon S3) leaves an answer in the browser's cache that
 * fetch may not read. Asking again past the cache gets one it may.
 */
async function fetchArt(src) {
  try {
    return await fetch(src);
  } catch ( err ) {
    if ( new URL(src, document.baseURI).origin === location.origin ) throw err;
    return fetch(src, { cache: "reload" });
  }
}

/** What tells one version of a file from the next, or null if the server doesn't say. */
function versionOf(response) {
  return response.headers.get("etag") ?? response.headers.get("last-modified");
}

/** The version of a file on the server now, without downloading it. */
async function currentVersion(src) {
  const response = await fetch(src, { method: "HEAD", cache: "no-store" });
  return response.ok ? versionOf(response) : null;
}

/**
 * Scale an image down.
 * @param {Original} original
 * @returns {Promise<string>}  An object URL.
 */
async function makeThumbnail({ blob, width, height }) {
  // Scaled straight from the file: given a decoded bitmap instead, the browser may scale it on the
  // main thread.
  const bitmap = await createImageBitmap(blob,
    { resizeWidth: width, resizeHeight: height, resizeQuality: "high" });
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  bitmap.close();
  const url = URL.createObjectURL(await canvas.convertToBlob({ type: "image/webp", quality: QUALITY }));
  try {
    // Ready to paint before a card switches to it.
    const copy = new Image();
    copy.src = url;
    await copy.decode();
    return url;
  } catch ( err ) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}
