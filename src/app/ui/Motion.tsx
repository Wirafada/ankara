"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const interactive = "a,button,select,summary,label,input,textarea,[role=button]";

/**
 * Lapisan animasi bersama:
 * - riak lingkaran di titik tekan (mouse, pena, sentuh)
 * - cincin kursor yang mengikuti dan mengecil saat ditekan (hanya perangkat dengan mouse)
 * - elemen [data-reveal] muncul saat masuk layar
 * Semuanya mati kalau pengguna memilih gerak dikurangi.
 */
export default function Motion() {
  const ring = useRef<HTMLDivElement>(null);
  const path = usePathname();

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const el = ring.current;
    let x = -100, y = -100, cx = -100, cy = -100, frame = 0, shown = false;

    function tick() {
      cx += (x - cx) * 0.24;
      cy += (y - cy) * 0.24;
      if (el) el.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      frame = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(tick) : 0;
    }
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse" || reduce.matches || !fine.matches || !el) return;
      x = e.clientX; y = e.clientY;
      if (!shown) { cx = x; cy = y; shown = true; el.dataset.on = ""; }
      const target = e.target instanceof Element ? e.target.closest(interactive) : null;
      if (target) el.dataset.hover = ""; else delete el.dataset.hover;
      if (!frame) frame = requestAnimationFrame(tick);
    }
    function leave() { shown = false; if (el) delete el.dataset.on; }
    function down(e: PointerEvent) {
      if (reduce.matches) return;
      if (el) el.dataset.press = "";
      const dot = document.createElement("span");
      dot.className = "ankara-ripple";
      dot.style.left = e.clientX + "px";
      dot.style.top = e.clientY + "px";
      document.body.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
      setTimeout(() => dot.remove(), 900);
    }
    function up() { if (el) delete el.dataset.press; }

    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", down, { passive: true });
    addEventListener("pointerup", up, { passive: true });
    addEventListener("pointercancel", up, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-shown])"));
    if (!items.length) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      items.forEach(i => (i.dataset.shown = ""));
      return;
    }
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        (entry.target as HTMLElement).dataset.shown = "";
        io.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach(i => io.observe(i));
    return () => io.disconnect();
  }, [path]);

  return <div ref={ring} className="ankara-cursor" aria-hidden="true"/>;
}
