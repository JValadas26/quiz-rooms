/* Avatars drawn with DiceBear (MIT) using the "Big Smile" style by Ashley Seo (CC BY 4.0).
   Bundled into public/avatar.js with `npm run build:avatar`. */
import { createAvatar } from "@dicebear/core";
import * as bigSmile from "@dicebear/big-smile";

const S = bigSmile.schema.properties;
const opt = (k) => S[k].default;
// part order: skin, hair, hair colour, eyes, mouth, accessory (0 = none), background
const O = {
  skin: opt("skinColor"),
  hair: opt("hair"),
  hairColor: opt("hairColor"),
  eyes: opt("eyes"),
  mouth: opt("mouth"),
  acc: [null, ...opt("accessories")],
  bg: ["b6e3f4", "c0aede", "ffd5dc", "d1f4d9", "ffdfbf", "fde68a", "e0e7ff", "fecaca"],
};
const N = [O.skin.length, O.hair.length, O.hairColor.length, O.eyes.length, O.mouth.length, O.acc.length, O.bg.length];

const cache = new Map();
function uri(p) {
  const k = p.join(".");
  let u = cache.get(k);
  if (u) return u;
  const [s, h, hc, e, m, a, b] = p;
  u = createAvatar(bigSmile, {
    seed: "q",
    radius: 50,
    skinColor: [O.skin[s]],
    hair: [O.hair[h]],
    hairColor: [O.hairColor[hc]],
    eyes: [O.eyes[e]],
    mouth: [O.mouth[m]],
    accessories: a ? [O.acc[a]] : [O.acc[1]],
    accessoriesProbability: a ? 100 : 0,
    backgroundColor: [O.bg[b]],
  }).toDataUri();
  cache.set(k, u);
  return u;
}

window.QZAV = { N, O, uri, colors: { skin: O.skin, hairColor: O.hairColor, bg: O.bg } };
