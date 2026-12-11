"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [active, setActive] = useState(false);
  const [showPill, setShowPill] = useState(false);
  const [progress, setProgress] = useState(0);

  const activeRef = useRef(false);
  const prevRouteRef = useRef(routeKey);
  const trickleTimerRef = useRef<number | null>(null);
  const pillTimerRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current) window.clearInterval(trickleTimerRef.current);
    if (pillTimerRef.current) window.clearTimeout(pillTimerRef.current);
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
    trickleTimerRef.current = null;
    pillTimerRef.current = null;
    finishTimerRef.current = null;
    safetyTimerRef.current = null;
  }, []);

  const finishLoading = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();
    setProgress(100);
    setShowPill(false);
    finishTimerRef.current = window.setTimeout(() => {
      setActive(false);
      setProgress(0);
    }, 240);
  }, [clearTimers]);

  const startLoading = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    setActive(true);
    setProgress(18);

    // Show floating status pill if transition takes > 150ms (avoids flicker on instant transitions)
    pillTimerRef.current = window.setTimeout(() => {
      if (activeRef.current) setShowPill(true);
    }, 150);

    // Smooth exponential trickle toward 88%
    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = Math.max(1.5, (90 - prev) * 0.18);
        return Math.min(88, prev + step);
      });
    }, 180);

    // Hard safety timeout so loader can never get stuck
    safetyTimerRef.current = window.setTimeout(() => {
      finishLoading();
    }, 10_000);
  }, [clearTimers, finishLoading]);

  // Complete loader whenever route pathname or query changes
  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey;
      const t = window.setTimeout(() => finishLoading(), 0);
      return () => window.clearTimeout(t);
    }
  }, [routeKey, finishLoading]);

  // Intercept internal link clicks, GET form submits, and browser back/forward
  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      let dest: URL;
      try {
        dest = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (dest.origin !== window.location.origin) return;
      if (dest.pathname === window.location.pathname && dest.search === window.location.search) {
        return;
      }

      startLoading();
    }

    function handleSubmit(event: SubmitEvent) {
      const form = event.target as HTMLFormElement | null;
      if (!form) return;
      const method = (form.getAttribute("method") || "get").toLowerCase();
      if (method !== "get") return;
      const action = form.getAttribute("action");
      if (!action || action.startsWith("http")) return;
      startLoading();
    }

    function handlePopState() {
      startLoading();
    }

    document.addEventListener("click", handleClick, true);
    document.addEventListener("submit", handleSubmit, true);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("submit", handleSubmit, true);
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
  }, [startLoading, clearTimers]);

  if (!active) return null;

  return (
    <>
      {/* Top Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] bg-transparent"
      >
        <div
          className="h-full bg-gradient-to-r from-[#1B2CC1] via-[#3B82F6] to-[#60A5FA] shadow-[0_0_12px_rgba(27,44,193,0.65)] transition-[width,opacity] duration-200 ease-out"
          style={{
            width: `${progress}%`,
            opacity: progress >= 100 ? 0 : 1,
          }}
        />
      </div>

      {/* Subtle Floating Transition Pill */}
      {showPill && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-4 z-[100] -translate-x-1/2"
        >
          <div className="tdm-pop flex items-center gap-2.5 rounded-full border border-[#D2DBFA] bg-white/95 px-4 py-2 text-xs font-bold text-[#1B2CC1] shadow-[0_10px_28px_rgba(27,44,193,0.16)] backdrop-blur-md">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="tdm-dot-bounce h-1.5 w-1.5 rounded-full bg-[#1B2CC1]" />
              <span
                className="tdm-dot-bounce h-1.5 w-1.5 rounded-full bg-[#1B2CC1]"
                style={{ animationDelay: "150ms" }}
              />
              <span
                className="tdm-dot-bounce h-1.5 w-1.5 rounded-full bg-[#1B2CC1]"
                style={{ animationDelay: "300ms" }}
              />
            </span>
            <span>Memuat halaman...</span>
          </div>
        </div>
      )}
    </>
  );
}
