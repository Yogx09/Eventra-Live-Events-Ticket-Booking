"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/* ──────────────────────────────────────────────────────────────────────────
   Venue Ticketing — a 3D seat map with every seat selectable.

   One building, three configurations: a football stadium, a wrestling arena
   (ring, ramp, stage, floor seating) and an ice rink. Orbit, zoom and pan
   the bowl, click a section to fly into it, pick seats, preview the view
   from any seat, auto-pick the best available block, hold seats on a timer
   and check out to generated tickets. Seats keep selling live while you
   browse.
   ────────────────────────────────────────────────────────────────────────── */

export type VenueMode = "stadium" | "arena" | "ice";

export type TicketOrder = {
  mode: VenueMode;
  event: string;
  seats: { section: string; row: string; seat: number; tier: string; price: number }[];
  subtotal: number;
  fees: number;
  total: number;
};

export type VenueEventDetails = {
  kicker?: string;
  title?: string;
  venue?: string;
  date?: string;
  time?: string;
  doors?: string;
};

export type VenueTicketingProps = {
  defaultMode?: VenueMode;
  currency?: string;
  maxTickets?: number;
  holdMinutes?: number;
  feeRate?: number;
  /** Simulate other buyers taking seats in real time. */
  liveSales?: boolean;
  /** Cap & synchronize open seats on the 3D map to match real event inventory. */
  availableSeatsCount?: number;
  /** Stable seed (e.g. event ID or code) for deterministic seat placement across stands. */
  eventSeed?: string;
  /** Optional real event metadata to display in the panel & tickets. */
  customEvent?: VenueEventDetails;
  /** Optional flat ticket price matching backend per-ticket pricing. */
  flatPrice?: number;
  /** Skip the built-in ticket modal when parent handles post-checkout UI. */
  skipBuiltInModal?: boolean;
  onCheckout?: (order: TicketOrder) => void;
  className?: string;
  style?: React.CSSProperties;
};

const PI = Math.PI;
const TIER_COLORS = ["#f5b544", "#a78bfa", "#60a5fa", "#2dd4bf", "#a3e635"];
const VENUE_NAME = "Meridian Dome";

const EVENTS: { [k: string]: { kicker: string; title: string; date: string; time: string; doors: string; label: string } } = {
  stadium: { label: "Stadium", kicker: "Football · Matchday 14", title: "Northside FC vs Harbor City", date: "Sat, Dec 6", time: "7:45 PM", doors: "Gates 6:15 PM" },
  arena: { label: "Arena", kicker: "Live arena · Center stage", title: "Night of Champions", date: "Fri, Dec 12", time: "8:00 PM", doors: "Doors 6:30 PM" },
  ice: { label: "Ice / Theatre", kicker: "Gala & showcase", title: "Winter Glide on Ice", date: "Sun, Dec 21", time: "6:30 PM", doors: "Doors 5:30 PM" },
};

const TIERS: { [k: string]: { name: string; price: number }[] } = {
  stadium: [
    { name: "Club", price: 245 },
    { name: "Lower Sideline", price: 165 },
    { name: "Lower Bowl", price: 110 },
    { name: "Upper Sideline", price: 72 },
    { name: "Upper Bowl", price: 48 },
  ],
  arena: [
    { name: "VIP Front", price: 349 },
    { name: "Floor", price: 189 },
    { name: "Lower Sideline", price: 119 },
    { name: "Lower Bowl", price: 85 },
    { name: "Upper Bowl", price: 49 },
  ],
  ice: [
    { name: "Center Stage", price: 165 },
    { name: "Lower Sideline", price: 115 },
    { name: "Lower End", price: 79 },
    { name: "Upper Center", price: 58 },
    { name: "Upper Bowl", price: 39 },
  ],
};

/* ── palettes ──────────────────────────────────────────────────────────── */

type Pal = { [k: string]: string };
const PAL_DARK: Pal = {
  bg0: "#06070b", bg1: "#12141c", ground: "#0b0d12", floorA: "#11131a", apron: "#17432a", grassA: "#1d6a39", grassB: "#227a43",
  pline: "rgba(255,255,255,0.8)", tread: "#272a34", riser: "#1b1d25", wall: "#15171d", fascia: "#0e0f14", led: "#7c6cff",
  ice: "#d9e6ef", iceR: "#e0525f", iceB: "#3d77d6", board: "#e8ecf1", glass: "rgba(190,220,245,0.14)", rail: "#8d96a6",
  carpet: "#181a22", ringFloor: "#0f1015", mat: "#e6e7ec", apronRing: "#15161c", ringAcc: "#7c6cff", post: "#c5c9d2", ropeA: "#f0f0f3", ropeB: "#e5484d",
  barricade: "#2a2d37", ramp: "#1f222a", rampTop: "#2c303b", stage: "#191b22", stageTop: "#272a34", screen: "#5b4bff", screenIn: "#14102f", truss: "#3a3e4b",
  goal: "#f4f4f6", net: "rgba(255,255,255,0.1)", sold: "#30333c", soldB: "#272a32", sel: "#ffffff", selB: "#d9d9e3", dim: "#3a3d48", dimB: "#30333c",
  label: "rgba(255,255,255,0.78)", labelBg: "rgba(10,11,16,0.72)",
};
const PAL_LIGHT: Pal = {
  bg0: "#e4e9f0", bg1: "#f8fafc", ground: "#dde2e9", floorA: "#d3d8e0", apron: "#5aa46d", grassA: "#4ea365", grassB: "#5ab070",
  pline: "rgba(255,255,255,0.95)", tread: "#e6e9ef", riser: "#c9ced8", wall: "#bcc3ce", fascia: "#2a2d37", led: "#6d5dfc",
  ice: "#f3f8fb", iceR: "#e0525f", iceB: "#3d77d6", board: "#ffffff", glass: "rgba(110,150,185,0.16)", rail: "#8d96a6",
  carpet: "#c7ccd5", ringFloor: "#b8bec9", mat: "#ffffff", apronRing: "#23252d", ringAcc: "#6d5dfc", post: "#98a0ad", ropeA: "#ffffff", ropeB: "#e5484d",
  barricade: "#8f96a3", ramp: "#9aa1ad", rampTop: "#b5bbc6", stage: "#3a3d48", stageTop: "#4b4f5b", screen: "#6d5dfc", screenIn: "#1e1856", truss: "#7d8390",
  goal: "#ffffff", net: "rgba(255,255,255,0.35)", sold: "#c3c8d1", soldB: "#b2b8c3", sel: "#111318", selB: "#2a2d36", dim: "#cfd3db", dimB: "#c1c6cf",
  label: "rgba(17,19,24,0.8)", labelBg: "rgba(255,255,255,0.82)",
};

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixHex(h: string, to: string, k: number) {
  const a = hexToRgb(h), b = hexToRgb(to);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function makeColorFn(pal: Pal) {
  const cache: { [k: string]: string } = {};
  return (tok: string) => {
    const hit = cache[tok];
    if (hit) return hit;
    const i = tok.indexOf(":");
    const base = pal[i < 0 ? tok : tok.slice(0, i)] || "#ff00ff";
    let out = base;
    if (i >= 0 && base[0] === "#") {
      const sh = parseFloat(tok.slice(i + 1));
      out = sh < 1 ? mixHex(base, "#000000", 1 - sh) : mixHex(base, "#ffffff", sh - 1);
    }
    cache[tok] = out;
    return out;
  };
}

/* ── rng ───────────────────────────────────────────────────────────────── */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ── rounded-rect bowl geometry ────────────────────────────────────────── */

function rrLens(A: number, B: number, r: number, d: number) {
  const a = A - r, b = B - r, q = ((r + d) * PI) / 2;
  return [b, q, 2 * a, q, 2 * b, q, 2 * a, q, b];
}
function rrAt(A: number, B: number, r: number, d: number, s: number) {
  const a = A - r, b = B - r, R = r + d, q = (R * PI) / 2;
  const L = 4 * a + 4 * b + 4 * q;
  s = ((s % L) + L) % L;
  if (s < b) return [A + d, s, 1, 0];
  s -= b;
  if (s < q) {
    const t = s / R;
    return [a + R * Math.cos(t), b + R * Math.sin(t), Math.cos(t), Math.sin(t)];
  }
  s -= q;
  if (s < 2 * a) return [a - s, B + d, 0, 1];
  s -= 2 * a;
  if (s < q) {
    const t = PI / 2 + s / R;
    return [-a + R * Math.cos(t), b + R * Math.sin(t), Math.cos(t), Math.sin(t)];
  }
  s -= q;
  if (s < 2 * b) return [-(A + d), b - s, -1, 0];
  s -= 2 * b;
  if (s < q) {
    const t = PI + s / R;
    return [-a + R * Math.cos(t), -b + R * Math.sin(t), Math.cos(t), Math.sin(t)];
  }
  s -= q;
  if (s < 2 * a) return [-a + s, -(B + d), 0, -1];
  s -= 2 * a;
  if (s < q) {
    const t = 1.5 * PI + s / R;
    return [a + R * Math.cos(t), -b + R * Math.sin(t), Math.cos(t), Math.sin(t)];
  }
  s -= q;
  return [A + d, -b + s, 1, 0];
}
function mapArc(from: number[], to: number[], x: number) {
  let Lf = 0, Lt = 0;
  for (let i = 0; i < 9; i++) {
    Lf += from[i];
    Lt += to[i];
  }
  const k = Math.floor(x / Lf);
  let rem = x - k * Lf;
  let acc = k * Lt;
  for (let i = 0; i < 9; i++) {
    if (rem <= from[i] || i === 8) return acc + (from[i] ? rem / from[i] : 0) * to[i];
    rem -= from[i];
    acc += to[i];
  }
  return acc;
}

/* ── scene graph (flat typed arrays) ───────────────────────────────────── */

type Geo = {
  v: Float32Array;
  nv: number;
  ps: Int32Array;
  pn: Uint8Array;
  tok: string[];
  kind: Uint8Array;
  seat: Int32Array;
  layer: Uint8Array;
  grp: Int32Array;
  wid: Float32Array;
  np: number;
};

function geoBuilder(): GB {
  const v = [] as number[], ps = [] as number[], pn = [] as number[], tok = [] as string[], kind = [] as number[], seat = [] as number[], layer = [] as number[], grp = [] as number[], wid = [] as number[];
  const add = (pts: number[], t: string, k = 0, lay = 1, s = -1, w = 0) => {
    const id = ps.length;
    ps.push(v.length / 3);
    pn.push(pts.length / 3);
    for (let i = 0; i < pts.length; i++) v.push(pts[i]);
    tok.push(t);
    kind.push(k);
    layer.push(lay);
    seat.push(s);
    grp.push(id);
    wid.push(w);
    return id;
  };
  const group = (from: number, to: number, key: number) => {
    for (let i = from; i < to; i++) grp[i] = key;
  };
  const count = () => ps.length;
  const done = (): Geo => ({
    v: new Float32Array(v), nv: v.length / 3, ps: new Int32Array(ps), pn: new Uint8Array(pn), tok, kind: new Uint8Array(kind),
    seat: new Int32Array(seat), layer: new Uint8Array(layer), grp: new Int32Array(grp), wid: new Float32Array(wid), np: ps.length,
  });
  return { add, group, count, done };
}
type GB = {
  add: (pts: number[], t: string, k?: number, lay?: number, s?: number, w?: number) => number;
  group: (from: number, to: number, key: number) => void;
  count: () => number;
  done: () => Geo;
};

const vface = (x1: number, y1: number, x2: number, y2: number, z0: number, z1: number) => [x1, y1, z0, x2, y2, z0, x2, y2, z1, x1, y1, z1];
const rect = (x0: number, y0: number, x1: number, y1: number, z: number) => [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z];
const circ = (cx: number, cy: number, R: number, z: number, n = 40, a0 = 0, a1 = 2 * PI) => {
  const o = [] as number[];
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n;
    o.push(cx + Math.cos(t) * R, cy + Math.sin(t) * R, z);
  }
  return o;
};
const shadeOf = (nx: number, ny: number) => Math.max(0.55, Math.min(1, 0.78 - ny * 0.18 - nx * 0.08)).toFixed(2);

/* ── venue model ───────────────────────────────────────────────────────── */

type SeatT = { x: number; y: number; z: number; ox: number; oy: number; sec: number; row: string; ri: number; num: number; tier: number; price: number; front: boolean };
type SectionT = { id: string; tier: number; lx: number; ly: number; lz: number; ox: number; oy: number; start: number; end: number; rows: number[][]; q: number; ideal: number };
type Venue = {
  mode: VenueMode;
  geo: Geo;
  seats: SeatT[];
  sections: SectionT[];
  sold: Uint8Array;
  sel: Uint8Array;
  R: number;
  look: number[];
  yaw: number;
  pitch: number;
  T: number[];
  availSyncKey?: string;
};

type BowlTier = { d0: number; rows: number; rd: number; rise: number; z0: number; n: number; prefix: number; pitch: number; upper: boolean; frontZ: number };

function addSeat(G: GB, seats: SeatT[], s: SeatT) {
  const i = seats.length;
  seats.push(s);
  const ix = -s.ox, iy = -s.oy, tx = -iy, ty = ix;
  const w = 0.34, dpt = 0.27, zc = s.z + 0.42, zt = s.z + 0.98;
  const bx = s.x - ix * dpt, by = s.y - iy * dpt;
  const back = G.add([bx - tx * w, by - ty * w, zc, bx + tx * w, by + ty * w, zc, bx + tx * w - ix * 0.09, by + ty * w - iy * 0.09, zt, bx - tx * w - ix * 0.09, by - ty * w - iy * 0.09, zt], "", 2, 1, i);
  const cush = G.add([s.x - tx * w + ix * dpt, s.y - ty * w + iy * dpt, zc, s.x + tx * w + ix * dpt, s.y + ty * w + iy * dpt, zc, bx + tx * w, by + ty * w, zc, bx - tx * w, by - ty * w, zc], "", 1, 1, i);
  return [back, cush];
}

function buildBowl(G: GB, seats: SeatT[], sections: SectionT[], A: number, B: number, r: number, T: BowlTier, tierOf: (x: number, y: number, upper: boolean) => number, skip: (x: number, y: number) => boolean, prices: { price: number }[]) {
  const L0 = 4 * (A - r) + 4 * (B - r) + 2 * PI * r;
  const base = rrLens(A, B, r, 0);
  const sOf = (u: number, d: number) => mapArc(base, rrLens(A, B, r, d), u);
  const uOf = (s: number, d: number) => mapArc(rrLens(A, B, r, d), base, s);
  const pt = (u: number, d: number) => rrAt(A, B, r, d, sOf(u, d));
  const h = L0 / (2 * T.n);
  for (let i = 0; i < T.n; i++) {
    const c = (i * L0) / T.n;
    const mid = rrAt(A, B, r, 0, c);
    if (skip(mid[0], mid[1])) continue;
    const tier = tierOf(mid[0], mid[1], T.upper);
    const secIdx = sections.length;
    const S: SectionT = { id: String(T.prefix + i + 1), tier, lx: 0, ly: 0, lz: 0, ox: mid[2], oy: mid[3], start: seats.length, end: 0, rows: [], q: 0, ideal: T.upper ? 1 : 3 };
    const ang = Math.abs(Math.atan2(mid[0], Math.abs(mid[1]))) / (PI / 2);
    S.q = tier * 10 + ang * 4;
    for (let k = 0; k < T.rows; k++) {
      const d = T.d0 + k * T.rd;
      const z = T.z0 + k * T.rise;
      const s0 = sOf(c - h, d), s1 = sOf(c + h, d);
      const usable = s1 - s0 - 1.3;
      const cnt = Math.max(0, Math.floor(usable / T.pitch) + 1);
      const first = (s0 + s1) / 2 - ((cnt - 1) * T.pitch) / 2;
      const rowSeats = [] as { s: SeatT; u: number }[];
      const rowL = String.fromCharCode(65 + k);
      for (let j = 0; j < cnt; j++) {
        const s = first + j * T.pitch;
        const p = rrAt(A, B, r, d, s);
        rowSeats.push({ s: { x: p[0], y: p[1], z, ox: p[2], oy: p[3], sec: secIdx, row: rowL, ri: k, num: j + 1, tier, price: Math.round(prices[tier].price * (k < 2 && !T.upper ? 1.12 : 1)), front: k < 2 && !T.upper }, u: uOf(s, d) });
      }
      const rowStart = seats.length;
      const nCh = Math.max(1, Math.ceil((s1 - s0) / 3.4));
      let si = 0;
      for (let q = 0; q < nCh; q++) {
        const ua = c - h + (q * 2 * h) / nCh - 0.04, ub = c - h + ((q + 1) * 2 * h) / nCh + 0.04;
        const g0 = G.count();
        const i0 = pt(ua, d - T.rd / 2), i1 = pt(ub, d - T.rd / 2), o0 = pt(ua, d + T.rd / 2), o1 = pt(ub, d + T.rd / 2);
        const nx = (i0[2] + i1[2]) / 2, ny = (i0[3] + i1[3]) / 2;
        if (k === T.rows - 1) G.add(vface(o0[0], o0[1], o1[0], o1[1], z, z + 1.4), "wall:" + shadeOf(-nx, -ny));
        const zb = k === 0 ? T.frontZ : z - T.rise;
        G.add(vface(i0[0], i0[1], i1[0], i1[1], zb, z), (k === 0 ? (T.upper ? "fascia" : "wall") : "riser") + ":" + shadeOf(-nx, -ny));
        const tr = G.add([i0[0], i0[1], z, i1[0], i1[1], z, o1[0], o1[1], z, o0[0], o0[1], z], "tread:" + (k % 2 ? "0.94" : "1"));
        if (k === 0 && T.upper) G.add([i0[0] - nx * 0.02, i0[1] - ny * 0.02, z - 0.9, i1[0] - nx * 0.02, i1[1] - ny * 0.02, z - 0.9], "led", 3, 1, -1, 0.35);
        while (si < rowSeats.length && rowSeats[si].u < ub - 0.04) {
          addSeat(G, seats, rowSeats[si].s);
          si++;
        }
        G.group(g0, G.count(), tr);
      }
      while (si < rowSeats.length) addSeat(G, seats, rowSeats[si++].s);
      S.rows.push([rowStart, seats.length]);
    }
    S.end = seats.length;
    const lp = pt(c, T.d0 + (T.rows * T.rd) / 2);
    S.lx = lp[0];
    S.ly = lp[1];
    S.lz = T.z0 + (T.rows * T.rise) / 2 + 1;
    if (S.end > S.start) sections.push(S);
  }
}

function buildVenue(mode: VenueMode): Venue {
  const G = geoBuilder();
  const seats = [] as SeatT[];
  const sections = [] as SectionT[];
  const prices = TIERS[mode];
  let R = 80, look = [0, 0, 0], yaw = 0.42, pitch = 0.74, T0 = [0, 0, 0];

  const rrPoly = (A: number, B: number, r: number, d: number, z: number, n = 96) => {
    const L = 4 * (A - r) + 4 * (B - r) + 2 * PI * (r + d);
    const o = [] as number[];
    for (let i = 0; i < n; i++) {
      const p = rrAt(A, B, r, d, (i * L) / n);
      o.push(p[0], p[1], z);
    }
    return o;
  };
  const line = (pts: number[], tok: string, w: number, lay = 0) => G.add(pts, tok, 3, lay, -1, w);

  if (mode === "stadium") {
    const A = 55, B = 37, r = 12;
    G.add(rrPoly(A, B, r, 34, 0), "ground", 0, 0);
    G.add(rrPoly(A, B, r, 1.7, 0), "apron", 0, 0);
    G.add(rect(-53.5, -35, 53.5, 35, 0), "grassA", 0, 0);
    for (let i = 0; i < 18; i++) if (i % 2) G.add(rect(-52.5 + (i * 105) / 18, -34, -52.5 + ((i + 1) * 105) / 18, 34, 0), "grassB", 0, 0);
    const W = 0.12;
    line([-52.5, -34, 0, 52.5, -34, 0, 52.5, 34, 0, -52.5, 34, 0, -52.5, -34, 0], "pline", W);
    line([0, -34, 0, 0, 34, 0], "pline", W);
    line(circ(0, 0, 9.15, 0, 48), "pline", W);
    for (const sx of [-1, 1]) {
      const gx = 52.5 * sx;
      line([gx, -20.16, 0, gx - 16.5 * sx, -20.16, 0, gx - 16.5 * sx, 20.16, 0, gx, 20.16, 0], "pline", W);
      line([gx, -9.16, 0, gx - 5.5 * sx, -9.16, 0, gx - 5.5 * sx, 9.16, 0, gx, 9.16, 0], "pline", W);
      const px = gx - 11 * sx;
      const a = Math.acos(5.5 / 9.15);
      line(sx > 0 ? circ(px, 0, 9.15, 0, 16, PI - a, PI + a) : circ(px, 0, 9.15, 0, 16, -a, a), "pline", W);
      G.add(circ(px, 0, 0.25, 0, 10), "pline", 0, 0);
      const g0 = G.count();
      const gb = gx + 1.8 * sx;
      const net = G.add([gx, -3.66, 2.44, gx, 3.66, 2.44, gb, 3.66, 2.0, gb, -3.66, 2.0], "net");
      G.add(vface(gb, -3.66, gb, 3.66, 0, 2.0), "net");
      line([gx, -3.66, 0, gx, -3.66, 2.44, gx, 3.66, 2.44, gx, 3.66, 0], "goal", 0.14, 1);
      G.group(g0, G.count(), net);
    }
    G.add(circ(0, 0, 0.25, 0, 10), "pline", 0, 0);
    const lower: BowlTier = { d0: 1.8, rows: 12, rd: 0.85, rise: 0.42, z0: 0.9, n: 28, prefix: 100, pitch: 1.05, upper: false, frontZ: 0 };
    const upper: BowlTier = { d0: 1.8 + 12 * 0.85 + 2.4, rows: 10, rd: 0.9, rise: 0.64, z0: 0.9 + 12 * 0.42 + 3.4, n: 28, prefix: 200, pitch: 1.05, upper: true, frontZ: 0.9 + 12 * 0.42 + 1.2 };
    const tierOf = (x: number, y: number, up: boolean) => {
      const long = Math.abs(y) >= B - 0.5;
      if (up) return long ? 3 : 4;
      return long && Math.abs(x) < 16 ? 0 : long ? 1 : 2;
    };
    buildBowl(G, seats, sections, A, B, r, lower, tierOf, () => false, prices);
    buildBowl(G, seats, sections, A, B, r, upper, tierOf, () => false, prices);
    R = 80;
  } else if (mode === "ice") {
    const A = 30, B = 15, r = 8.5;
    G.add(rrPoly(A, B, r, 30, 0), "ground", 0, 0);
    G.add(rrPoly(A, B, r, 1.7, 0), "floorA", 0, 0);
    G.add(rrPoly(A, B, r, 0, 0), "ice", 0, 0);
    G.add(rect(-0.16, -15, 0.16, 15, 0), "iceR", 0, 0);
    for (const sx of [-1, 1]) {
      G.add(rect(sx * 7.6 - 0.16, -15, sx * 7.6 + 0.16, 15, 0), "iceB", 0, 0);
      line([sx * 26.6, -13.2, 0, sx * 26.6, 13.2, 0], "iceR", 0.06);
      G.add(circ(sx * 26.6, 0, 1.83, 0, 16, sx > 0 ? PI / 2 : -PI / 2, sx > 0 ? 1.5 * PI : PI / 2), "iceB:1.5", 0, 0);
      for (const sy of [-1, 1]) {
        line(circ(sx * 20.1, sy * 6.7, 4.57, 0, 40), "iceR", 0.06);
        G.add(circ(sx * 20.1, sy * 6.7, 0.3, 0, 10), "iceR", 0, 0);
      }
    }
    line(circ(0, 0, 4.57, 0, 44), "iceB", 0.07);
    const L = 4 * (A - r) + 4 * (B - r) + 2 * PI * r;
    const N = 72;
    for (let i = 0; i < N; i++) {
      const p = rrAt(A, B, r, 0, (i * L) / N), q = rrAt(A, B, r, 0, ((i + 1) * L) / N);
      const g0 = G.count();
      const k = G.add(vface(p[0], p[1], q[0], q[1], 0, 1.1), "board:" + shadeOf(-p[2], -p[3]));
      line([p[0], p[1], 1.12, q[0], q[1], 1.12], "rail", 0.12, 1);
      G.add(vface(p[0], p[1], q[0], q[1], 1.12, 2.3), "glass");
      G.group(g0, G.count(), k);
    }
    for (const sx of [-1, 1]) {
      const gx = sx * 26.6, gb = gx + sx * 1.1;
      const g0 = G.count();
      const n = G.add([gx, -0.92, 1.22, gx, 0.92, 1.22, gb, 0.92, 0.6, gb, -0.92, 0.6], "net");
      line([gx, -0.92, 0, gx, -0.92, 1.22, gx, 0.92, 1.22, gx, 0.92, 0], "iceR", 0.1, 1);
      G.group(g0, G.count(), n);
    }
    const lower: BowlTier = { d0: 1.8, rows: 13, rd: 0.85, rise: 0.48, z0: 1.5, n: 24, prefix: 100, pitch: 1.0, upper: false, frontZ: 0 };
    const upper: BowlTier = { d0: 1.8 + 13 * 0.85 + 2.3, rows: 10, rd: 0.9, rise: 0.62, z0: 1.5 + 13 * 0.48 + 3.2, n: 24, prefix: 200, pitch: 1.0, upper: true, frontZ: 1.5 + 13 * 0.48 + 1.1 };
    const tierOf = (x: number, y: number, up: boolean) => {
      const long = Math.abs(y) >= B - 0.5;
      if (up) return long && Math.abs(x) < 14 ? 3 : 4;
      return long && Math.abs(x) < 12 ? 0 : long ? 1 : 2;
    };
    buildBowl(G, seats, sections, A, B, r, lower, tierOf, () => false, prices);
    buildBowl(G, seats, sections, A, B, r, upper, tierOf, () => false, prices);
    R = 55;
    yaw = 0.38;
  } else {
    const A = 17, B = 13, r = 6;
    G.add(rrPoly(A, B, r, 30, 0), "ground", 0, 0);
    G.add(rrPoly(A, B, r, 1.5, 0), "floorA", 0, 0);
    G.add(rect(-12.6, -12.6, 12.6, 12.6, 0), "carpet", 0, 0);
    G.add(rect(-4.8, -4.8, 4.8, 4.8, 0), "ringFloor", 0, 0);
    const bz = 1.0, bh = 4.8;
    for (const [x1, y1, x2, y2] of [
      [-bh, bh, bh, bh],
      [bh, bh, bh, -bh],
      [bh, -bh, -bh, -bh],
      [-bh, -bh, -bh, -1.7],
      [-bh, 1.7, -bh, bh],
    ]) {
      const nx = Math.sign(x1 + x2), ny = Math.sign(y1 + y2);
      G.add(vface(x1, y1, x2, y2, 0, bz), "barricade:" + shadeOf(nx, ny));
    }
    const rs = 3.35, rz = 1.15;
    const g0 = G.count();
    for (const [x1, y1, x2, y2, nx, ny] of [
      [-rs, rs, rs, rs, 0, 1],
      [rs, rs, rs, -rs, 1, 0],
      [rs, -rs, -rs, -rs, 0, -1],
      [-rs, -rs, -rs, rs, -1, 0],
    ]) {
      const k = G.add(vface(x1, y1, x2, y2, 0, rz), "apronRing:" + shadeOf(nx, ny));
      line([x1, y1, rz * 0.72, x2, y2, rz * 0.72], "ringAcc", 0.09, 1);
      G.group(G.count() - 1, G.count(), k);
    }
    const mat = G.add(rect(-rs, -rs, rs, rs, rz), "mat");
    line([-2.7, -2.7, rz, 2.7, -2.7, rz, 2.7, 2.7, rz, -2.7, 2.7, rz, -2.7, -2.7, rz], "ringAcc", 0.08, 1);
    G.group(g0 + 8, G.count(), mat);
    const pp = 3.05;
    const posts = [
      [pp, pp],
      [-pp, pp],
      [-pp, -pp],
      [pp, -pp],
    ];
    for (let i = 0; i < 4; i++) {
      const [x, y] = posts[i];
      const [x2, y2] = posts[(i + 1) % 4];
      const gg = G.count();
      const k = line([x, y, rz, x, y, rz + 1.45], "post", 0.2, 1);
      [0.45, 0.85, 1.25].forEach((hh, j) => line([x, y, rz + hh, x2, y2, rz + hh], j === 1 ? "ropeB" : "ropeA", 0.06, 1));
      G.group(gg, G.count(), k);
    }
    const rg = G.count();
    const rampTop = G.add(rect(-17, -1.5, -4.9, 1.5, 0.95), "rampTop");
    G.add(vface(-17, 1.5, -4.9, 1.5, 0, 0.95), "ramp:0.7");
    G.add(vface(-4.9, -1.5, -17, -1.5, 0, 0.95), "ramp:0.85");
    line([-17, 1.5, 0.97, -4.9, 1.5, 0.97], "ringAcc", 0.08, 1);
    line([-17, -1.5, 0.97, -4.9, -1.5, 0.97], "ringAcc", 0.08, 1);
    G.group(rg, G.count(), rampTop);
    const sg = G.count();
    const stTop = G.add(rect(-21.5, -7.5, -17, 7.5, 1.6), "stageTop");
    G.add(vface(-17, 7.5, -17, -7.5, 0, 1.6), "stage:0.9");
    G.add(vface(-21.5, 7.5, -17, 7.5, 0, 1.6), "stage:0.7");
    G.add(vface(-17, -7.5, -21.5, -7.5, 0, 1.6), "stage:0.8");
    G.group(sg, G.count(), stTop);
    const scg = G.count();
    const scr = G.add(vface(-21.2, 7.2, -21.2, -7.2, 1.6, 10.4), "screenIn");
    G.add(vface(-21.1, 6.6, -21.1, -6.6, 2.2, 9.8), "screen");
    G.add(vface(-21.05, 5.2, -21.05, -5.2, 3.4, 8.6), "screen:1.25");
    for (const yy of [-7.6, 7.6]) line([-21.2, yy, 1.6, -21.2, yy, 10.6], "ringAcc", 0.25, 1);
    G.group(scg, G.count(), scr);
    const tg = G.count();
    const tk = line([-5, -5, 12, 5, -5, 12, 5, 5, 12, -5, 5, 12, -5, -5, 12], "truss", 0.35, 1);
    G.group(tg, G.count(), tk);

    const floorSecs: { id: string; side: number; half: number }[] = [
      { id: "F1", side: 0, half: 0 },
      { id: "F2", side: 1, half: 0 },
      { id: "F3", side: 2, half: 0 },
      { id: "F4", side: 3, half: 1 },
      { id: "F5", side: 3, half: -1 },
    ];
    for (const F of floorSecs) {
      const secIdx = sections.length;
      const ox = [0, 1, 0, -1][F.side], oy = [1, 0, -1, 0][F.side];
      const S: SectionT = { id: F.id, tier: 0, lx: ox * 8.5, ly: oy * 8.5 + F.half * 7, lz: 1.6, ox, oy, start: seats.length, end: 0, rows: [], q: 0, ideal: 0 };
      S.q = F.side === 3 ? 6 : 0;
      for (let k = 0; k < 8; k++) {
        const hh = 5.3 + k * 0.92;
        const rowStart = seats.length;
        let num = 1;
        for (let t = -(hh - 1.1); t <= hh - 1.1 + 1e-6; t += 0.74) {
          if (F.side === 3 && (F.half > 0 ? t < 2.0 : t > -2.0)) continue;
          const tt = F.side === 0 || F.side === 3 ? t : -t;
          const x = F.side === 0 || F.side === 2 ? tt : ox * hh;
          const y = F.side === 0 || F.side === 2 ? oy * hh : tt;
          const tier = k < 3 ? 0 : 1;
          const [b, c] = addSeat(G, seats, { x, y, z: 0, ox, oy, sec: secIdx, row: String.fromCharCode(65 + k), ri: k, num: num++, tier, price: prices[tier].price, front: k === 0 });
          G.group(b, c + 1, c);
        }
        S.rows.push([rowStart, seats.length]);
      }
      S.end = seats.length;
      sections.push(S);
    }

    const lower: BowlTier = { d0: 1.5, rows: 14, rd: 0.85, rise: 0.5, z0: 1.2, n: 20, prefix: 100, pitch: 1.0, upper: false, frontZ: 0 };
    const upper: BowlTier = { d0: 1.5 + 14 * 0.85 + 2.2, rows: 9, rd: 0.9, rise: 0.66, z0: 1.2 + 14 * 0.5 + 3.2, n: 20, prefix: 200, pitch: 1.0, upper: true, frontZ: 1.2 + 14 * 0.5 + 1.1 };
    const tierOf = (_x: number, y: number, up: boolean) => (up ? 4 : Math.abs(y) >= B - 0.5 ? 2 : 3);
    const skip = (x: number, y: number) => x < -(A - 1) && Math.abs(y) < B - r + 0.5;
    buildBowl(G, seats, sections, A, B, r, lower, tierOf, skip, prices);
    buildBowl(G, seats, sections, A, B, r, upper, tierOf, skip, prices);
    R = 50;
    look = [0, 0, 1.4];
    yaw = 0.55;
    pitch = 0.7;
    T0 = [2, 0, 0];
  }

  const geo = G.done();
  const sold = new Uint8Array(seats.length);
  const rand = rng(hashStr(mode + "-sold"));
  for (const S of sections) {
    for (const [a, b] of S.rows) {
      let i = a;
      const p = 0.3 + (S.tier <= 1 ? 0.14 : 0) + rand() * 0.12;
      while (i < b) {
        if (rand() < p) {
          const len = 1 + Math.floor(rand() * 6);
          for (let j = 0; j < len && i < b; j++) sold[i++] = 1;
        } else i += 1 + Math.floor(rand() * 3);
      }
    }
  }
  return { mode, geo, seats, sections, sold, sel: new Uint8Array(seats.length), R, look, yaw, pitch, T: T0 };
}

/**
 * Synchronize open seats on the 3D venue mesh with the authoritative backend inventory count,
 * distributing open seats deterministically in small selectable clusters across all tiers/sections.
 */
function syncVenueAvailability(v: Venue, targetCount: number, seedKey: string) {
  const totalSeats = v.seats.length;
  const target = Math.max(0, Math.min(totalSeats, Math.floor(targetCount)));
  v.sold.fill(1);
  if (target === 0) return;
  if (target >= totalSeats) {
    v.sold.fill(0);
    return;
  }

  const tierCount = 5;
  const tierCap = [0, 0, 0, 0, 0];
  for (let i = 0; i < totalSeats; i++) tierCap[v.seats[i].tier]++;

  const tierRuns: [number, number][][] = [[], [], [], [], []];
  for (const S of v.sections) {
    for (const [a, b] of S.rows) {
      let runStart = a;
      for (let i = a + 1; i <= b; i++) {
        if (i === b || v.seats[i].tier !== v.seats[runStart].tier) {
          tierRuns[v.seats[runStart].tier].push([runStart, i]);
          runStart = i;
        }
      }
    }
  }

  const weights = [0.1, 0.16, 0.24, 0.25, 0.25];
  let activeWeight = 0;
  for (let t = 0; t < tierCount; t++) {
    if (tierCap[t] > 0) activeWeight += weights[t];
  }

  const tierTarget = [0, 0, 0, 0, 0];
  let allocated = 0;
  for (let t = 0; t < tierCount; t++) {
    if (tierCap[t] <= 0 || activeWeight <= 0) continue;
    const exact = (target * weights[t]) / activeWeight;
    const floored = Math.min(tierCap[t], Math.floor(exact));
    tierTarget[t] = floored;
    allocated += floored;
  }

  let rem = target - allocated;
  const order = [0, 1, 2, 3, 4].sort((a, b) => {
    const fa = tierCap[a] > 0 ? (target * weights[a]) / activeWeight - tierTarget[a] : -1;
    const fb = tierCap[b] > 0 ? (target * weights[b]) / activeWeight - tierTarget[b] : -1;
    return fb - fa;
  });
  let guard = 0;
  while (rem > 0 && guard < target + tierCount) {
    let progressed = false;
    for (const t of order) {
      if (rem <= 0) break;
      if (tierTarget[t] < tierCap[t]) {
        tierTarget[t]++;
        rem--;
        progressed = true;
      }
    }
    if (!progressed) break;
    guard++;
  }

  const rand = rng(hashStr(`${v.mode}-${seedKey}`));
  for (let t = 0; t < tierCount; t++) {
    let need = tierTarget[t];
    if (need <= 0) continue;
    const runs = tierRuns[t].slice();
    for (let i = runs.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = runs[i];
      runs[i] = runs[j];
      runs[j] = tmp;
    }

    for (let rIdx = 0; rIdx < runs.length && need > 0; rIdx++) {
      const [a, b] = runs[rIdx];
      const len = b - a;
      const clusterMax = target >= 16 ? 4 : target >= 6 ? 2 : 1;
      const cluster = Math.min(need, len, 1 + Math.floor(rand() * clusterMax));
      const start = a + Math.floor(rand() * Math.max(1, len - cluster + 1));
      for (let s = start; s < start + cluster && need > 0; s++) {
        if (v.sold[s] === 1) {
          v.sold[s] = 0;
          need--;
        }
      }
    }

    for (let rIdx = 0; rIdx < runs.length && need > 0; rIdx++) {
      const [a, b] = runs[rIdx];
      for (let s = a; s < b && need > 0; s++) {
        if (v.sold[s] === 1) {
          v.sold[s] = 0;
          need--;
        }
      }
    }
  }
}

/* ── camera + renderer ─────────────────────────────────────────────────── */

type Cam = { C: number[]; r: number[]; u: number[]; f: number[]; F: number; cx: number; cy: number };
function lookCam(C: number[], T: number[], F: number, W: number, H: number): Cam {
  let f = [T[0] - C[0], T[1] - C[1], T[2] - C[2]];
  const fl = Math.hypot(f[0], f[1], f[2]) || 1;
  f = [f[0] / fl, f[1] / fl, f[2] / fl];
  let r = [f[1], -f[0], 0];
  const rl = Math.hypot(r[0], r[1]);
  r = rl < 1e-6 ? [1, 0, 0] : [r[0] / rl, r[1] / rl, 0];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { C, r, u, f, F, cx: W / 2, cy: H / 2 };
}
type CamState = { T: number[]; yaw: number; pitch: number; D: number };
function orbitCam(s: CamState, F: number, W: number, H: number) {
  const cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
  const C = [s.T[0] + s.D * cp * Math.sin(s.yaw), s.T[1] - s.D * cp * Math.cos(s.yaw), s.T[2] + s.D * sp];
  return lookCam(C, s.T, F, W, H);
}

type Buf = { cx: Float32Array; cy: Float32Array; cz: Float32Array; sx: Float32Array; sy: Float32Array; dep: Float32Array; key: Float32Array; ord: Int32Array; cnt: Int32Array };
function makeBuf(g: Geo): Buf {
  return {
    cx: new Float32Array(g.nv), cy: new Float32Array(g.nv), cz: new Float32Array(g.nv), sx: new Float32Array(g.nv), sy: new Float32Array(g.nv),
    dep: new Float32Array(g.np), key: new Float32Array(g.np), ord: new Int32Array(g.np), cnt: new Int32Array(4097),
  };
}
type Hit = { x: Float32Array; y: Float32Array; s: Float32Array };
type SeatPaint = { c: string[]; b: string[]; hi: string[]; hib: string[] };
type RenderOpts = {
  col: (t: string) => string;
  pal: Pal;
  paint: SeatPaint;
  hoverSeat: number;
  hoverSec: number;
  mask: number;
  hit: Hit | null;
  skip: number;
  near: number;
};

function renderScene(ctx: CanvasRenderingContext2D, W: number, H: number, cam: Cam, V: Venue, buf: Buf, o: RenderOpts) {
  const g = V.geo;
  const { C, r, u, f, F, cx, cy } = cam;
  const vv = g.v;
  for (let i = 0; i < g.nv; i++) {
    const dx = vv[i * 3] - C[0], dy = vv[i * 3 + 1] - C[1], dz = vv[i * 3 + 2] - C[2];
    const x = dx * r[0] + dy * r[1] + dz * r[2];
    const y = dx * u[0] + dy * u[1] + dz * u[2];
    const z = dx * f[0] + dy * f[1] + dz * f[2];
    buf.cx[i] = x;
    buf.cy[i] = y;
    buf.cz[i] = z;
    if (z > o.near) {
      buf.sx[i] = cx + (x * F) / z;
      buf.sy[i] = cy - (y * F) / z;
    }
  }
  for (let p = 0; p < g.np; p++) {
    const s = g.ps[p], n = g.pn[p];
    let z = 0;
    for (let k = 0; k < n; k++) z += buf.cz[s + k];
    buf.dep[p] = z / n;
  }
  if (o.hit) o.hit.s.fill(0);

  const sel = V.sel, sold = V.sold, seats = V.seats;
  const seatFill = (si: number, back: boolean) => {
    if (sel[si]) return back ? o.pal.selB : o.pal.sel;
    if (sold[si]) return back ? o.pal.soldB : o.pal.sold;
    const t = seats[si].tier;
    if (o.mask && !(o.mask & (1 << t))) return back ? o.pal.dimB : o.pal.dim;
    if (si === o.hoverSeat || seats[si].sec === o.hoverSec) return back ? o.paint.hib[t] : o.paint.hi[t];
    return back ? o.paint.b[t] : o.paint.c[t];
  };

  const path = (p: number) => {
    const s = g.ps[p], n = g.pn[p];
    let behind = 0, offL = 0, offR = 0, offT = 0, offB = 0;
    for (let k = 0; k < n; k++) {
      if (buf.cz[s + k] <= o.near) behind++;
      else {
        const x = buf.sx[s + k], y = buf.sy[s + k];
        if (x < -40) offL++;
        if (x > W + 40) offR++;
        if (y < -40) offT++;
        if (y > H + 40) offB++;
      }
    }
    if (behind === n) return false;
    if (!behind && (offL === n || offR === n || offT === n || offB === n)) return false;
    ctx.beginPath();
    if (!behind) {
      ctx.moveTo(buf.sx[s], buf.sy[s]);
      for (let k = 1; k < n; k++) ctx.lineTo(buf.sx[s + k], buf.sy[s + k]);
    } else {
      let first = true;
      const emit = (x: number, y: number, z: number) => {
        const X = cx + (x * F) / z, Y = cy - (y * F) / z;
        if (first) {
          ctx.moveTo(X, Y);
          first = false;
        } else ctx.lineTo(X, Y);
      };
      for (let k = 0; k < n; k++) {
        const a = s + k, b = s + ((k + 1) % n);
        const za = buf.cz[a], zb = buf.cz[b];
        if (za > o.near) emit(buf.cx[a], buf.cy[a], za);
        if (za > o.near !== zb > o.near) {
          const t = (o.near - za) / (zb - za);
          emit(buf.cx[a] + (buf.cx[b] - buf.cx[a]) * t, buf.cy[a] + (buf.cy[b] - buf.cy[a]) * t, o.near + 1e-3);
        }
      }
      if (first) return false;
    }
    return true;
  };

  const drawOne = (p: number) => {
    const k = g.kind[p];
    if (k === 1 || k === 2) {
      const si = g.seat[p];
      if (si === o.skip) return;
      const z = buf.dep[p];
      if (z < o.near + 0.4) return;
      const size = (0.72 * F) / z;
      if (k === 2 && size < 3.4) return;
      const s = g.ps[p];
      if (k === 1 && size < 3.4) {
        const x = (buf.sx[s] + buf.sx[s + 1] + buf.sx[s + 2] + buf.sx[s + 3]) / 4;
        const y = (buf.sy[s] + buf.sy[s + 1] + buf.sy[s + 2] + buf.sy[s + 3]) / 4;
        if (x < -10 || y < -10 || x > W + 10 || y > H + 10) return;
        const w = Math.max(1.3, size * 0.92);
        ctx.fillStyle = seatFill(si, false);
        ctx.fillRect(x - w / 2, y - w / 2, w, w);
        if (o.hit) {
          o.hit.x[si] = x;
          o.hit.y[si] = y;
          o.hit.s[si] = size;
        }
        return;
      }
      if (!path(p)) return;
      ctx.fillStyle = seatFill(si, k === 2);
      ctx.fill();
      if (k === 1 && o.hit) {
        o.hit.x[si] = (buf.sx[s] + buf.sx[s + 1] + buf.sx[s + 2] + buf.sx[s + 3]) / 4;
        o.hit.y[si] = (buf.sy[s] + buf.sy[s + 1] + buf.sy[s + 2] + buf.sy[s + 3]) / 4;
        o.hit.s[si] = size;
      }
      return;
    }
    if (k === 3) {
      const s = g.ps[p], n = g.pn[p];
      for (let j = 0; j < n; j++) if (buf.cz[s + j] <= o.near) return;
      ctx.beginPath();
      ctx.moveTo(buf.sx[s], buf.sy[s]);
      for (let j = 1; j < n; j++) ctx.lineTo(buf.sx[s + j], buf.sy[s + j]);
      ctx.strokeStyle = o.col(g.tok[p]);
      ctx.lineWidth = Math.max(0.6, Math.min(7, (g.wid[p] * F) / buf.dep[p]));
      ctx.stroke();
      return;
    }
    if (!path(p)) return;
    ctx.fillStyle = o.col(g.tok[p]);
    ctx.fill();
  };

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let p = 0; p < g.np; p++) if (g.layer[p] === 0) drawOne(p);

  let mn = Infinity, mx = -Infinity, m = 0;
  for (let p = 0; p < g.np; p++) {
    if (g.layer[p] !== 1) continue;
    const d = buf.dep[g.grp[p]];
    buf.key[p] = d;
    if (d < mn) mn = d;
    if (d > mx) mx = d;
    m++;
  }
  if (!m) return;
  const NB = 4096, cnt = buf.cnt;
  cnt.fill(0);
  const span = mx - mn + 1e-6;
  for (let p = 0; p < g.np; p++) if (g.layer[p] === 1) cnt[(((mx - buf.key[p]) / span) * (NB - 1)) | 0]++;
  for (let b = 1; b < NB; b++) cnt[b] += cnt[b - 1];
  for (let p = g.np - 1; p >= 0; p--) if (g.layer[p] === 1) buf.ord[--cnt[(((mx - buf.key[p]) / span) * (NB - 1)) | 0]] = p;
  for (let i = 0; i < m; i++) drawOne(buf.ord[i]);
}

/* ── helpers ───────────────────────────────────────────────────────────── */

function useScope() {
  return "vt" + React.useId().replace(/[^a-zA-Z0-9]/g, "");
}
function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
const money = (n: number, c: string) => c + n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

/* ══════════════════════════════════════════════════════════════════════════ */

export function VenueTicketing({
  defaultMode = "stadium",
  currency = "$",
  maxTickets = 8,
  holdMinutes = 10,
  feeRate = 0.11,
  liveSales = true,
  availableSeatsCount,
  eventSeed = "default",
  customEvent,
  flatPrice,
  skipBuiltInModal = false,
  onCheckout,
  className,
  style,
}: VenueTicketingProps) {
  const sc = useScope();
  const rootRef = React.useRef(null as HTMLDivElement | null);
  const wrapRef = React.useRef(null as HTMLDivElement | null);
  const cvRef = React.useRef(null as HTMLCanvasElement | null);
  const pvRef = React.useRef(null as HTMLCanvasElement | null);

  const desiredSyncKey =
    availableSeatsCount !== undefined
      ? `${Math.max(0, Math.floor(availableSeatsCount))}:${eventSeed}`
      : "";

  const venues = React.useRef({} as { [k: string]: Venue });
  const getVenue = (m: VenueMode) => {
    const v = venues.current[m] || (venues.current[m] = buildVenue(m));
    if (desiredSyncKey && v.availSyncKey !== desiredSyncKey) {
      syncVenueAvailability(v, availableSeatsCount!, eventSeed);
      v.availSyncKey = desiredSyncKey;
      v.sel.fill(0);
    }
    return v;
  };

  const [mode, setModeState] = React.useState(defaultMode as VenueMode);
  const V = getVenue(mode);
  const vRef = React.useRef(V);
  vRef.current = V;

  const [sel, setSel] = React.useState([] as number[]);
  const [ver, setVer] = React.useState(0);
  const [mask, setMask] = React.useState(0);
  const [qty, setQty] = React.useState(Math.min(2, Math.max(1, maxTickets)));
  const [hover, setHover] = React.useState({ seat: -1, sec: -1, x: 0, y: 0 });
  const [dark, setDark] = React.useState(true);
  const [holdEnd, setHoldEnd] = React.useState(0);
  const [now, setNow] = React.useState(Date.now());
  const [toast, setToast] = React.useState(null as null | { text: string; tone: string; id: number });
  const [done, setDone] = React.useState(null as null | TicketOrder);
  const [viewing, setViewing] = React.useState(148);
  const [topView, setTopView] = React.useState(false);

  const size = React.useRef({ W: 800, H: 600, dpr: 1, F: 900 });
  const cam = React.useRef({ T: [0, 0, 0], yaw: 0.4, pitch: 0.74, D: 160 } as CamState);
  const tween = React.useRef(null as null | { from: CamState; to: CamState; t0: number; dur: number });
  const dirty = React.useRef(true);
  const hoverRef = React.useRef({ seat: -1, sec: -1 });
  const maskRef = React.useRef(0);
  maskRef.current = mask;
  const flashes = React.useRef([] as { seat: number; t: number }[]);
  const fade = React.useRef(null as null | { img: HTMLCanvasElement; t0: number });
  const hitRef = React.useRef(null as null | { mode: string; h: Hit });
  const bufRef = React.useRef({} as { [k: string]: Buf });
  const pvBufRef = React.useRef({} as { [k: string]: Buf });
  const interacted = React.useRef(false);

  const say = React.useCallback((text: string, tone = "info") => setToast({ text, tone, id: Date.now() }), []);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  React.useEffect(() => {
    const check = () => {
      const el = rootRef.current;
      setDark(!!(document.documentElement.classList.contains("dark") || (el && el.closest(".dark"))));
    };
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  const pal = dark ? PAL_DARK : PAL_LIGHT;
  const paint = React.useMemo(() => {
    const c = TIER_COLORS.map((h) => h);
    return {
      c,
      b: TIER_COLORS.map((h) => mixHex(h, "#000000", 0.32)),
      hi: TIER_COLORS.map((h) => mixHex(h, "#ffffff", 0.45)),
      hib: TIER_COLORS.map((h) => mixHex(h, "#ffffff", 0.15)),
    } as SeatPaint;
  }, []);
  const colFn = React.useMemo(() => makeColorFn(pal), [pal]);
  const drawCtx = React.useRef({ pal, paint, colFn });
  drawCtx.current = { pal, paint, colFn };
  React.useEffect(() => {
    dirty.current = true;
  }, [dark, mask, sel, ver, mode]);

  React.useEffect(() => {
    if (!desiredSyncKey) return;
    setSel((prev) => (prev.length ? [] : prev));
    dirty.current = true;
    setVer((x) => x + 1);
  }, [desiredSyncKey]);

  const fitCam = React.useCallback((v: Venue): CamState => {
    const { W, H, F } = size.current;
    const D = (v.R * F) / Math.min(W * 0.46, H * 0.6);
    return { T: v.T.slice(), yaw: v.yaw, pitch: v.pitch, D };
  }, []);
  const flyTo = React.useCallback((to: CamState, dur = 900) => {
    const from = { ...cam.current, T: cam.current.T.slice() };
    let dy = to.yaw - from.yaw;
    dy = ((((dy + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
    tween.current = { from, to: { ...to, yaw: from.yaw + dy }, t0: performance.now(), dur };
  }, []);

  React.useEffect(() => {
    const el = wrapRef.current, cv = cvRef.current;
    if (!el || !cv) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.max(200, r.width), H = Math.max(200, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cv.style.width = W + "px";
      cv.style.height = H + "px";
      size.current = { W, H, dpr, F: Math.min(W, H) * 1.25 };
      if (!interacted.current) cam.current = fitCam(vRef.current);
      dirty.current = true;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitCam]);

  const draw = React.useCallback((t: number) => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const v = vRef.current;
    const { W, H, dpr, F } = size.current;
    const { pal: P, paint: PT, colFn: CF } = drawCtx.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = ctx.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.45, Math.max(W, H) * 0.75);
    bg.addColorStop(0, P.bg1);
    bg.addColorStop(1, P.bg0);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const c = orbitCam(cam.current, F, W, H);
    const buf = bufRef.current[v.mode] || (bufRef.current[v.mode] = makeBuf(v.geo));
    if (!hitRef.current || hitRef.current.mode !== v.mode) {
      const n = v.seats.length;
      hitRef.current = { mode: v.mode, h: { x: new Float32Array(n), y: new Float32Array(n), s: new Float32Array(n) } };
    }
    const hit = hitRef.current.h;
    renderScene(ctx, W, H, c, v, buf, { col: CF, pal: P, paint: PT, hoverSeat: hoverRef.current.seat, hoverSec: hoverRef.current.sec, mask: maskRef.current, hit, skip: -1, near: 0.5 });

    const avgSize = (0.72 * F) / cam.current.D;
    if (avgSize < 7) {
      ctx.font = "600 10px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      v.sections.forEach((S, i) => {
        const dx = S.lx - c.C[0], dy = S.ly - c.C[1], dz = S.lz - c.C[2];
        const z = dx * c.f[0] + dy * c.f[1] + dz * c.f[2];
        if (z < 1) return;
        const x = c.cx + ((dx * c.r[0] + dy * c.r[1] + dz * c.r[2]) * F) / z;
        const y = c.cy - ((dx * c.u[0] + dy * c.u[1] + dz * c.u[2]) * F) / z;
        if (x < 0 || y < 0 || x > W || y > H) return;
        const on = hoverRef.current.sec === i;
        const w = ctx.measureText(S.id).width + 8;
        ctx.globalAlpha = on ? 1 : 0.82;
        ctx.fillStyle = on ? "#ffffff" : P.labelBg;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") ctx.roundRect(x - w / 2, y - 7, w, 14, 4);
        else ctx.rect(x - w / 2, y - 7, w, 14);
        ctx.fill();
        ctx.fillStyle = on ? "#111" : P.label;
        ctx.fillText(S.id, x, y + 0.5);
      });
      ctx.globalAlpha = 1;
    }
    let n = 0;
    for (let i = 0; i < v.seats.length; i++) {
      if (!v.sel[i]) continue;
      n++;
      const s = hit.s[i];
      if (!s) continue;
      const x = hit.x[i], y = hit.y[i];
      const rr = Math.max(3.5, s * 0.55);
      ctx.lineWidth = 2;
      ctx.strokeStyle = TIER_COLORS[v.seats[i].tier];
      ctx.beginPath();
      ctx.arc(x, y, rr + 2, 0, 2 * PI);
      ctx.stroke();
      if (s < 9) {
        const py = y - 16;
        ctx.strokeStyle = P.sel;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y - rr - 2);
        ctx.lineTo(x, py + 6);
        ctx.stroke();
        ctx.fillStyle = P.sel;
        ctx.beginPath();
        ctx.arc(x, py, 7, 0, 2 * PI);
        ctx.fill();
        ctx.fillStyle = P.bg0;
        ctx.font = "700 9px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(n), x, py + 0.5);
      }
    }
    const hs = hoverRef.current.seat;
    if (hs >= 0 && hit.s[hs]) {
      ctx.strokeStyle = P.sel;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hit.x[hs], hit.y[hs], Math.max(5, hit.s[hs] * 0.7), 0, 2 * PI);
      ctx.stroke();
    }
    flashes.current = flashes.current.filter((f) => t - f.t < 1400);
    for (const f of flashes.current) {
      const s = hit.s[f.seat];
      if (!s) continue;
      const p = (t - f.t) / 1400;
      ctx.strokeStyle = `rgba(244,63,94,${(1 - p).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hit.x[f.seat], hit.y[f.seat], 3 + p * 18, 0, 2 * PI);
      ctx.stroke();
    }
    if (fade.current) {
      const p = (t - fade.current.t0) / 450;
      if (p >= 1) fade.current = null;
      else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1 - easeInOut(p);
        ctx.drawImage(fade.current.img, 0, 0);
        ctx.globalAlpha = 1;
      }
    }
  }, []);

  React.useEffect(() => {
    let raf = 0;
    let vis = true;
    const io = new IntersectionObserver((es) => {
      vis = es[0].isIntersecting;
      if (vis) dirty.current = true;
    });
    if (wrapRef.current) io.observe(wrapRef.current);
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (!vis) return;
      const tw = tween.current;
      if (tw) {
        const p = Math.min(1, (t - tw.t0) / tw.dur);
        const e = easeInOut(p);
        const L = (a: number, b: number) => a + (b - a) * e;
        cam.current = { T: [0, 1, 2].map((i) => L(tw.from.T[i], tw.to.T[i])), yaw: L(tw.from.yaw, tw.to.yaw), pitch: L(tw.from.pitch, tw.to.pitch), D: L(tw.from.D, tw.to.D) };
        if (p >= 1) tween.current = null;
        dirty.current = true;
      }
      if (flashes.current.length || fade.current) dirty.current = true;
      if (dirty.current) {
        dirty.current = false;
        draw(t);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [draw]);

  const applySel = React.useCallback((next: number[]) => {
    const v = vRef.current;
    v.sel.fill(0);
    next.forEach((i) => (v.sel[i] = 1));
    setSel(next);
  }, []);
  const toggleSeat = (i: number) => {
    const v = vRef.current;
    if (v.sold[i]) {
      say("That seat is already taken", "warn");
      return;
    }
    if (v.sel[i]) applySel(sel.filter((x) => x !== i));
    else if (sel.length >= maxTickets) say(`You can hold up to ${maxTickets} seats`, "warn");
    else applySel(sel.concat(i));
  };
  const focusSection = (si: number) => {
    const S = vRef.current.sections[si];
    const { F } = size.current;
    interacted.current = true;
    if (S.id[0] === "F") {
      flyTo({ T: [S.lx * 0.7, S.ly * 0.7, 0], yaw: Math.atan2(S.ox, -S.oy), pitch: 0.95, D: 24 });
      return;
    }
    flyTo({ T: [S.lx * 0.94, S.ly * 0.94, S.lz * 0.5], yaw: Math.atan2(-S.ox, S.oy), pitch: 0.6, D: Math.max(14, (0.72 * F) / 10.5) });
  };

  React.useEffect(() => {
    if (!sel.length) {
      setHoldEnd(0);
      return;
    }
    setHoldEnd((h) => h || Date.now() + holdMinutes * 60000);
  }, [sel.length, holdMinutes]);
  React.useEffect(() => {
    if (!holdEnd) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [holdEnd]);
  React.useEffect(() => {
    if (holdEnd && now >= holdEnd) {
      applySel([]);
      say("Your hold expired — seats were released", "warn");
    }
  }, [now, holdEnd, applySel, say]);

  React.useEffect(() => {
    if (!liveSales) return;
    let alive = true;
    let to: ReturnType<typeof setTimeout>;
    const run = () => {
      if (!alive) return;
      const v = vRef.current;
      const R = Math.random;
      const S = v.sections[Math.floor(R() * v.sections.length)];
      const row = S.rows[Math.floor(R() * S.rows.length)];
      if (row && row[1] > row[0]) {
        const len = 1 + Math.floor(R() * 4);
        let i = row[0] + Math.floor(R() * (row[1] - row[0]));
        let got = 0;
        while (i < row[1] && got < len && !v.sold[i] && !v.sel[i]) {
          v.sold[i] = 1;
          flashes.current.push({ seat: i, t: performance.now() });
          i++;
          got++;
        }
        if (got) setVer((x) => x + 1);
      }
      setViewing((x) => Math.max(60, Math.min(320, x + Math.round((R() - 0.47) * 9))));
      to = setTimeout(run, 1600 + R() * 2600);
    };
    to = setTimeout(run, 2200);
    return () => {
      alive = false;
      clearTimeout(to);
    };
  }, [liveSales]);

  const switchMode = (m: VenueMode) => {
    if (m === mode) return;
    const cv = cvRef.current;
    if (cv) {
      const img = document.createElement("canvas");
      img.width = cv.width;
      img.height = cv.height;
      const c2 = img.getContext("2d");
      if (c2) {
        c2.drawImage(cv, 0, 0);
        fade.current = { img, t0: performance.now() };
      }
    }
    const nv = getVenue(m);
    nv.sel.fill(0);
    vRef.current = nv;
    setSel([]);
    setMask(0);
    hoverRef.current = { seat: -1, sec: -1 };
    setHover({ seat: -1, sec: -1, x: 0, y: 0 });
    setTopView(false);
    const goal = fitCam(nv);
    cam.current = { ...goal, yaw: goal.yaw - 0.9, pitch: Math.min(1.35, goal.pitch + 0.35), D: goal.D * 1.35 };
    flyTo(goal, 1300);
    interacted.current = false;
    setModeState(m);
    dirty.current = true;
  };

  const ptrs = React.useRef({} as { [id: string]: { x: number; y: number } });
  const nPtr = () => Object.keys(ptrs.current).length;
  const ptrVals = () => Object.values(ptrs.current);
  const drag = React.useRef({ moved: 0, pan: false, lastPinch: 0, sx: 0, sy: 0 });

  const hitAt = (x: number, y: number) => {
    const h = hitRef.current;
    const v = vRef.current;
    if (!h) return { seat: -1, sec: -1, size: 0 };
    let best = -1, bd = Infinity;
    for (let i = 0; i < v.seats.length; i++) {
      const s = h.h.s[i];
      if (!s) continue;
      const dx = h.h.x[i] - x, dy = h.h.y[i] - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bd) {
        bd = d2;
        best = i;
      }
    }
    if (best < 0) return { seat: -1, sec: -1, size: 0 };
    const s = h.h.s[best];
    if (s >= 5.5 && bd <= Math.max(s * 0.8, 5) ** 2) return { seat: best, sec: -1, size: s };
    if (s < 5.5 && bd <= 14 * 14) return { seat: -1, sec: v.seats[best].sec, size: s };
    return { seat: -1, sec: -1, size: s };
  };
  const setHov = (seat: number, sec: number, x: number, y: number) => {
    if (hoverRef.current.seat !== seat || hoverRef.current.sec !== sec) {
      hoverRef.current = { seat, sec };
      dirty.current = true;
    }
    setHover((h) => (h.seat === seat && h.sec === sec && Math.abs(h.x - x) < 1 && Math.abs(h.y - y) < 1 ? h : { seat, sec, x, y }));
  };
  const local = (e: { clientX: number; clientY: number }) => {
    const r = cvRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const groundAt = (x: number, y: number) => {
    const { W, H, F } = size.current;
    const c = orbitCam(cam.current, F, W, H);
    const a = (x - c.cx) / F, b = -(y - c.cy) / F;
    const d = [c.f[0] + c.r[0] * a + c.u[0] * b, c.f[1] + c.r[1] * a + c.u[1] * b, c.f[2] + c.r[2] * a + c.u[2] * b];
    if (d[2] > -1e-3) return null;
    const t = (cam.current.T[2] - c.C[2]) / d[2];
    return [c.C[0] + d[0] * t, c.C[1] + d[1] * t];
  };
  const zoomBy = (k: number, x?: number, y?: number) => {
    const v = vRef.current;
    tween.current = null;
    interacted.current = true;
    const s = cam.current;
    const D = Math.max(7, Math.min(v.R * 3.4, s.D * k));
    let T = s.T;
    if (x !== undefined && y !== undefined) {
      const g = groundAt(x, y);
      if (g) {
        const f = 1 - D / s.D;
        T = [s.T[0] + (g[0] - s.T[0]) * f, s.T[1] + (g[1] - s.T[1]) * f, s.T[2]];
      }
    }
    const lim = v.R * 0.9;
    cam.current = { ...s, D, T: [Math.max(-lim, Math.min(lim, T[0])), Math.max(-lim, Math.min(lim, T[1])), T[2]] };
    dirty.current = true;
  };
  const panBy = (dx: number, dy: number) => {
    const s = cam.current, v = vRef.current;
    const k = s.D / size.current.F;
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    const lim = v.R * 0.9;
    const x = s.T[0] - (dx * cy - dy * -sy) * k * 1.0;
    const y = s.T[1] - (dx * sy + dy * cy) * k * 1.0;
    cam.current = { ...s, T: [Math.max(-lim, Math.min(lim, x)), Math.max(-lim, Math.min(lim, y)), s.T[2]] };
    dirty.current = true;
  };

  React.useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      zoomBy(Math.exp(e.deltaY * 0.0014), p.x, p.y);
    };
    cv.addEventListener("wheel", onWheel, { passive: false });
    return () => cv.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = local(e);
    ptrs.current[e.pointerId] = p;
    drag.current = { moved: 0, pan: e.shiftKey || e.button === 2, lastPinch: 0, sx: p.x, sy: p.y };
    if (nPtr() === 2) {
      const [a, b] = ptrVals();
      drag.current.lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const p = local(e);
    const prev = ptrs.current[e.pointerId];
    if (!prev) {
      if (e.pointerType === "mouse") {
        const h = hitAt(p.x, p.y);
        setHov(h.seat, h.sec, p.x, p.y);
      }
      return;
    }
    const dx = p.x - prev.x, dy = p.y - prev.y;
    ptrs.current[e.pointerId] = p;
    drag.current.moved += Math.abs(dx) + Math.abs(dy);
    if (nPtr() === 2) {
      const [a, b] = ptrVals();
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (drag.current.lastPinch) zoomBy(drag.current.lastPinch / d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      drag.current.lastPinch = d;
      panBy(dx / 2, dy / 2);
      drag.current.moved += 10;
      return;
    }
    if (drag.current.moved < 5) return;
    tween.current = null;
    interacted.current = true;
    if (drag.current.pan) panBy(dx, dy);
    else {
      const s = cam.current;
      const pitch = Math.max(0.16, Math.min(1.53, s.pitch + dy * 0.005));
      cam.current = { ...s, yaw: s.yaw - dx * 0.0062, pitch };
      if (topView && pitch < 1.3) setTopView(false);
      dirty.current = true;
    }
    if (hoverRef.current.seat >= 0 || hoverRef.current.sec >= 0) setHov(-1, -1, 0, 0);
  };
  const onUp = (e: React.PointerEvent) => {
    const p = local(e);
    const wasMulti = nPtr() > 1;
    delete ptrs.current[e.pointerId];
    if (wasMulti || drag.current.moved >= 6) return;
    const h = hitAt(p.x, p.y);
    if (h.seat >= 0) {
      toggleSeat(h.seat);
      if (e.pointerType !== "mouse") setHov(h.seat, -1, p.x, p.y);
    } else if (h.sec >= 0) focusSection(h.sec);
  };

  const preview = hover.seat >= 0 ? hover.seat : sel.length ? sel[sel.length - 1] : -1;
  React.useEffect(() => {
    const cv = pvRef.current;
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(100, r.width), H = Math.max(60, r.height);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const v = V;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, pal.bg0);
    bg.addColorStop(1, pal.bg1);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (preview < 0) return;
    const s = v.seats[preview];
    const eye = [s.x - s.ox * 0.05, s.y - s.oy * 0.05, s.z + 1.2];
    const c = lookCam(eye, v.look, W * 0.62, W, H);
    const buf = pvBufRef.current[v.mode] || (pvBufRef.current[v.mode] = makeBuf(v.geo));
    renderScene(ctx, W, H, c, v, buf, { col: colFn, pal, paint, hoverSeat: -1, hoverSec: -1, mask: 0, hit: null, skip: preview, near: 0.35 });
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }, [preview, V, pal, paint, colFn, ver, sel]);

  const tiers = TIERS[mode];
  const priceOfSeat = React.useCallback(
    (seatPrice: number) => (flatPrice !== undefined ? flatPrice : seatPrice),
    [flatPrice]
  );
  const stats = React.useMemo(() => {
    const avail = [0, 0, 0, 0, 0], total = [0, 0, 0, 0, 0];
    const secAvail = new Array(V.sections.length).fill(0);
    V.seats.forEach((s, i) => {
      total[s.tier]++;
      if (!V.sold[i]) {
        avail[s.tier]++;
        secAvail[s.sec]++;
      }
    });
    return { avail, total, secAvail };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [V, ver]);
  const totalAvail = stats.avail.reduce((a, b) => a + b, 0);

  const items = sel.map((i) => {
    const s = V.seats[i];
    return { i, s, sec: V.sections[s.sec].id, tier: tiers[s.tier].name, unitPrice: priceOfSeat(s.price) };
  });
  const subtotal = Math.round(items.reduce((t, x) => t + x.unitPrice, 0) * 100) / 100;
  const fees = Math.round(subtotal * feeRate * 100) / 100;
  const total = Math.round((subtotal + fees) * 100) / 100;
  const left = holdEnd ? Math.max(0, holdEnd - now) : 0;
  const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);

  const bestAvailable = () => {
    const v = vRef.current;
    let best = null as null | number[];
    let bs = Infinity;
    v.sections.forEach((S) => {
      S.rows.forEach(([a, b], k) => {
        const mid = (a + b - 1) / 2;
        let run = 0;
        for (let i = a; i < b; i++) {
          const ok = !v.sold[i] && (!mask || !!(mask & (1 << v.seats[i].tier)));
          run = ok ? run + 1 : 0;
          if (run >= qty) {
            const st = i - qty + 1;
            const sc2 = S.q * 10 + Math.abs(k - S.ideal) * 1.6 + Math.abs((st + i) / 2 - mid) * 0.22;
            if (sc2 < bs) {
              bs = sc2;
              best = Array.from({ length: qty }, (_, j) => st + j);
            }
          }
        }
      });
    });
    if (!best) {
      say(`No ${qty} seats together${mask ? " in this price range" : ""}`, "warn");
      return;
    }
    const pick = best as number[];
    applySel(pick);
    const s = v.seats[pick[0]];
    focusSection(s.sec);
    say(`Found ${qty} together · Sec ${v.sections[s.sec].id}, Row ${s.row}`, "good");
  };

  const baseEv = EVENTS[mode];
  const ev = {
    kicker: customEvent?.kicker ?? baseEv.kicker,
    title: customEvent?.title ?? baseEv.title,
    venue: customEvent?.venue ?? VENUE_NAME,
    date: customEvent?.date ?? baseEv.date,
    time: customEvent?.time ?? baseEv.time,
    doors: customEvent?.doors ?? baseEv.doors,
  };

  const checkout = () => {
    if (!items.length) return;
    const order: TicketOrder = {
      mode,
      event: ev.title,
      seats: items.map((x) => ({ section: x.sec, row: x.s.row, seat: x.s.num, tier: x.tier, price: x.unitPrice })),
      subtotal,
      fees,
      total,
    };
    if (!skipBuiltInModal) {
      setDone(order);
    }
    onCheckout?.(order);
  };
  const finish = () => {
    const v = vRef.current;
    sel.forEach((i) => (v.sold[i] = 1));
    applySel([]);
    setVer((x) => x + 1);
    setDone(null);
  };

  const hs = hover.seat >= 0 ? V.seats[hover.seat] : null;
  const hsec = hover.sec >= 0 ? V.sections[hover.sec] : null;

  const css = `
.${sc}{--bg:#f7f8fa;--card:#ffffff;--card2:#f3f4f6;--bd:rgba(0,0,0,.08);--bd2:rgba(0,0,0,.14);--tx:#101114;--tx2:rgba(16,17,20,.64);--tx3:rgba(16,17,20,.44);--hv:rgba(0,0,0,.045);--acc:#6d5dfc;--acc2:rgba(109,93,252,.13);--good:#16a34a;--bad:#e11d48;--warn:#d97706;--ov:rgba(255,255,255,.78);color:var(--tx)}
.dark .${sc},.${sc}.dark{--bg:#09090c;--card:#111116;--card2:#17171d;--bd:rgba(255,255,255,.075);--bd2:rgba(255,255,255,.13);--tx:#f3f3f6;--tx2:rgba(243,243,246,.64);--tx3:rgba(243,243,246,.4);--hv:rgba(255,255,255,.05);--acc:#8b7dff;--acc2:rgba(139,125,255,.16);--good:#34d399;--bad:#fb7185;--warn:#fbbf24;--ov:rgba(14,14,19,.72)}
@keyframes ${sc}-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes ${sc}-pop{0%{opacity:0;transform:translateY(10px) scale(.97)}100%{opacity:1;transform:none}}
@keyframes ${sc}-ping{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.4);opacity:0}}
.${sc} .vt-in{animation:${sc}-in .3s cubic-bezier(.2,.8,.2,1) both}
.${sc} .vt-ping{animation:${sc}-ping 1.6s cubic-bezier(0,0,.2,1) infinite}
.${sc} .vt-glass{background:var(--ov);backdrop-filter:blur(12px) saturate(1.4);-webkit-backdrop-filter:blur(12px) saturate(1.4);border:1px solid var(--bd)}
.${sc} .vt-scroll::-webkit-scrollbar{width:8px}.${sc} .vt-scroll::-webkit-scrollbar-thumb{background:var(--bd2);border-radius:8px}
@media (prefers-reduced-motion: reduce){.${sc} *{animation-duration:1ms!important;transition-duration:1ms!important}}
`;

  return (
    <div ref={rootRef} className={cn(sc, "relative w-full overflow-hidden rounded-[22px] border", className)} style={{ background: "var(--bg)", borderColor: "var(--bd)", fontFamily: 'Geist, Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif', ...style }}>
      <style>{css}</style>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* ── map ── */}
        <div ref={wrapRef} className="relative h-[380px] overflow-hidden sm:h-[460px] lg:h-[580px]">
          <canvas
            ref={cvRef}
            className="absolute inset-0 block touch-none select-none"
            style={{ cursor: hover.seat >= 0 || hover.sec >= 0 ? "pointer" : "grab" }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={(e) => { delete ptrs.current[e.pointerId]; }}
            onPointerLeave={() => setHov(-1, -1, 0, 0)}
            onContextMenu={(e) => e.preventDefault()}
            onDoubleClick={() => flyTo(fitCam(vRef.current))}
          />

          {/* venue switch */}
          <div className="vt-glass absolute left-3 top-3 flex rounded-[12px] p-1 shadow-lg">
            {(["stadium", "arena", "ice"] as VenueMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                aria-pressed={mode === m}
                className="flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2"
                style={mode === m ? { background: "var(--acc)", color: "#fff" } : { color: "var(--tx2)" }}
              >
                <ModeIcon m={m} />
                <span className="hidden sm:inline">{EVENTS[m].label}</span>
              </button>
            ))}
          </div>

          {/* camera controls */}
          <div className="absolute right-3 top-3 flex flex-col gap-1.5">
            {[
              { l: "+", t: "Zoom in", f: () => zoomBy(0.7) },
              { l: "−", t: "Zoom out", f: () => zoomBy(1.4) },
            ].map((b) => (
              <button key={b.t} type="button" title={b.t} aria-label={b.t} onClick={b.f} className="vt-glass grid h-8 w-8 place-items-center rounded-[9px] text-[16px] font-medium shadow-md outline-none hover:brightness-110 focus-visible:ring-2">
                {b.l}
              </button>
            ))}
            <button
              type="button"
              title="Top view"
              aria-label="Toggle top view"
              onClick={() => {
                interacted.current = true;
                const s = cam.current;
                if (topView) flyTo({ ...s, pitch: vRef.current.pitch }, 700);
                else flyTo({ ...s, pitch: 1.53 }, 700);
                setTopView(!topView);
              }}
              className="vt-glass grid h-8 w-8 place-items-center rounded-[9px] font-mono text-[10.5px] font-semibold shadow-md outline-none focus-visible:ring-2"
              style={topView ? { color: "var(--acc)" } : undefined}
            >
              {topView ? "3D" : "2D"}
            </button>
            <button type="button" title="Reset view" aria-label="Reset view" onClick={() => { interacted.current = false; setTopView(false); flyTo(fitCam(vRef.current)); }} className="vt-glass grid h-8 w-8 place-items-center rounded-[9px] shadow-md outline-none focus-visible:ring-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
            </button>
          </div>

          {/* legend */}
          <div className="vt-glass absolute bottom-3 left-3 flex items-center gap-3 rounded-[10px] px-3 py-2 text-[11px] shadow-md" style={{ color: "var(--tx2)" }}>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: `linear-gradient(135deg, ${TIER_COLORS[0]}, ${TIER_COLORS[2]}, ${TIER_COLORS[4]})` }} />Available</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] ring-2 ring-[var(--acc)]" style={{ background: pal.sel }} />Yours</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: pal.sold }} />Sold</span>
          </div>
          {preview < 0 && (
            <div className="vt-glass absolute bottom-3 right-3 hidden rounded-[10px] px-3 py-2 text-[11px] shadow-md md:block" style={{ color: "var(--tx3)" }}>
              Drag to orbit · Shift-drag to pan · Scroll to zoom · Click a section
            </div>
          )}
          <div className="vt-glass absolute bottom-14 right-3 w-[170px] overflow-hidden rounded-[12px] shadow-2xl transition-all duration-300 sm:bottom-3 sm:w-[240px]" style={{ opacity: preview >= 0 ? 1 : 0, transform: preview >= 0 ? "none" : "translateY(8px) scale(.97)", pointerEvents: "none" }}>
            <div className="flex items-center justify-between px-2.5 py-1.5 text-[10.5px]">
              <span className="flex items-center gap-1.5 font-semibold">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                View from seat
              </span>
              {preview >= 0 && (
                <span className="font-mono" style={{ color: "var(--tx3)" }}>
                  {V.sections[V.seats[preview].sec].id}·{V.seats[preview].row}·{V.seats[preview].num}
                </span>
              )}
            </div>
            <canvas ref={pvRef} className="block aspect-[16/10] w-full" />
          </div>

          {/* tooltip */}
          {(hs || hsec) && (
            <div className="pointer-events-none absolute z-10 w-[210px] rounded-[12px] border p-3 text-[12px] shadow-2xl" style={{ left: Math.min(hover.x + 16, size.current.W - 222), top: Math.min(hover.y + 16, size.current.H - 130), background: "var(--card)", borderColor: "var(--bd2)" }}>
              {hs ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: "var(--tx2)" }}>
                      <span className="h-2 w-2 rounded-full" style={{ background: TIER_COLORS[hs.tier] }} />
                      {tiers[hs.tier].name}
                    </span>
                    <span className="font-mono text-[13px] font-semibold">{money(priceOfSeat(hs.price), currency)}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1 text-center">
                    {[
                      ["Sec", V.sections[hs.sec].id],
                      ["Row", hs.row],
                      ["Seat", String(hs.num)],
                    ].map(([l, v]) => (
                      <div key={l} className="rounded-[8px] py-1" style={{ background: "var(--hv)" }}>
                        <div className="text-[9.5px] uppercase tracking-[0.08em]" style={{ color: "var(--tx3)" }}>{l}</div>
                        <div className="font-mono text-[14px] font-semibold">{v}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 text-[11px]" style={{ color: V.sold[hover.seat] ? "var(--bad)" : V.sel[hover.seat] ? "var(--acc)" : "var(--tx3)" }}>
                    {V.sold[hover.seat] ? "Sold" : V.sel[hover.seat] ? "In your cart · click to remove" : hs.front ? "Front rows · click to add" : "Click to add"}
                  </div>
                </>
              ) : hsec ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-semibold">Section {hsec.id}</span>
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: TIER_COLORS[hsec.tier] }} />
                  </div>
                  <div className="mt-0.5 text-[11.5px]" style={{ color: "var(--tx2)" }}>{tiers[hsec.tier].name} · from {money(priceOfSeat(tiers[hsec.tier].price), currency)}</div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--hv)" }}>
                    <div className="h-full rounded-full" style={{ width: `${(stats.secAvail[hover.sec] / Math.max(1, hsec.end - hsec.start)) * 100}%`, background: TIER_COLORS[hsec.tier] }} />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px]" style={{ color: "var(--tx3)" }}>
                    <span>{stats.secAvail[hover.sec]} left</span>
                    <span>Click to zoom in</span>
                  </div>
                </>
              ) : null}
            </div>
          )}

          {toast && (
            <div key={toast.id} role="status" className="vt-glass absolute left-1/2 top-14 z-20 max-w-[calc(100%-24px)] -translate-x-1/2 truncate whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-medium shadow-lg" style={{ animation: `${sc}-pop .3s cubic-bezier(.2,.8,.2,1) both`, color: toast.tone === "warn" ? "var(--warn)" : toast.tone === "good" ? "var(--good)" : "var(--tx)" }}>
              {toast.text}
            </div>
          )}
        </div>

        {/* ── panel ── */}
        <aside className="flex flex-col border-t lg:h-[580px] lg:border-l lg:border-t-0" style={{ borderColor: "var(--bd)", background: "var(--card)" }}>
          <div className="vt-scroll flex flex-1 flex-col lg:overflow-y-auto">
            <div className="border-b p-4" style={{ borderColor: "var(--bd)" }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--acc)" }}>{ev.kicker}</span>
                <span className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium" style={{ background: "rgba(244,63,94,.12)", color: "var(--bad)" }}>
                  <span className="relative grid h-1.5 w-1.5 place-items-center">
                    <span className="vt-ping absolute h-1.5 w-1.5 rounded-full" style={{ background: "var(--bad)" }} />
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--bad)" }} />
                  </span>
                  Selling fast
                </span>
              </div>
              <div key={mode} className="vt-in mt-1 text-[17px] font-semibold leading-tight tracking-[-0.02em]">{ev.title}</div>
              <div className="mt-1 text-[12px]" style={{ color: "var(--tx2)" }}>
                {ev.date} · {ev.time} · {ev.venue}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5 whitespace-nowrap text-[11px]" style={{ color: "var(--tx3)" }}>
                <span className="rounded-[7px] border px-2 py-0.5" style={{ borderColor: "var(--bd)" }}>{ev.doors}</span>
                <span className="rounded-[7px] border px-2 py-0.5 font-mono tabular-nums" style={{ borderColor: "var(--bd)" }}>{viewing} viewing</span>
                <span className="rounded-[7px] border px-2 py-0.5 font-mono tabular-nums" style={{ borderColor: "var(--bd)" }}>
                  {availableSeatsCount !== undefined
                    ? `${totalAvail.toLocaleString()} seats left`
                    : `${totalAvail.toLocaleString()} map seats`}
                </span>
              </div>
            </div>

            {/* tiers */}
            <div className="border-b p-4" style={{ borderColor: "var(--bd)" }}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[12px] font-semibold">Seating sections</span>
                {mask ? (
                  <button type="button" onClick={() => setMask(0)} className="text-[11.5px] font-medium" style={{ color: "var(--acc)" }}>Show all</button>
                ) : (
                  <span className="text-[11px]" style={{ color: "var(--tx3)" }}>Tap to filter</span>
                )}
              </div>
              <div className="flex flex-col gap-0.5">
                {tiers.map((t, i) => {
                  const on = !mask || mask & (1 << i);
                  const pct = stats.total[i] ? stats.avail[i] / stats.total[i] : 0;
                  return (
                    <button key={t.name} type="button" onClick={() => setMask((m) => (m & (1 << i) ? m & ~(1 << i) : m | (1 << i)))} aria-pressed={!!(mask & (1 << i))} className="group flex items-center gap-3 rounded-[10px] px-2 py-1 text-left outline-none transition-colors hover:bg-[var(--hv)] focus-visible:ring-2" style={{ opacity: on ? 1 : 0.42, background: mask & (1 << i) ? "var(--hv)" : undefined }}>
                      <span className="h-5 w-1.5 shrink-0 rounded-full" style={{ background: TIER_COLORS[i] }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium">{t.name}</span>
                        <span className="mt-0.5 flex items-center gap-2">
                          <span className="h-1 w-14 overflow-hidden rounded-full" style={{ background: "var(--hv)" }}>
                            <span className="block h-full rounded-full" style={{ width: `${pct * 100}%`, background: TIER_COLORS[i] }} />
                          </span>
                          <span className="text-[10px] tabular-nums" style={{ color: pct < 0.35 ? "var(--bad)" : "var(--tx3)" }}>{stats.avail[i].toLocaleString()} left</span>
                        </span>
                      </span>
                      <span className="font-mono text-[12.5px] font-semibold tabular-nums">{money(priceOfSeat(t.price), currency)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <div className="flex h-9 items-center rounded-[10px] border" style={{ borderColor: "var(--bd2)" }}>
                  <button type="button" aria-label="Fewer tickets" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-full w-8 place-items-center text-[15px] outline-none" style={{ color: "var(--tx2)" }}>−</button>
                  <span className="w-14 text-center text-[12px] font-medium tabular-nums">{qty} {qty === 1 ? "seat" : "seats"}</span>
                  <button type="button" aria-label="More tickets" onClick={() => setQty((q) => Math.min(maxTickets, q + 1))} className="grid h-full w-8 place-items-center text-[15px] outline-none" style={{ color: "var(--tx2)" }}>+</button>
                </div>
                <button type="button" onClick={bestAvailable} className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] text-[12px] font-semibold outline-none transition-transform active:scale-[.98] focus-visible:ring-2" style={{ background: "var(--acc2)", color: "var(--acc)" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.6 6.9L22 9.3l-5.6 4.8L18.2 22 12 18l-6.2 4 1.8-7.9L2 9.3l7.4-.4z" /></svg>
                  Best available
                </button>
              </div>
            </div>

            {/* cart */}
            <div className="flex flex-1 flex-col p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-semibold">Your seats {items.length ? <span style={{ color: "var(--tx3)" }}>· {items.length}</span> : null}</span>
                {holdEnd > 0 && (
                  <span className="flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums" style={{ background: left < 60000 ? "rgba(244,63,94,.12)" : "var(--hv)", color: left < 60000 ? "var(--bad)" : "var(--tx2)" }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" /></svg>
                    Held {mm}:{String(ss).padStart(2, "0")}
                  </span>
                )}
              </div>
              {!items.length ? (
                <div className="grid flex-1 place-items-center rounded-[12px] border border-dashed py-4 text-center text-[11.5px]" style={{ borderColor: "var(--bd2)", color: "var(--tx3)" }}>
                  <div>
                    Click a section or press <strong>Best available</strong>
                    <br />
                    to pick your seats.
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {items.map((x) => (
                    <div key={x.i} className="vt-in group flex items-center gap-2.5 rounded-[10px] border px-2.5 py-1.5" style={{ borderColor: "var(--bd)", background: "var(--card2)" }}>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] font-mono text-[11px] font-bold" style={{ background: TIER_COLORS[x.s.tier], color: "#111" }}>{x.sec}</span>
                      <div className="min-w-0 flex-1 leading-tight">
                        <div className="text-[12px] font-medium">Row {x.s.row} · Seat {x.s.num}</div>
                        <div className="truncate text-[10.5px]" style={{ color: "var(--tx3)" }}>{x.tier}</div>
                      </div>
                      <span className="font-mono text-[12px] font-semibold tabular-nums">{money(x.unitPrice, currency)}</span>
                      <button type="button" aria-label="Remove seat" onClick={() => applySel(sel.filter((y) => y !== x.i))} className="grid h-6 w-6 place-items-center rounded-[6px] text-[12px] outline-none hover:bg-[var(--hv)]" style={{ color: "var(--tx3)" }}>✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="border-t p-4 pt-3" style={{ borderColor: "var(--bd)" }}>
            <div className="flex flex-col gap-1 text-[12px]">
              <div className="flex justify-between" style={{ color: "var(--tx2)" }}>
                <span>Tickets ({items.length})</span>
                <span className="font-mono tabular-nums">{money(subtotal, currency)}</span>
              </div>
              {fees > 0 && (
                <div className="flex justify-between" style={{ color: "var(--tx2)" }}>
                  <span>Service fees</span>
                  <span className="font-mono tabular-nums">{money(fees, currency)}</span>
                </div>
              )}
              <div className="mt-1 flex justify-between border-t pt-1.5 text-[13.5px] font-semibold" style={{ borderColor: "var(--bd)" }}>
                <span>Total</span>
                <span className="font-mono tabular-nums">{money(total, currency)}</span>
              </div>
            </div>
            <button type="button" disabled={!items.length} onClick={checkout} className="mt-3 h-10 w-full rounded-[12px] text-[13px] font-semibold text-white outline-none transition-transform active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-2" style={{ background: "var(--acc)", boxShadow: items.length ? "0 10px 30px -10px var(--acc)" : undefined }}>
              {items.length ? `Confirm & Book · ${money(total, currency)}` : "Select seats to continue"}
            </button>
          </div>
        </aside>
      </div>

      {done && <Tickets order={done} currency={currency} sc={sc} onClose={finish} venueName={ev.venue} date={`${ev.date} · ${ev.time}`} />}
    </div>
  );
}

/* ── pieces ─────────────────────────────────────────────────────────────── */

function ModeIcon({ m }: { m: VenueMode }) {
  if (m === "stadium")
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="2.5" y="5" width="19" height="14" rx="5" />
        <rect x="7" y="9" width="10" height="6" rx="1" />
        <path d="M12 9v6" />
      </svg>
    );
  if (m === "arena")
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="5" y="5" width="14" height="14" rx="1" />
        <path d="M5 9.5h14M5 14.5h14" />
        <circle cx="5" cy="5" r="1.2" fill="currentColor" />
        <circle cx="19" cy="5" r="1.2" fill="currentColor" />
        <circle cx="5" cy="19" r="1.2" fill="currentColor" />
        <circle cx="19" cy="19" r="1.2" fill="currentColor" />
      </svg>
    );
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
      <path d="M9.5 3.5L12 5l2.5-1.5M9.5 20.5L12 19l2.5 1.5" />
    </svg>
  );
}

function Barcode({ seed }: { seed: string }) {
  const R = rng(hashStr(seed));
  const bars = [] as { x: number; w: number }[];
  let x = 0;
  while (x < 196) {
    const w = 1 + Math.floor(R() * 3);
    if (R() > 0.35) bars.push({ x, w });
    x += w + 1;
  }
  return (
    <svg width="100%" height="34" viewBox="0 0 196 34" preserveAspectRatio="none">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y="0" width={b.w} height="34" fill="currentColor" />
      ))}
    </svg>
  );
}

function Tickets({ order, currency, sc, onClose, venueName, date }: { order: TicketOrder; currency: string; sc: string; onClose: () => void; venueName: string; date: string }) {
  const code = React.useMemo(() => "MD-" + (hashStr(JSON.stringify(order.seats)) % 1e6).toString().padStart(6, "0"), [order]);
  return (
    <div className="absolute inset-0 z-30 grid place-items-center p-4" style={{ background: "rgba(0,0,0,.55)", backdropFilter: "blur(6px)" }}>
      <div className="vt-scroll max-h-full w-full max-w-[560px] overflow-y-auto rounded-[20px] border p-5 shadow-2xl sm:p-6" style={{ background: "var(--card)", borderColor: "var(--bd2)", animation: `${sc}-pop .4s cubic-bezier(.2,.8,.2,1) both` }}>
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: "rgba(34,197,94,.14)", color: "var(--good)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[17px] font-semibold tracking-[-0.01em]">You're going!</div>
            <div className="text-[12.5px]" style={{ color: "var(--tx2)" }}>
              Order {code} · {order.seats.length} {order.seats.length === 1 ? "ticket" : "tickets"} · {money(order.total, currency)}
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3">
          {order.seats.map((s, i) => (
            <div key={i} className="relative flex overflow-hidden rounded-[14px] border" style={{ borderColor: "var(--bd2)", background: "var(--card2)", animation: `${sc}-pop .45s ${0.08 * i + 0.1}s cubic-bezier(.2,.8,.2,1) both` }}>
              <div className="min-w-0 flex-1 p-4">
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--acc)" }}>{venueName}</div>
                <div className="truncate text-[14px] font-semibold">{order.event}</div>
                <div className="text-[11.5px]" style={{ color: "var(--tx3)" }}>{date}</div>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {[
                    ["Gate", String.fromCharCode(65 + (hashStr(s.section) % 6))],
                    ["Sec", s.section],
                    ["Row", s.row],
                    ["Seat", String(s.seat)],
                  ].map(([l, v]) => (
                    <div key={l}>
                      <div className="text-[9.5px] uppercase tracking-[0.08em]" style={{ color: "var(--tx3)" }}>{l}</div>
                      <div className="font-mono text-[15px] font-bold">{v}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="relative w-[34%] max-w-[150px] shrink-0 border-l border-dashed p-3" style={{ borderColor: "var(--bd2)" }}>
                <span className="absolute -left-[9px] -top-[9px] h-[18px] w-[18px] rounded-full" style={{ background: "var(--card)" }} />
                <span className="absolute -bottom-[9px] -left-[9px] h-[18px] w-[18px] rounded-full" style={{ background: "var(--card)" }} />
                <div className="text-[10px] font-medium" style={{ color: "var(--tx3)" }}>{s.tier}</div>
                <div className="font-mono text-[13px] font-semibold">{money(s.price, currency)}</div>
                <div className="mt-2" style={{ color: "var(--tx)" }}>
                  <Barcode seed={code + s.section + s.row + s.seat} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex gap-2">
          <button type="button" className="h-10 flex-1 rounded-[10px] border text-[12.5px] font-semibold outline-none focus-visible:ring-2" style={{ borderColor: "var(--bd2)" }}>
            Add to wallet
          </button>
          <button type="button" onClick={onClose} className="h-10 flex-1 rounded-[10px] text-[12.5px] font-semibold text-white outline-none focus-visible:ring-2" style={{ background: "var(--acc)" }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export default VenueTicketing;
