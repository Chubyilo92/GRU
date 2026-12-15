/**
 * Small Python look-alikes so the port of design/renderer/ computes exactly what the Python does.
 * The drawing code calls these wherever Python's own behaviour differs from JavaScript's
 * (banker's rounding, f"{x:.2f}" formatting, % on negative numbers, the random module).
 */

/** Python's round(x): halves go to the even neighbour (round(2.5) == 2). */
export function pyRound(x: number): number {
  const r = Math.floor(x);
  const diff = x - r;
  if (diff < 0.5) return r;
  if (diff > 0.5) return r + 1;
  return r % 2 === 0 ? r : r + 1;
}

/** Python's f"{x:.Nf}": the exact binary value, rounded half to even on exact ties. */
export function fx(x: number, digits: number): string {
  const neg = x < 0 || Object.is(x, -0);
  const a = Math.abs(x);
  const full = a.toFixed(100);
  const dot = full.indexOf('.');
  const ip = full.slice(0, dot);
  const fp = full.slice(dot + 1);
  const rest = fp.slice(digits);
  let out: string;
  if (/^50*$/.test(rest)) {
    // an exact tie: keep the even last digit
    const truncated = digits > 0 ? `${ip}.${fp.slice(0, digits)}` : ip;
    const last = truncated.charCodeAt(truncated.length - 1) - 48;
    out = last % 2 === 0 ? truncated : a.toFixed(digits);
  } else {
    out = a.toFixed(digits);
  }
  return neg ? `-${out}` : out;
}

/** Python's round(x, n). */
export function pyRoundN(x: number, digits: number): number {
  return Number(fx(x, digits));
}

/** Python's a % b for floats (the result takes the sign of b). */
export function pyMod(a: number, b: number): number {
  let m = a % b;
  if (m !== 0 && b < 0 !== m < 0) m += b;
  return m;
}

/** Python's int(x) for a float. */
export const pyInt = Math.trunc;

/** range(n) as an array, for loops written like the Python. */
export function range(a: number, b?: number, step = 1): number[] {
  const [lo, hi] = b === undefined ? [0, a] : [a, b];
  const out: number[] = [];
  if (step > 0) for (let i = lo; i < hi; i += step) out.push(i);
  else for (let i = lo; i > hi; i += step) out.push(i);
  return out;
}

/** CPython: x * (pi / 180). */
export const radians = (deg: number): number => deg * (Math.PI / 180);
/** CPython: x * (180 / pi). */
export const degrees = (rad: number): number => rad * (180 / Math.PI);

/**
 * Python's random.Random(seed): the same Mersenne Twister, seeding, random() and uniform(),
 * so the neglect drawings scatter their acne, stubble and tufts in exactly the same places.
 */
export class PyRandom {
  private mt = new Uint32Array(624);
  private mti = 625;

  constructor(seed: number) {
    // Python seeds an int by its absolute value split into 32-bit words (low word first).
    let n = Math.abs(Math.trunc(seed));
    const key: number[] = [];
    if (n === 0) key.push(0);
    while (n > 0) {
      key.push(n % 0x100000000);
      n = Math.floor(n / 0x100000000);
    }
    this.initByArray(key);
  }

  private initGenrand(s: number): void {
    const mt = this.mt;
    mt[0] = s >>> 0;
    for (let i = 1; i < 624; i++) {
      const prev = mt[i - 1]!;
      mt[i] = (Math.imul(1812433253, prev ^ (prev >>> 30)) + i) >>> 0;
    }
    this.mti = 624;
  }

  private initByArray(key: number[]): void {
    const mt = this.mt;
    this.initGenrand(19650218);
    let i = 1;
    let j = 0;
    for (let k = Math.max(624, key.length); k > 0; k--) {
      const prev = mt[i - 1]!;
      mt[i] = ((mt[i]! ^ Math.imul(prev ^ (prev >>> 30), 1664525)) + key[j]! + j) >>> 0;
      i++;
      j++;
      if (i >= 624) {
        mt[0] = mt[623]!;
        i = 1;
      }
      if (j >= key.length) j = 0;
    }
    for (let k = 623; k > 0; k--) {
      const prev = mt[i - 1]!;
      mt[i] = ((mt[i]! ^ Math.imul(prev ^ (prev >>> 30), 1566083941)) - i) >>> 0;
      i++;
      if (i >= 624) {
        mt[0] = mt[623]!;
        i = 1;
      }
    }
    mt[0] = 0x80000000;
  }

  private genrand(): number {
    const mt = this.mt;
    if (this.mti >= 624) {
      for (let kk = 0; kk < 624; kk++) {
        const y = (mt[kk]! & 0x80000000) | (mt[(kk + 1) % 624]! & 0x7fffffff);
        mt[kk] = mt[(kk + 397) % 624]! ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      this.mti = 0;
    }
    let y = mt[this.mti++]!;
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }

  random(): number {
    const a = this.genrand() >>> 5;
    const b = this.genrand() >>> 6;
    return (a * 67108864 + b) / 9007199254740992;
  }

  uniform(a: number, b: number): number {
    return a + (b - a) * this.random();
  }
}

/** dict.get(key, default) for the optional effect bags (fx, pose, needs). */
export function get<T>(obj: Record<string, unknown> | undefined, key: string, def: T): T {
  return obj && key in obj ? (obj[key] as T) : def;
}
