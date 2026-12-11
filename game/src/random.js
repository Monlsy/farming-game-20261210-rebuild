// Seeded randomness for Willow Creek Farm. Every random draw in the game
// comes from one of these, so the same seed always plays the same farm:
// weather rolls, market prices and chicken moods are all reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A tiny deterministic picker: index from a float in [0, 1). */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** Deterministic shuffle (Fisher-Yates) driven by the seeded rng. */
export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
