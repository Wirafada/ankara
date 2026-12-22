"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { useMessages } from "./locale";

let pendingLinks = 0;
function Feedback() {
  useEffect(() => {
    const root = document.documentElement.dataset;
    pendingLinks++;
    const timer = window.setTimeout(() => { root.flight = "nav"; }, 160);
    return () => {
      window.clearTimeout(timer);
      if (--pendingLinks === 0 && root.flight === "nav") delete root.flight;
    };
  }, []);
  const text = useMessages().me.loading;
  return createPortal(
    <div data-nav-progress="" role="status"><span>{text}</span></div>,
    document.body
  );
}

function Pending() {
  return useLinkStatus().pending ? <Feedback/> : null;
}

export default function NavLink({ children, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props} prefetch={false} data-nav-target="">{children}<Pending/></Link>;
}

function canWarm() {
  const net = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  return !document.hidden && navigator.onLine && !document.documentElement.classList.contains("lite")
    && !net?.saveData && !/^(slow-2g|2g|3g)$/.test(net?.effectiveType ?? "");
}

// Delegate intent once, including links in the closed/reopened dialog.
// Never download every destination on mount or while scrolling a touch list.
export function NavigationIntent() {
  const router = useRouter();
  useEffect(() => {
    let timer: number | undefined;
    let candidate: HTMLAnchorElement | null = null;
    const recent = new Map<string, number>();
    const cancel = () => {
      window.clearTimeout(timer);
      candidate = null;
    };
    const intent = (event: PointerEvent | FocusEvent) => {
      if ("pointerType" in event && event.pointerType !== "mouse") return;
      const link = event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>("a[data-nav-target]") : null;
      if (candidate === link) return;
      cancel();
      if (!link || link.origin !== location.origin || link.pathname === location.pathname ||
        /^\/(admin|auth|kurasi|profil|pengaturan)(\/|$)/.test(link.pathname) || !canWarm()) return;
      const path = link.pathname + link.search;
      if ((recent.get(path) ?? 0) > Date.now()) return;
      candidate = link;
      timer = window.setTimeout(() => {
        if (link.isConnected && link.matches(":hover,:focus-visible") && canWarm() &&
            link.getClientRects().length) {
          recent.set(path, Date.now() + 30000);
          router.prefetch(path);
        }
        candidate = null;
      }, 85);
    };
    document.addEventListener("pointerover", intent, { passive: true });
    document.addEventListener("focusin", intent);
    document.addEventListener("click", cancel, true);
    return () => {
      cancel();
      document.removeEventListener("pointerover", intent);
      document.removeEventListener("focusin", intent);
      document.removeEventListener("click", cancel, true);
    };
  }, [router]);
  return null;
}
