"use client";

import { useEffect, useRef, useState } from "react";

export type DrumItem = {
  id?: string;
  src: string;
  alt: string;
  title: string;
  caption?: string;
  badge?: string;
  ctaLabel?: string;
  ctaDisabled?: boolean;
};

type Props = {
  items: DrumItem[];
  /** How far apart the titles sit round the drum, in degrees. */
  spacing?: number;
  className?: string;
  /** Optional height utility override (defaults to `h-svh`). */
  heightClass?: string;
  /** Optional auto-advance interval in milliseconds (0 disables auto-scroll). */
  autoPlayMs?: number;
  /** Externally pause auto-scroll (e.g., while a modal is open). */
  pauseAutoPlay?: boolean;
  /** Optional label shown top-left inside the hero. */
  eyebrow?: string;
  /** Optional action callback triggered for the currently centered item. */
  onItemAction?: (item: DrumItem, index: number) => void;
  /** Optional secondary scroll/explore button. */
  exploreLabel?: string;
  onExplore?: () => void;
};

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const mod = (v: number, m: number) => ((v % m) + m) % m;

/**
 * One screen where a drum of titles turns as you scroll, for ever. The titles sit round a cylinder lying on its
 * side: the one at the front is sharp and bright between two hairlines, the rest tip away, dim and blur. Behind
 * it the photos follow the drum: the current one shrinks into the middle of the screen, uncovering the next one
 * underneath, so a long scroll is a quick run of pictures falling away. Turn it with the wheel, a drag or a
 * swipe, and it settles on the nearest title when you stop; the arrow keys and buttons step one title.
 */
export function WordDrum({
  items,
  spacing = 20,
  className = "",
  heightClass = "h-svh",
  autoPlayMs = 0,
  pauseAutoPlay = false,
  eyebrow,
  onItemAction,
  exploreLabel,
  onExplore,
}: Props) {
  const host = useRef<HTMLElement>(null);
  const drum = useRef<HTMLDivElement>(null);
  const layerEls = useRef<(HTMLImageElement | null)[]>([]);
  const list = useRef(items);
  useEffect(() => {
    list.current = items;
  });
  const settings = useRef({ spacing });
  useEffect(() => {
    settings.current = { spacing };
  });
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState(1);
  const [hovered, setHovered] = useState(false);
  const nav = useRef<{ step: (d: number) => void; to: (i: number) => void }>({
    step: () => {},
    to: () => {},
  });
  const n = items.length;
  const safeActive = n > 0 ? mod(active, n) : 0;

  useEffect(() => {
    if (!autoPlayMs || autoPlayMs <= 0 || n < 2 || hovered || pauseAutoPlay) {
      return;
    }
    const reduced =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;
    if (reduced) return;

    const timer = window.setInterval(() => {
      nav.current.step(1);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [autoPlayMs, n, hovered, pauseAutoPlay, safeActive]);

  useEffect(() => {
    if (n === 0) return;
    const el = host.current!;
    const box = drum.current!;
    const reduced =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;
    let pos = 0;
    let target = 0;
    let shown = 0;
    let moving = 0;
    let raf = 0;
    let fs = 16;
    let then = performance.now();
    let onScreen = false;
    let running = false;
    let held = false;
    const wake = () => {
      if (running || !onScreen) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const measure = () => {
      fs = parseFloat(getComputedStyle(box).fontSize) || 16;
      draw();
    };
    let idle = 0;
    const settle = () => {
      const base = Math.floor(target);
      const f = target - base;
      target =
        moving > 0
          ? f > 0.12
            ? base + 1
            : base
          : moving < 0
            ? f < 0.88
              ? base
              : base + 1
            : Math.round(target);
      wake();
    };
    const settleSoon = (ms = 180) => {
      clearTimeout(idle);
      idle = window.setTimeout(settle, ms);
    };
    const nudge = (by: number) => {
      if (n < 2 || !by) return;
      moving = Math.sign(by);
      target += by;
      if (reduced) target = Math.round(target + (by > 0 ? 0.49 : -0.49));
      wake();
    };
    nav.current = {
      step: (d) => {
        if (n < 2) return;
        moving = d;
        target = Math.round(target) + d;
        wake();
      },
      to: (i) => {
        if (n < 2) return;
        let d = mod(i - mod(Math.round(target), n), n);
        if (d > n / 2) d -= n;
        moving = Math.sign(d);
        target = Math.round(target) + d;
        wake();
      },
    };

    const draw = () => {
      const step = settings.current.spacing;
      const rad = (step * Math.PI) / 180;
      // Compute cylinder radius so neighbouring ±1 titles clear the active line height cleanly
      const lineGap = Math.max(fs * 1.45, 36);
      const radius = rad > 0 ? lineGap / rad : lineGap;
      [...box.children].forEach((node, i) => {
        const t = node as HTMLElement;
        let k = mod(i - pos, n);
        if (k > n / 2) k -= n;
        const a = k * step;
        const off = Math.abs(a);
        if (off > 56) {
          t.style.visibility = "hidden";
          t.style.opacity = "0";
          return;
        }
        t.style.visibility = "";
        const theta = (a * Math.PI) / 180;
        const y = Math.sin(theta) * radius;
        const cosT = Math.max(0.25, Math.cos(theta));
        const sx = 0.92 + 0.08 * cosT;
        const sy = cosT;
        t.style.transform = `translate3d(0, calc(-50% + ${y.toFixed(1)}px), 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
        const edgeFade = off <= 34 ? 1 : clamp(1 - (off - 34) / 22, 0, 1);
        t.style.opacity = (
          cosT ** 2.2 *
          (off < step / 2 ? 1 : 0.58) *
          edgeFade
        ).toFixed(3);
        t.style.filter =
          off < 1 ? "" : `blur(${Math.min(5, off * 0.09).toFixed(2)}px)`;
      });
      const at = Math.round(pos);
      while (crossed < at) photo(++crossed, 1);
      while (crossed > at) photo(--crossed, -1);
      const now = mod(crossed, n);
      if (now !== shown) {
        setDir(mod(now - shown, n) <= n / 2 ? 1 : -1);
        shown = now;
        setActive(now);
      }
    };

    const D = 800;
    const SHRINK = "cubic-bezier(0.5, 0, 0.3, 1)";
    const SHADOW = "0 24px 50px -24px rgba(0,0,0,0.6)";
    const MAX_LEAVE = 6;
    const MAX_GROW = 4;
    type Layer = {
      img: HTMLImageElement;
      role: "free" | "base" | "leave" | "grow" | "full";
      item: number;
      anim: Animation | null;
      t: number;
    };
    const layers: Layer[] = layerEls.current
      .filter(Boolean)
      .map((img) => ({ img: img!, role: "free", item: -1, anim: null, t: 0 }));
    let seq = 0;
    let crossed = 0;
    if (layers[0]) Object.assign(layers[0], { role: "base", item: 0, t: 0 });
    list.current.forEach((it) => {
      const im = new Image();
      im.src = it.src;
      if (typeof im.decode === "function") {
        im.decode().catch(() => {});
      }
    });
    const release = (L: Layer) => {
      L.anim?.cancel();
      L.anim = null;
      L.role = "free";
      L.img.style.visibility = "hidden";
      L.img.style.boxShadow = "";
      L.img.style.transform = "";
    };
    const take = (item: number) => {
      let L = layers.find((l) => l.role === "free");
      if (!L)
        L =
          layers
            .filter((l) => l.role === "leave")
            .sort((x, y) => x.t - y.t)[0] ?? layers[0];
      L.anim?.cancel();
      L.anim = null;
      L.item = item;
      const src = list.current[item]?.src ?? "";
      if (L.img.dataset.src !== src) {
        L.img.src = src;
        L.img.dataset.src = src;
      }
      L.img.style.visibility = "";
      L.img.style.transform = "";
      L.t = ++seq;
      return L;
    };
    const scaleOf = (L: Layer) => {
      const m = getComputedStyle(L.img).transform;
      if (!m || m === "none" || typeof DOMMatrixReadOnly === "undefined") return 1;
      return new DOMMatrixReadOnly(m).a;
    };
    const shrink = (L: Layer) => {
      const from = scaleOf(L);
      L.anim?.cancel();
      L.role = "leave";
      L.t = ++seq;
      L.img.style.zIndex = String(600 - (seq % 500));
      L.img.style.boxShadow = SHADOW;
      if (typeof L.img.animate !== "function") {
        release(L);
        return;
      }
      const a = L.img.animate(
        { transform: [`scale(${from.toFixed(4)})`, "scale(0)"] },
        { duration: D * Math.max(0.35, from), easing: SHRINK, fill: "both" },
      );
      L.anim = a;
      a.onfinish = () => {
        if (L.anim === a) release(L);
      };
      const leaving = layers
        .filter((l) => l.role === "leave")
        .sort((x, y) => x.t - y.t);
      for (let k = 0; k < leaving.length - MAX_LEAVE; k++) release(leaving[k]);
    };
    const settleBase = () => {
      if (layers.some((l) => l.role === "grow")) return;
      const done = layers
        .filter((l) => l.role === "full" || l.role === "base")
        .sort((x, y) => y.t - x.t);
      const top = done[0];
      if (!top) return;
      done.slice(1).forEach(release);
      top.role = "base";
      top.img.style.zIndex = "1";
      top.img.style.boxShadow = "";
    };
    const photo = (toAt: number, d: number) => {
      const to = mod(toAt, n);
      if (reduced || typeof layers[0]?.img.animate !== "function") {
        layers.filter((l) => l.role !== "free").forEach(release);
        const B = take(to);
        B.role = "base";
        B.img.style.zIndex = "1";
        return;
      }
      if (d > 0) {
        layers
          .filter(
            (l) => l.role === "grow" || l.role === "full" || l.role === "base",
          )
          .sort((x, y) =>
            y.role === "base" ? -1 : x.role === "base" ? 1 : y.t - x.t,
          )
          .forEach(shrink);
        const B = take(to);
        B.role = "base";
        B.img.style.zIndex = "1";
        B.img.style.boxShadow = "";
        const settleAnim = B.img.animate(
          { transform: ["scale(1.1)", "scale(1)"] },
          {
            duration: D,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "both",
          },
        );
        B.anim = settleAnim;
        settleAnim.onfinish = () => {
          if (B.anim !== settleAnim) return;
          settleAnim.cancel();
          B.anim = null;
        };
      } else {
        const G = take(to);
        G.role = "grow";
        G.img.style.zIndex = String(900 + (seq % 90));
        G.img.style.boxShadow = SHADOW;
        const a = G.img.animate(
          { transform: ["scale(0)", "scale(1)"] },
          { duration: D, easing: SHRINK, fill: "both" },
        );
        G.anim = a;
        const arrive = () => {
          if (G.anim !== a) return;
          a.cancel();
          G.anim = null;
          G.role = "full";
          G.img.style.boxShadow = "";
          settleBase();
        };
        a.onfinish = arrive;
        const growing = layers
          .filter((l) => l.role === "grow")
          .sort((x, y) => x.t - y.t);
        if (growing.length > MAX_GROW) {
          const oldest = growing[0];
          oldest.anim?.cancel();
          oldest.anim = null;
          oldest.role = "full";
          oldest.img.style.transform = "";
          oldest.img.style.boxShadow = "";
          layers
            .filter(
              (l) => (l.role === "base" || l.role === "full") && l.t < oldest.t,
            )
            .forEach(release);
        }
      }
    };

    function tick() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      pos +=
        (target - pos) * (reduced ? 1 : 1 - Math.exp(-dt * (held ? 24 : 10)));
      const done = Math.abs(target - pos) < 0.0005 && Number.isInteger(target);
      if (done) pos = target;
      draw();
      if (done || !onScreen) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    }

    let hand: {
      x: number;
      y: number;
      from: number;
      id: number;
      last: number;
      t: number;
      v: number;
    } | null = null;
    const PX = 230;
    const along = (e: PointerEvent) => {
      const dx = e.clientX - hand!.x;
      const dy = e.clientY - hand!.y;
      return Math.abs(dx) > Math.abs(dy) ? -dx : -dy;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as Element).closest("button")) return;
      clearTimeout(idle);
      hand = {
        x: e.clientX,
        y: e.clientY,
        from: target,
        id: e.pointerId,
        last: 0,
        t: performance.now(),
        v: 0,
      };
    };
    const onMove = (e: PointerEvent) => {
      if (!hand || e.pointerId !== hand.id) return;
      const d = along(e);
      if (!held && Math.abs(d) < 6) return;
      if (!held) {
        held = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {}
      }
      const now = performance.now();
      hand.v = (d - hand.last) / Math.max(1, now - hand.t);
      hand.last = d;
      hand.t = now;
      moving = Math.sign(hand.v) || moving;
      target = hand.from + d / PX;
      if (reduced) target = Math.round(target);
      wake();
    };
    const onUp = (e: PointerEvent) => {
      const h = hand;
      hand = null;
      if (!h || e.pointerId !== h.id) return;
      const wasHeld = held;
      held = false;
      if (!wasHeld) return;
      target += clamp((h.v * 200) / PX, -3, 3);
      settle();
    };

    const onWheel = (e: WheelEvent) => {
      const delta =
        (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) *
        (e.deltaMode === 1 ? 16 : 1);
      const b = el.getBoundingClientRect();
      const fills = Math.abs(b.top) < 4 && b.bottom >= window.innerHeight - 4;
      if (!fills || !delta || n < 2) return;
      e.preventDefault();
      e.stopPropagation();
      nudge(delta / 450);
      settleSoon(reduced ? 60 : 180);
    };
    const onKey = (e: KeyboardEvent) => {
      const d =
        e.key === "ArrowDown" || e.key === "ArrowRight"
          ? 1
          : e.key === "ArrowUp" || e.key === "ArrowLeft"
            ? -1
            : 0;
      if (!d) return;
      e.preventDefault();
      nav.current.step(d);
    };

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      wake();
    });
    io.observe(el);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("keydown", onKey);
    };
  }, [n]);

  if (n === 0) {
    return null;
  }

  const item = items[safeActive];
  return (
    <section
      ref={host}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Featured events. Use the arrow keys to turn the drum."
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={`relative ${heightClass} cursor-grab touch-none overflow-hidden bg-slate-950 text-white select-none active:cursor-grabbing group/slider focus-visible:outline-none ${className}`}
    >
      <div className="absolute inset-0 isolate z-0 overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-950 to-slate-900 [contain:strict]">
        {Array.from({ length: 14 }, (_, i) => (
          <img
            key={i}
            ref={(el) => {
              layerEls.current[i] = el;
            }}
            src={i === 0 ? items[0]?.src : undefined}
            data-src={i === 0 ? items[0]?.src : undefined}
            alt=""
            aria-hidden="true"
            draggable={false}
            onLoad={(e) => {
              e.currentTarget.style.opacity = "1";
            }}
            onError={(e) => {
              e.currentTarget.style.opacity = "0";
            }}
            className="absolute inset-0 size-full origin-center object-cover transition-opacity duration-300"
            style={{ visibility: i === 0 ? undefined : "hidden", zIndex: 1 }}
          />
        ))}
        <span role="img" aria-label={item.alt} className="sr-only" />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[100] bg-[radial-gradient(60%_50%_at_80%_45%,rgba(15,23,42,0.22),rgba(2,6,23,0.72)_100%),linear-gradient(90deg,rgba(2,6,23,0.86),rgba(2,6,23,0.34)_65%,rgba(2,6,23,0.52)),linear-gradient(0deg,rgba(2,6,23,0.82),rgba(2,6,23,0)_45%)]"
      />

      <div className="pointer-events-none relative z-[102] mx-auto h-full w-full px-3 sm:px-5 lg:px-6">
        {eyebrow && (
          <div className="absolute top-5 left-3 z-10 flex items-center gap-2.5 sm:top-6 sm:left-5 lg:left-6">
            <span className="inline-block h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_12px_rgba(129,140,248,0.9)]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-indigo-200/95">
              {eyebrow}
            </span>
          </div>
        )}

        {/* Drum safe zone clipped strictly between eyebrow (top-14) and caption/CTA row */}
        <div className="pointer-events-auto absolute inset-x-0 top-14 bottom-40 overflow-hidden md:bottom-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-1/2 h-[1.35em] -translate-y-1/2 border-y border-white/25 text-[clamp(1.65rem,3.3vw,3.1rem)] sm:inset-x-5 lg:inset-x-6"
          />
          <div className="absolute inset-0">
            <div
              ref={drum}
              className="absolute top-1/2 left-3 text-[clamp(1.65rem,3.3vw,3.1rem)] leading-none font-semibold tracking-[-0.035em] sm:left-5 lg:left-6"
            >
              {items.map((it, i) => (
                <button
                  key={it.id ?? i}
                  type="button"
                  tabIndex={-1}
                  onClick={() => nav.current.to(i)}
                  aria-hidden="true"
                  className="absolute top-0 left-0 max-w-[calc(100vw-2rem)] origin-left cursor-pointer truncate whitespace-nowrap text-white focus-visible:outline-none md:max-w-[calc(100vw-24rem)] lg:max-w-[680px]"
                >
                  {it.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="absolute top-5 right-3 z-10 text-xs font-medium text-slate-200/80 sm:top-6 sm:right-5 lg:right-6">
          <span className="[@media(pointer:coarse)]:hidden">
            {autoPlayMs > 0 ? (hovered ? "Paused · drag or ↑↓" : "Auto-playing · hover to pause") : "Drag or press ↑↓"}
          </span>
          <span className="hidden [@media(pointer:coarse)]:inline">Swipe</span>
        </p>

        <div className="absolute bottom-20 left-3 z-10 sm:left-5 md:top-1/2 md:right-5 md:bottom-auto md:left-auto md:-translate-y-1/2 lg:right-6">
          <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 backdrop-blur-md">
            <p
              aria-live="polite"
              className="max-w-[18.5rem] py-[0.05em] text-[13px] leading-[20px] text-slate-100 [clip-path:inset(0_-0.3em)] md:text-right md:text-[14px]"
            >
              <span className="sr-only">
                {safeActive + 1} of {n}: {item.title}.{" "}
              </span>
              <span
                key={safeActive}
                className="inline-block animate-[drum-in_0.9s_cubic-bezier(0.22,1,0.36,1)_0.08s_both]"
                style={{ ["--dir" as string]: dir }}
              >
                {item.badge && (
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-300">
                    {item.badge}
                  </span>
                )}
                {item.caption}
              </span>
            </p>
          </div>
        </div>

        <div className="absolute inset-x-3 bottom-0 flex flex-wrap items-center justify-between gap-4 pb-6 sm:inset-x-5 sm:pb-7 lg:inset-x-6">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3">
            {onItemAction && (
              <button
                type="button"
                disabled={item.ctaDisabled}
                onClick={() => onItemAction(item, safeActive)}
                className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-400"
              >
                {item.ctaLabel ?? "Book Tickets"}
              </button>
            )}
            {exploreLabel && onExplore && (
              <button
                type="button"
                onClick={onExplore}
                className="rounded-full border border-white/25 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:border-white/50 hover:bg-white/10"
              >
                {exploreLabel}
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center justify-between gap-6">
            <div className="flex items-center gap-3 md:gap-4">
              <span
                aria-hidden="true"
                className="shrink-0 py-[0.1em] text-[14px] font-medium whitespace-nowrap tabular-nums [clip-path:inset(0_-0.3em)]"
              >
                <span
                  key={safeActive}
                  className="inline-block animate-[drum-in_0.9s_cubic-bezier(0.22,1,0.36,1)_both]"
                  style={{ ["--dir" as string]: dir }}
                >
                  {String(safeActive + 1).padStart(2, "0")}
                </span>
                <span className="opacity-60">
                  {" "}
                  / {String(n).padStart(2, "0")}
                </span>
              </span>
              <div className="flex items-center">
                {items.map((it, i) => (
                  <button
                    key={it.id ?? i}
                    type="button"
                    aria-label={`Show ${it.title}`}
                    aria-current={i === safeActive ? "true" : undefined}
                    onClick={() => nav.current.to(i)}
                    className="group/bar grid h-10 cursor-pointer place-items-center px-[2px] focus-visible:outline-2 md:px-[3px] focus-visible:outline-offset-0 focus-visible:outline-white"
                  >
                    <span
                      className={`block h-[2px] rounded-full bg-current transition-[width,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${i === safeActive ? "w-5 opacity-100 md:w-7" : "w-2 opacity-35 group-hover/bar:opacity-70 md:w-3"}`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {[-1, 1].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-label={d < 0 ? "Previous title" : "Next title"}
                  onClick={() => nav.current.step(d)}
                  className="grid size-11 cursor-pointer place-items-center rounded-full border border-current/30 transition-[background-color,border-color,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-current/60 hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
                >
                  <svg
                    viewBox="0 0 16 16"
                    width="16"
                    height="16"
                    aria-hidden="true"
                    className={d < 0 ? "-rotate-90" : "rotate-90"}
                  >
                    <path
                      d="M3 8h10M9 4l4 4-4 4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes drum-in { from { transform: translateY(calc(var(--dir, 1) * 135%)); } to { transform: none; } } @media (prefers-reduced-motion: reduce) { [class*="animate-[drum"] { animation: none !important; } }`}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[4px] z-[1000] rounded-[2px] opacity-0 ring-2 ring-white group-focus-visible/slider:opacity-100"
      />
    </section>
  );
}

export default WordDrum;
