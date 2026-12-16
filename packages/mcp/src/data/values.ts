/**
 * Reading design values written as CSS prints them — colours, lengths, durations, numbers — so a
 * value can be compared with a token's value, exactly or by distance. Token values in the bundle
 * are printed the way tokens.css prints them (`#ff8a2b`, `rgb(24 26 28 / 0.5)`, `16px`, `150ms`).
 */

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export type Parsed =
  | { kind: 'color'; rgba: Rgba }
  | { kind: 'length'; px: number }
  | { kind: 'time'; ms: number }
  | { kind: 'number'; n: number };

const NUMBER = String.raw`[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?`;
const LENGTH = new RegExp(`^(${NUMBER})(px|rem)$`, 'i');
const TIME = new RegExp(`^(${NUMBER})(ms|s)$`, 'i');
const BARE = new RegExp(`^${NUMBER}$`, 'i');
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** The root font size `rem` is read at. */
export const ROOT_PX = 16;

function hex(value: string): Rgba | null {
  const m = HEX.exec(value);
  if (!m) return null;
  let h = m[1]!;
  if (h.length <= 4) h = [...h].map((c) => c + c).join('');
  const channel = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return { r: channel(0), g: channel(2), b: channel(4), a: h.length === 8 ? channel(6) / 255 : 1 };
}

/** The numbers inside `rgb()` / `hsl()`, comma or space syntax, alpha after `/` or as a fourth. */
function fnArgs(value: string, names: string[]): string[] | null {
  const m = /^([a-z]+)\((.*)\)$/i.exec(value.trim());
  if (!m || !names.includes(m[1]!.toLowerCase())) return null;
  return m[2]!
    .replace(/\//g, ' ')
    .split(/[\s,]+/)
    .filter(Boolean);
}

function channel(arg: string): number {
  return arg.endsWith('%') ? (parseFloat(arg) / 100) * 255 : parseFloat(arg);
}

function alpha(arg: string | undefined): number {
  if (arg === undefined) return 1;
  return arg.endsWith('%') ? parseFloat(arg) / 100 : parseFloat(arg);
}

function rgbFn(value: string): Rgba | null {
  const args = fnArgs(value, ['rgb', 'rgba']);
  if (!args || args.length < 3) return null;
  const [r, g, b] = args.slice(0, 3).map(channel);
  const out = { r: Math.round(r!), g: Math.round(g!), b: Math.round(b!), a: alpha(args[3]) };
  return Object.values(out).every(Number.isFinite) ? out : null;
}

function hslFn(value: string): Rgba | null {
  const args = fnArgs(value, ['hsl', 'hsla']);
  if (!args || args.length < 3) return null;
  const h = (((parseFloat(args[0]!) % 360) + 360) % 360) / 360;
  const s = parseFloat(args[1]!) / 100;
  const l = parseFloat(args[2]!) / 100;
  const hue = (p: number, q: number, t: number) => {
    const u = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const out = {
    r: Math.round(hue(p, q, h + 1 / 3) * 255),
    g: Math.round(hue(p, q, h) * 255),
    b: Math.round(hue(p, q, h - 1 / 3) * 255),
    a: alpha(args[3]),
  };
  return Object.values(out).every(Number.isFinite) ? out : null;
}

export function parseColor(value: string): Rgba | null {
  return hex(value) ?? rgbFn(value) ?? hslFn(value);
}

/** Read one value. `null` for anything that is not a colour, a px/rem length, a time or a number. */
export function parseValue(value: string): Parsed | null {
  const v = value.trim();
  const rgba = parseColor(v);
  if (rgba) return { kind: 'color', rgba };
  let m = LENGTH.exec(v);
  if (m) {
    const n = parseFloat(m[1]!);
    return { kind: 'length', px: m[2]!.toLowerCase() === 'rem' ? n * ROOT_PX : n };
  }
  m = TIME.exec(v);
  if (m) {
    const n = parseFloat(m[1]!);
    return { kind: 'time', ms: m[2]!.toLowerCase() === 's' ? n * 1000 : n };
  }
  if (BARE.test(v)) return { kind: 'number', n: parseFloat(v) };
  return null;
}

const EPSILON = 1e-6;

/** Whether two values are the same design value. */
export function sameValue(a: Parsed, b: Parsed): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'color': {
      const o = (b as typeof a).rgba;
      return (
        a.rgba.r === o.r && a.rgba.g === o.g && a.rgba.b === o.b && Math.abs(a.rgba.a - o.a) < 0.005
      );
    }
    case 'length':
      return Math.abs(a.px - (b as typeof a).px) < EPSILON;
    case 'time':
      return Math.abs(a.ms - (b as typeof a).ms) < EPSILON;
    case 'number':
      return Math.abs(a.n - (b as typeof a).n) < EPSILON;
  }
}

/** Distance between two values of one kind: sRGB Euclidean for colour, absolute difference else. */
export function valueDistance(a: Parsed, b: Parsed): number {
  if (a.kind !== b.kind) return Infinity;
  switch (a.kind) {
    case 'color': {
      const o = (b as typeof a).rgba;
      return Math.hypot(a.rgba.r - o.r, a.rgba.g - o.g, a.rgba.b - o.b, (a.rgba.a - o.a) * 255);
    }
    case 'length':
      return Math.abs(a.px - (b as typeof a).px);
    case 'time':
      return Math.abs(a.ms - (b as typeof a).ms);
    case 'number':
      return Math.abs(a.n - (b as typeof a).n);
  }
}

/** Whitespace- and case-insensitive text, for values compared as written (shadows, families). */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/["']/g, '')
    .replace(/\s*,\s*/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}
